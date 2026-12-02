# PLAN TÉCNICO — Libreta Viva

> Estado: 1-dic-2026. Entrega: 12-dic 23:59 CDMX (la postulación podría cerrar el 10-dic, **no confirmado**). Marcado `⚠ VERIFICAR` = dato no confirmado en fuente oficial.

## 0. Pendientes del humano (Claude Code no puede hacerlos)
- [ ] Registrarse en **pey.build/signup** y en el portal del hackatón; leer reglas, rúbrica, entregables y fecha límite reales.
- [ ] Crear API key de Pey; pedir **CLABE preautorizada del evento** (en producción el registro tarda 5-7 días hábiles).
- [ ] Preguntar a organizadores (hola@aibuilders.lat) la rúbrica oficial y si hay sandbox.
- [ ] Crear API key de Anthropic.
- [ ] Escribir 6-8 páginas de libreta a mano (§6).
- [ ] Teléfono de prueba con CoDi activo (tuyo) y otro banco para probar el push.

## 1. Alcance del MVP
**Entra:** login por enlace mágico · captura de libreta por foto · extracción con visión · pantalla de revisión/edición · lista de deudores con saldo · botón Cobrar (push → fallback QR → enlace) · webhook firmado + verificación + conciliación · alerta "Pagado" en vivo · página pública de demo con "Págale tú mismo" · constancia de buen pagador (con consentimiento).
**No entra:** scoring crediticio, WhatsApp Business API, multi-tienda, cobros recurrentes. Recordatorios solo si sobra tiempo.

## 2. Arquitectura
```
[PWA tendero] --foto--> /api/libreta/extraer --> Anthropic (visión, JSON schema)
      |                                              |
      |<------- borrador (no guardado) --------------+
      |--confirma--> /api/libreta/confirmar --> Supabase (deudas)
      |--Cobrar----> /api/cobros/crear --> Pey (POST /codi/pn | /codi/qr | /payment-link/create)
Pey --webhook--> /api/webhooks/pey --> verifica firma --> GET /transaction/{id} --> concilia --> Supabase Realtime --> PWA ("Pagado")
```
- Realtime: suscripción a `cobros`/`deudas` de la tienda (Supabase Realtime) para que suene el "Pagado" sin recargar.
- Cliente Pey solo en `src/server/pey/`. Base `https://api.pey.mx`, `Authorization: Bearer <PEY_API_KEY>`.

## 3. API de Pey: lo conocido y lo pendiente
Conocido (del informe de investigación): `POST /codi/qr` (QR de cobro) · `POST /codi/pn` (push al celular de 10 dígitos) · `GET /transaction/{id}` · `POST /payment-link/create` · webhooks `codi.qr.payment_received` y `codi.pn.payment_received`, firmados con Standard Webhooks. Sin documentar según un participante: cancelar QR/push, devoluciones, idempotencia, rate limit, eventos de pago rechazado/vencido.
**Tarea D1 (bloqueante):** leer https://docs.pey.mx/en/ y llenar `docs/PEY_NOTES.md` con: campos exactos de request/response de cada endpoint, formato del id de transacción, nombre de los headers de firma, secreto del webhook, estados posibles, vigencia del QR/push, y qué CLABE usar. **Resuelto 1-dic: no hay sandbox** (ver docs/PEY_NOTES.md). **No escribas el cliente antes de esto.**

## 4. Esquema de datos (Supabase)
```sql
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
  telefono text,                       -- 10 dígitos, opcional
  consentimiento_constancia boolean not null default false,
  public_slug text unique,             -- solo si hay consentimiento
  created_at timestamptz not null default now()
);

create table libreta_fotos (
  id uuid primary key default gen_random_uuid(),
  tienda_id uuid not null references tiendas(id) on delete cascade,
  storage_path text not null,
  extraccion_json jsonb,               -- salida cruda del LLM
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
  pey_transaction_id text unique,      -- ⚠ VERIFICAR nombre/formato real
  estado cobro_estado not null default 'creado',
  qr_payload text,
  enlace_url text,
  creado_en timestamptz not null default now(),
  pagado_en timestamptz
);

create table eventos_webhook (
  id text primary key,                 -- id del evento Pey (idempotencia)
  tipo text not null,
  payload jsonb not null,
  recibido_en timestamptz not null default now(),
  procesado boolean not null default false
);
-- RLS: todas las tablas con tienda_id => owner via tiendas.owner_id = auth.uid().
-- eventos_webhook: sin políticas públicas; solo service role.
-- Vista pública `constancias_publicas` (solo clientes con consentimiento): nombre, # pagos a tiempo, total pagado, desde.
```

