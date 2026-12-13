import { supabaseAdmin } from "@/server/supabase-store";
import { estadoVisible } from "@/server/demo-estado";

export const dynamic = "force-dynamic";

/**
 * Public, read-only feed of the latest REAL demo charges. Exposes only amount, channel, state and time:
 * no names, ids, phones or Pey identifiers.
 */
export async function GET() {
  const tiendaId = process.env.DEMO_TIENDA_ID;
  if (!tiendaId || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  const { data, error } = await supabaseAdmin()
    .from("cobros")
    .select("canal, monto_centavos, estado, creado_en, pagado_en")
    .eq("tienda_id", tiendaId)
    .order("creado_en", { ascending: false })
    .limit(10);
  if (error) return Response.json({ ok: false, error: "query_failed" }, { status: 500 });
  const pagos = (data ?? []).map((p) => ({ ...p, estado: estadoVisible(p.estado, p.creado_en) }));
  const { count } = await supabaseAdmin()
    .from("cobros")
    .select("id", { count: "exact", head: true })
    .eq("tienda_id", tiendaId)
    .eq("estado", "pagado");
  return Response.json({ ok: true, pagados: count ?? 0, pagos }, { headers: { "Cache-Control": "no-store" } });
}
