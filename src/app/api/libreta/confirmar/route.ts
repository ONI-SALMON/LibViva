import { HttpError, jsonError, requireTienda } from "@/server/auth";
import { clienteKey, confirmarSchema, planConfirmacion } from "@/server/services/confirmar";

export async function POST(request: Request) {
  try {
    const s = await requireTienda();
    const parsed = confirmarSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "invalid_body");
    const plan = planConfirmacion(parsed.data.filas);

    // Reuse existing clientes of this tienda (matched by normalised name).
    const { data: existentes, error: e1 } = await s.db
      .from("clientes")
      .select("id, nombre, telefono")
      .eq("tienda_id", s.tiendaId);
    if (e1) throw new Error(e1.message);
    const byKey = new Map<string, string>(
      (existentes ?? []).map((c: { id: string; nombre: string }) => [clienteKey(c.nombre), c.id]),
    );

    const nuevos = plan.clientes.filter((c) => !byKey.has(c.key));
    if (nuevos.length) {
      const { data, error } = await s.db
        .from("clientes")
        .insert(nuevos.map((c) => ({ tienda_id: s.tiendaId, nombre: c.nombre, telefono: c.telefono ?? null })))
        .select("id, nombre");
      if (error) throw new Error(error.message);
      for (const c of data ?? []) byKey.set(clienteKey(c.nombre), c.id);
    }

    const { error: e3 } = await s.db.from("deudas").insert(
      plan.deudas.map((d) => ({
        tienda_id: s.tiendaId,
        cliente_id: byKey.get(d.clienteKey),
        foto_id: parsed.data.fotoId ?? null,
        monto_centavos: d.monto_centavos,
        concepto: d.concepto ?? null,
        fecha_deuda: d.fecha ?? null,
      })),
    );
    if (e3) throw new Error(e3.message);

    if (parsed.data.fotoId) {
      await s.db.from("libreta_fotos").update({ confirmada: true }).eq("id", parsed.data.fotoId);
    }
    return Response.json({ ok: true, deudas: plan.deudas.length, clientesNuevos: nuevos.length });
  } catch (e) {
    return jsonError(e);
  }
}
