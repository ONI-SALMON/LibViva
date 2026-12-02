import Link from "next/link";
import { getSession } from "@/server/auth";
import { formatMXN } from "@/server/money";
import { NuevaTienda } from "@/components/NuevaTienda";
import { CobrarButton } from "@/components/CobrarButton";
import { ConstanciaToggle } from "@/components/ConstanciaToggle";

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
  const s = await getSession();

  if (!s) {
    return (
      <main className="space-y-6 pt-10">
        <h1 className="text-4xl font-bold leading-tight">
          La libreta de siempre, <span className="text-indigo-700">ahora cobra sola.</span>
        </h1>
        <p className="text-lg text-stone-700">
          Toma una foto de tu libreta de fiado, y cobra cada deuda con CoDi. Sin comisión, sin cambiar cómo trabajas.
        </p>
        <div className="space-y-3">
          <Link href="/login" className="block min-h-12 rounded-xl bg-indigo-700 py-3 text-center font-semibold text-white">
            Entrar
          </Link>
          <Link href="/demo" className="block min-h-12 rounded-xl border-2 border-indigo-700 py-3 text-center font-semibold text-indigo-700">
            Págale tú mismo: prueba un cobro real
          </Link>
        </div>
      </main>
    );
  }

  if (!s.tiendaId) return <NuevaTienda />;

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
    <main className="space-y-5">
      <header>
        <p className="text-sm text-stone-600">{s.tiendaNombre}</p>
        <h1 className="text-3xl font-bold">Me deben {formatMXN(total)}</h1>
      </header>

      <Link
        href="/libreta/nueva"
        className="flex min-h-14 items-center justify-center rounded-2xl bg-indigo-700 text-lg font-semibold text-white"
      >
        📷 Fotografiar mi libreta
      </Link>

      {deudas.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-stone-600">
          Todavía no hay deudas. Fotografía una página de tu libreta para empezar.
        </p>
      ) : (
        <ul className="space-y-3">
          {deudas.map((d) => (
            <li key={d.id} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">{d.cliente?.nombre ?? "Sin nombre"}</p>
                  <p className="text-sm text-stone-600">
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
  );
}
