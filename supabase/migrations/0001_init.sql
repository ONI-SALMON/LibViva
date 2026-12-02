-- Libreta Viva — esquema inicial. Dinero en centavos enteros.
create extension if not exists pgcrypto;

create table tiendas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  nombre text not null,
  created_at timestamptz not null default now()
);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references tiendas(id) on delete cascade,
  nombre text not null,
  telefono text check (telefono is null or telefono ~ '^[0-9]{10}$'),
  consentimiento_constancia boolean not null default false,
  public_slug text unique,
  created_at timestamptz not null default now(),
  check (public_slug is null or consentimiento_constancia)
);

create table libreta_fotos (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references tiendas(id) on delete cascade,
  storage_path text,                -- MVP: la foto no se guarda; solo la extracción
  extraccion_json jsonb,
  confirmada boolean not null default false,
  created_at timestamptz not null default now()
);

create type deuda_estado as enum ('pendiente','en_cobro','pagada','cancelada');

create table deudas (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references tiendas(id) on delete cascade,
  cliente_id uuid not null references clientes(id) on delete cascade,
  foto_id uuid references libreta_fotos(id),
  monto_centavos integer not null check (monto_centavos > 0),
  concepto text,
  fecha_deuda date,
  estado deuda_estado not null default 'pendiente',
  vence_el date,
  pagada_en timestamptz,
  created_at timestamptz not null default now()
);

create type cobro_canal as enum ('push','qr','enlace');
create type cobro_estado as enum ('creado','enviado','pagado','vencido','error');

create table cobros (
  id uuid primary key default gen_random_uuid(),
  deuda_id uuid not null references deudas(id) on delete cascade,
  tienda_id uuid not null references tiendas(id) on delete cascade,
  canal cobro_canal not null,
  monto_centavos integer not null check (monto_centavos > 0),
  pey_transaction_id text unique,   -- push: transactionId al crear. qr/enlace: se llena al pagar (webhook)
  pey_codi_id text unique,          -- qr: `id` (IDC Banxico) devuelto por POST /codi/qr
  pey_payment_link_id text unique,
  estado cobro_estado not null default 'creado',
  qr_string text,
  enlace_url text,
  creado_en timestamptz not null default now(),
  pagado_en timestamptz
);
create index on cobros (deuda_id);
create index on cobros (tienda_id, estado);

create table eventos_webhook (
  id text primary key,              -- header `webhook-id` (idempotencia)
  tipo text not null,
  payload jsonb not null,
  recibido_en timestamptz not null default now(),
  procesado boolean not null default false
);

create table alertas (
  id uuid primary key default gen_random_uuid(),
  cobro_id uuid references cobros(id) on delete set null,
  motivo text not null,
  detalle jsonb,
  creada_en timestamptz not null default now()
);

-- Conciliación ATÓMICA: cobro -> pagado y deuda -> pagada en una sola transacción.
create or replace function conciliar_cobro(p_cobro uuid, p_tx text, p_pagado timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare v_deuda uuid;
begin
  update cobros
     set estado = 'pagado', pagado_en = p_pagado, pey_transaction_id = coalesce(pey_transaction_id, p_tx)
   where id = p_cobro and estado <> 'pagado'
  returning deuda_id into v_deuda;
  if v_deuda is null then return; end if;   -- ya estaba pagado: no hacer nada
  update deudas set estado = 'pagada', pagada_en = p_pagado where id = v_deuda;
end $$;
revoke all on function conciliar_cobro(uuid, text, timestamptz) from public, anon, authenticated;

-- RLS: cada tendero solo ve lo suyo.
alter table tiendas enable row level security;
alter table clientes enable row level security;
alter table libreta_fotos enable row level security;
alter table deudas enable row level security;
alter table cobros enable row level security;
alter table eventos_webhook enable row level security;  -- sin políticas: solo service role
alter table alertas enable row level security;          -- sin políticas: solo service role

create policy tiendas_owner on tiendas for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy clientes_owner on clientes for all
  using (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()))
  with check (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()));
create policy fotos_owner on libreta_fotos for all
  using (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()))
  with check (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()));
create policy deudas_owner on deudas for all
  using (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()))
  with check (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()));
-- cobros: el tendero solo LEE; las escrituras las hace el servidor (service role)
create policy cobros_read on cobros for select
  using (exists (select 1 from tiendas t where t.id = tienda_id and t.owner_id = auth.uid()));

-- Vista pública de constancias: solo clientes con consentimiento explícito.
create view constancias_publicas with (security_invoker = false) as
select c.public_slug, c.nombre,
       count(d.*) filter (where d.estado = 'pagada') as pagos_verificados,
       coalesce(sum(d.monto_centavos) filter (where d.estado = 'pagada'), 0) as total_pagado_centavos,
       min(d.pagada_en) as primer_pago
from clientes c left join deudas d on d.cliente_id = c.id
where c.consentimiento_constancia and c.public_slug is not null
group by c.id;
grant select on constancias_publicas to anon;