## 5. Contrato del extractor (visión)
Entrada: imagen (JPEG, redimensionada a ≤ 1600 px en cliente). Salida con Zod:
```ts
Extraccion = { paginaLegible: boolean, filas: { nombre: string, monto_centavos: number | null,
  concepto?: string, fecha?: string | null, confianza: "alta"|"media"|"baja", nota?: string }[] }
```
Prompt (sistema): "Eres un asistente que transcribe libretas de fiado de tiendas mexicanas. Devuelve solo JSON. Si un monto es ilegible, pon `null` y confianza `baja`. No inventes nombres ni montos. Normaliza '35', '$35', '35 pesos', 'treinta y cinco' a 3500 centavos. Si un nombre aparece varias veces, devuelve una fila por renglón." 
Reglas: filas con `monto_centavos = null` o `confianza = baja` se resaltan en la UI y no se pueden confirmar sin edición. Medir **exactitud de monto** y **de nombre** sobre las libretas de prueba (§6) y registrarla en `docs/DECISIONS.md` (se menciona en el video con el número real obtenido).

## 6. Libretas de prueba (sin tienda real)
Escribir a mano 6-8 páginas con: letra cursiva y de molde, tachones, abreviaturas ("Ma. Lupe", "Don Beto"), montos en palabras, total al pie, renglones torcidos, foto con sombra y poca luz. Guardar en `tests/fixtures/libretas/` con su verdad terreno en `*.json`. **En el video se presentan como libretas recreadas**, no como de una tienda real.

## 7. Tareas en orden (cada una con criterio de aceptación)
**T0 · Repo y entorno** — `pnpm create next-app`, TS estricto, Tailwind, Vitest, ESLint, Zod, `.env.example`, `docs/`. ✔ `pnpm test` y `pnpm build` pasan; repo en GitHub.
**T1 · PEY_NOTES** — leer docs y llenar `docs/PEY_NOTES.md` (§3). ✔ Todo endpoint usado tiene request/response verificado o `TODO(verificar)`.
**T2 · Cliente Pey (servidor)** — `src/server/pey/client.ts`: `crearPush`, `crearQR`, `crearEnlace`, `obtenerTransaccion`, con Zod en respuestas, timeout y errores tipados; tope `MAX_CHARGE_CENTS`. ✔ Test con respuestas simuladas (`mockPey`) + **script manual** `pnpm pey:smoke` que hace un cobro real de $0.01 y lo imprime.
**T3 · Primer cobro real** — ejecutar `pey:smoke` con push a tu celular y con QR. ✔ Captura de pantalla del push recibido y del pago.
**T4 · Webhook** — `/api/webhooks/pey`: cuerpo crudo → verificar firma → insertar en `eventos_webhook` (conflict do nothing) → `obtenerTransaccion` → conciliar cobro/deuda en transacción SQL. ✔ Tests: firma inválida→401; evento duplicado→2xx sin doble efecto; monto distinto→no concilia y marca alerta; transacción no pagada→no concilia. Desplegado en Vercel con HTTPS y registrado en Pey.
**T5 · Esquema y RLS** — migraciones Supabase (§4), RLS, seed de demo. ✔ Un usuario no puede leer filas de otra tienda (test con dos usuarios).
**T6 · Auth + tienda** — enlace mágico, crear tienda en el primer ingreso. ✔ Flujo completo en móvil.
**T7 · Extractor** — `/api/libreta/extraer` (Anthropic, visión, schema §5) + subida a Storage. ✔ Corre contra `tests/fixtures`; reporta exactitud. Meta inicial ≥ 85 % de montos correctos en las libretas legibles; si no, iterar prompt o mostrar "baja confianza" más agresivo.
**T8 · Revisión y confirmación** — pantalla de borrador editable (nombre, monto, teléfono), agrupar por cliente, confirmar → crea `clientes`/`deudas`. ✔ Nada se guarda antes de confirmar.
**T9 · Lista de deudores + Cobrar** — saldo por cliente; botón Cobrar: push si hay teléfono; si falla o el cliente no tiene CoDi → QR en pantalla + enlace compartible por `wa.me` prellenado. ✔ Los tres canales crean `cobros` con `pey_transaction_id`.
**T10 · Conciliación en vivo** — Supabase Realtime; al pagar: sonido, pantalla "Pagado ✅", saldo baja, página de la libreta se marca. ✔ Video corto de prueba end-to-end con $0.01.
**T11 · "Págale tú mismo" (feature de victoria)** — ruta pública `/demo` con una libreta de ejemplo y un cobro real de $0.01 por QR/push al que cualquiera (jurado) puede pagar; la pantalla se concilia en vivo en su propio navegador. Tope duro de $0.01, límite por IP/tel, y no depende de la sesión del tendero. ✔ Funciona sin iniciar sesión desde otro celular.
**T12 · Constancia de buen pagador** — página pública `/c/[slug]` solo con consentimiento. Es informativa: pagos verificados por CoDi, a tiempo, desde fecha; sin puntaje de crédito. ✔ Sin consentimiento → 404.
**T13 · Pulido y errores** — estados vacíos, push no recibido, QR vencido, reintento, offline básico, accesibilidad, PWA instalable. ✔ Lighthouse móvil ≥ 90 en rendimiento y accesibilidad.
**T14 · Entregables** — README (qué es, cómo correr, variables, arquitectura, límites honestos), descripción ≤ 500 palabras ⚠ VERIFICAR requisito, declaración de código previo ⚠ VERIFICAR, video ≤ 3 min ⚠ VERIFICAR, demo pública.
**T15 (si sobra tiempo)** — recordatorios con Supabase Cron + mensaje `wa.me`.

