import { HttpError, jsonError, requireTienda } from "@/server/auth";

/** Polled by the UI after charging. Reads under RLS (cobros_read policy). */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    const s = await requireTienda();
    const { id } = await ctx.params;
    const { data, error } = await s.db
      .from("cobros")
      .select("id, estado, canal, pagado_en")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(404, "not_found");
    return Response.json({ ok: true, estado: data.estado, canal: data.canal, pagadoEn: data.pagado_en });
  } catch (e) {
    return jsonError(e);
  }
}
