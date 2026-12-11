import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth";
import { formatMXN } from "@/server/money";
import { AutoRefresh } from "@/components/AutoRefresh";
import { btnGhost, display, label } from "@/components/ui";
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
    .select("id, canal, monto_centavos, estado, creado_en, pagado_en, deuda:deudas(concepto, cliente:clientes(nombre, public_slug))")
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
      <Link href="/" className="text-sm underline underline-offset-4">← Mi libreta</Link>
      <header>
        <p className="font-[family-name:var(--font-hand)] text-2xl text-[#9aa8a2]">{s.tiendaNombre}</p>
        <h1 className={`${display} text-[clamp(3rem,16vw,5rem)] leading-none`}>Pagos</h1>
      </header>

      <dl className="grid grid-cols-2 gap-3">
        <div className="foil-bg p-px">
          <div className="h-full bg-[#0b0d0c] p-3">
            <dt className={label}>Cobrado ({r.pagados})</dt>
            <dd className={`foil-text ${display} text-3xl leading-tight`}>{formatMXN(r.cobradoCentavos)}</dd>
          </div>
        </div>
        <div className="border border-[#26302d] bg-[#131716] p-3">
          <dt className={label}>En espera ({r.enEspera})</dt>
          <dd className={`${display} text-3xl leading-tight`}>{formatMXN(r.enEsperaCentavos)}</dd>
        </div>
      </dl>
      {r.fallidos > 0 && <p className="text-sm text-[#9aa8a2]">{r.fallidos} cobro(s) vencido(s) o con error.</p>}

      <nav aria-label="Filtrar" className="flex flex-wrap gap-2">
        {FILTROS.map(([k, label]) => (
          <Link
            key={k}
            href={k === "todos" ? "/pagos" : `/pagos?f=${k}`}
            aria-current={f === k ? "page" : undefined}
            className={`min-h-11 border px-4 py-2 text-sm ${f === k ? "border-[#e9efec] bg-[#e9efec] text-[#0b0d0c]" : "border-[#3b4a45] hover:border-[#e9efec]"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {lista.length === 0 ? (
        <p className="border border-[#26302d] p-5 text-[#9aa8a2]">Todavía no hay cobros en esta vista.</p>
      ) : (
        <ul className="space-y-2">
          {lista.map((p) => (
            <li key={p.id} className="border border-[#26302d] bg-[#131716] p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{p.cliente ?? "Sin nombre"}</p>
                  <p className="text-sm text-[#9aa8a2]">
                    {CANAL_LABEL[p.canal]}
                    {p.concepto ? ` · ${p.concepto}` : ""}
                  </p>
                  <p className="text-xs text-[#8a9993]">{fmt.format(new Date(p.pagado_en ?? p.creado_en))}</p>
                  {p.estado === "pagado" && p.constancia_slug && (
                    <a href={`/c/${p.constancia_slug}`} className="text-sm text-[#7df9ff] underline underline-offset-4">
                      Ver constancia de buen pagador
                    </a>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold">{formatMXN(p.monto_centavos)}</p>
                  <p className={`text-sm ${p.estado === "pagado" ? "text-[#9dffc8]" : p.estado === "vencido" || p.estado === "error" ? "text-[#ff9a9a]" : "text-amber-200"}`}>
                    {ESTADO_LABEL[p.estado]}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <a href="/api/pagos/export" className={`${btnGhost} inline-flex text-sm`}>
        Descargar CSV
      </a>
    </main>
  );
}