## 8. Calendario (CDMX)
| Día | Fecha | Meta |
|---|---|---|
| D1 | mar 1-dic (noche) | §0 pendientes; T0, T1 |
| D2 | mié 2 | T2, T3 (primer cobro real) |
| D3 | jue 3 | T4, T5 |
| D4 | vie 4 | T6, T7 (primer extractor) |
| D5 | sáb 5 | T7 iteración con libretas, T8 |
| D6 | dom 6 | T9, T10 |
| D7 | lun 7 | T11 (Págale tú mismo), T12 |
| D8 | mar 8 | T13, QA con 2 bancos |
| D9 | mié 9 | **Congelar funciones**; video y descripción (T14) |
| D10 | jue 10 | **Postulación** (posible límite) ⚠ VERIFICAR; demo pública estable |
| D11 | vie 11 | Margen y entrega anticipada; publicaciones en X/LinkedIn |
| D12 | sáb 12 | Solo emergencias (cierre 23:59) |

Si el D3 no hay webhook funcionando o el D5 no hay extractor ≥ 85 %, activar el **plan B (Rocola CoDi)**: reutiliza T2-T4 y T10-T11; se necesitan ~3-4 días más.

## 9. Riesgos → mitigación
| Riesgo | Mitigación |
|---|---|
| Sin sandbox (confirmado en la doc de Pey) | Producción con tope de $0.01 en servidor; todas las pruebas con tus cuentas |
| Push no llega (cliente sin CoDi) | Fallback QR/enlace automático y visible en la demo |
| Lectura de letra imprecisa | Revisión humana obligatoria, confianza por fila, métrica medida en fixtures |
| Webhook duplicado/perdido | Idempotencia + botón "revisar si ya pagó" (consulta a la API) |
| Abuso de `/demo` | Tope $0.01, rate limit, una deuda de demo por dispositivo |
| Privacidad | Datos mínimos, consentimiento explícito, aviso breve en la app |
| Fecha límite adelantada | Confirmar en D1; trabajar con entrega interna el D9 |

## 10. Prompt inicial sugerido para Claude Code
"Lee CLAUDE.md y docs/PLAN.md. Ejecuta T0 y T1. Para T1, lee https://docs.pey.mx/en/ y llena docs/PEY_NOTES.md solo con lo verificado. No avances a T2 hasta que yo apruebe PEY_NOTES. Reporta al final de cada tarea el criterio de aceptación y cómo lo comprobaste."
