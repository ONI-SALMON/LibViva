import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth";
import { formatMXN } from "@/server/money";
import { AutoRefresh } from "@/components/AutoRefresh";
import { CANAL_LABEL, ESTADO_LABEL, resumir, toPagoRow, type CobroJoin } from "@/server/services/pagos";

export const dynamic = "force-dynamic";

const FILTROS = [
  ["todos", "Todos"],
  ["pagado", "Pagados"],
  ["espera", "En espera"],
  ["fallido", "Fallidos"],
] as const;

const fmt = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });

export default async function Pagos({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/");
  const s = await getSession();
  if (!s || !s.tiendaId) redirect("/");
  const { f = "todos" } = await searchParams;

  const { data } = await s.db
    .from("cobros")
    .select("id, canal, monto_centavos, estado, creado_en, pagado_en, deuda:deudas(concepto, cliente:clientes(nombre))")
    .order("creado_en", { ascending: false })
    .limit(200);
  const todos = ((data ?? []) as unknown as CobroJoin[]).map(toPagoRow);
  const r = resumir(todos);
  const lista = todos.filter((p) =>
    f === "pagado" ? p.estado === "pagado" : f === "espera" ? p.estado === "creado" || p.estado === "enviado" : f === "fallido" ? p.estado === "vencido" || p.estado === "error" : true,
  );

  return (
    <main className="space-y-5">
      <AutoRefresh active={r.enEspera > 0} />
      <Link href="/" className="text-sm text-indigo-700 underline">← Mi libreta</Link>
      <header>
        <p className="text-sm text-stone-600">{s.tiendaNombre}</p>
        <h1 className="text-3xl font-bold">Pagos</h1>
      </header>

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-emerald-100 p-3">
          <dt className="text-sm text-emerald-900">Cobrado ({r.pagados})</dt>
          <dd className="text-2xl font-bold">{formatMXN(r.cobradoCentavos)}</dd>
        </div>
        <div className="rounded-2xl bg-amber-100 p-3">
          <dt className="text-sm text-amber-900">En espera ({r.enEspera})</dt>
          <dd className="text-2xl font-bold">{formatMXN(r.enEsperaCentavos)}</dd>
        </div>
      </dl>
      {r.fallidos > 0 && <p className="text-sm text-stone-600">{r.fallidos} cobro(s) vencido(s) o con error.</p>}

      <nav aria-label="Filtrar" className="flex flex-wrap gap-2">
        {FILTROS.map(([k, label]) => (
          <Link
            key={k}
            href={k === "todos" ? "/pagos" : `/pagos?f=${k}`}
            aria-current={f === k ? "page" : undefined}
            className={`min-h-11 rounded-full border px-4 py-2 text-sm ${f === k ? "border-indigo-700 bg-indigo-700 text-white" : "border-stone-300 bg-white"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {lista.length === 0 ? (
        <p className="rounded-xl bg-white p-5 text-stone-600">Todavía no hay cobros en esta vista.</p>
      ) : (
        <ul className="space-y-2">
          {lista.map((p) => (
            <li key={p.id} className="rounded-2xl border border-stone-200 bg-white p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{p.cliente ?? "Sin nombre"}</p>
                  <p className="text-sm text-stone-600">
                    {CANAL_LABEL[p.canal]}
                    {p.concepto ? ` · ${p.concepto}` : ""}
                  </p>
                  <p className="text-xs text-stone-500">{fmt.format(new Date(p.pagado_en ?? p.creado_en))}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold">{formatMXN(p.monto_centavos)}</p>
                  <p className={`text-sm ${p.estado === "pagado" ? "text-emerald-700" : p.estado === "vencido" || p.estado === "error" ? "text-red-700" : "text-amber-700"}`}>
                    {ESTADO_LABEL[p.estado]}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <a href="/api/pagos/export" className="inline-flex min-h-12 items-center rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold">
        Descargar CSV
      </a>
    </main>
  );
}
