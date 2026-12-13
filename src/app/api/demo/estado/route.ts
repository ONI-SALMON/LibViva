import { supabaseAdmin } from "@/server/supabase-store";
import { estadoVisible } from "@/server/demo-estado";

/** Public, minimal: exposes only the state of cobros that belong to the demo tienda. */
export async function GET(request: Request) {
  const tiendaId = process.env.DEMO_TIENDA_ID;
  const id = new URL(request.url).searchParams.get("id");
  if (!tiendaId || !id || !/^[0-9a-f-]{36}$/i.test(id)) {
    return Response.json({ ok: false }, { status: 400 });
  }
  const { data } = await supabaseAdmin()
    .from("cobros")
    .select("estado, creado_en")
    .eq("id", id)
    .eq("tienda_id", tiendaId)
    .maybeSingle();
  if (!data) return Response.json({ ok: false }, { status: 404 });
  return Response.json({ ok: true, estado: estadoVisible(data.estado, data.creado_en) });
}
