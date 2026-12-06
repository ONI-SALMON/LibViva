import Link from "next/link";
import { getSession } from "@/server/auth";
import { formatMXN } from "@/server/money";
import { Landing } from "@/components/landing/Landing";
import { Shell } from "@/components/Shell";
import { NuevaTienda } from "@/components/NuevaTienda";
import { CobrarButton } from "@/components/CobrarButton";
import { ConstanciaToggle } from "@/components/ConstanciaToggle";
import { btnGhost, btnPrimary, display, label, paper } from "@/components/ui";

interface DeudaRow {
  id: string;
  monto_centavos: number;
  concepto: string | null;
  estado: string;
  cliente: {
    id: string;
    nombre: string;
    telefono: string | null;
    public_slug: string | null;
  } | null;
}

export default async function Home() {
  // The public landing must render even before Supabase is configured.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return <Landing />;
  const s = await getSession();

  if (!s) return <Landing />;

  if (!s.tiendaId) return <Shell><NuevaTienda /></Shell>;

  const { data } = await s.db
    .from("deudas")
    .select("id, monto_centavos, concepto, estado, cliente:clientes(id, nombre, telefono, public_slug)")
    .in("estado", ["pendiente", "en_cobro"])
    .order("created_at", { ascending: false });
  const deudas = ((data ?? []) as unknown as (Omit<DeudaRow, "cliente"> & { cliente: DeudaRow["cliente"] | DeudaRow["cliente"][] })[]).map(
    (d) => ({ ...d, cliente: Array.isArray(d.cliente) ? (d.cliente[0] ?? null) : d.cliente }),
  );
  const total = deudas.reduce((a, d) => a + d.monto_centavos, 0);

  return (
    <Shell>
    <main className="space-y-5">
      <header>
        <p className="font-[family-name:var(--font-hand)] text-2xl text-[#9aa8a2]">{s.tiendaNombre}</p>
        <p className={label}>Me deben</p>
        <h1 className={`${display} text-[clamp(3.5rem,18vw,5.5rem)] leading-none`}>{formatMXN(total)}</h1>
      </header>

      <Link
        href="/libreta/nueva"
        className={btnPrimary}
      >
        Fotografiar mi libreta
      </Link>
      <Link href="/pagos" className={btnGhost}>
        Ver mis pagos
      </Link>

      {deudas.length === 0 ? (
        <p className="border border-[#26302d] p-5 text-[#9aa8a2]">
          Todavía no hay deudas. Fotografía una página de tu libreta para empezar.
        </p>
      ) : (
        <ul className="space-y-3">
          {deudas.map((d) => (
            <li key={d.id} className={`${paper} p-4`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-[family-name:var(--font-hand)] text-3xl leading-none">{d.cliente?.nombre ?? "Sin nombre"}</p>
                  <p className="mt-1 text-sm text-[#44566a]">
                    {formatMXN(d.monto_centavos)}
                    {d.concepto ? ` · ${d.concepto}` : ""}
                    {d.estado === "en_cobro" ? " · cobro en curso" : ""}
                  </p>
                </div>
                <CobrarButton
                  deudaId={d.id}
                  monto={formatMXN(d.monto_centavos)}
                  telefono={d.cliente?.telefono ?? null}
                />
              </div>
              {d.cliente && (
                <div className="mt-2">
                  <ConstanciaToggle clienteId={d.cliente.id} slug={d.cliente.public_slug} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
    </Shell>
  );
}
