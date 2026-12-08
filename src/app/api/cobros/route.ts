import { z } from "zod";
import { HttpError, jsonError, requireTienda } from "@/server/auth";
import { peyClient, supabaseCobroRepo } from "@/server/deps";
import { ChargeCapError, PeyError } from "@/server/pey/client";
import { crearCobro, DeudaNoCobrableError } from "@/server/services/cobros";

const body = z.object({
  deudaId: z.string().uuid(),
  canal: z.enum(["push", "qr"]),
  phone: z.string().regex(/^[0-9]{10}$/).optional(),
});

export async function POST(request: Request) {
  try {
    const s = await requireTienda();
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "invalid_body");

    // RLS-scoped read: if the debt isn't this tendero's, it simply isn't found.
    const { data, error } = await s.db
      .from("deudas")
      .select("id, tienda_id, monto_centavos, estado, concepto, cliente:clientes(telefono)")
      .eq("id", parsed.data.deudaId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new HttpError(404, "deuda_not_found");
    const cliente = Array.isArray(data.cliente) ? data.cliente[0] : data.cliente;

    const out = await crearCobro(
      { repo: supabaseCobroRepo(), pey: peyClient() },
      {
        deuda: {
          id: data.id,
          tiendaId: data.tienda_id,
          montoCentavos: data.monto_centavos,
          estado: data.estado,
          concepto: data.concepto,
          clienteTelefono: cliente?.telefono ?? null,
        },
        canal: parsed.data.canal,
        phone: parsed.data.phone,
        newId: () => crypto.randomUUID(),
      },
    );
    return Response.json({ ok: true, ...out });
  } catch (e) {
    if (e instanceof DeudaNoCobrableError) return Response.json({ ok: false, error: "deuda_no_cobrable" }, { status: 409 });
    if (e instanceof ChargeCapError) return Response.json({ ok: false, error: "monto_sobre_tope" }, { status: 422 });
    if (e instanceof PeyError) {
      console.error("[cobros] pey error:", e.message);
      return Response.json({ ok: false, error: "pey_error", detalle: e.status ? `pey_${e.status}` : "pey" }, { status: 502 });
    }
    return jsonError(e);
  }
}
