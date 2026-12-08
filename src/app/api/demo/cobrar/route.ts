import { z } from "zod";
import { peyClient, supabaseCobroRepo } from "@/server/deps";
import { supabaseAdmin } from "@/server/supabase-store";
import { crearCobro } from "@/server/services/cobros";
import { ChargeCapError, PeyError } from "@/server/pey/client";

/**
 * "Págale tú mismo": public endpoint where a visitor (e.g. a judge) pays a REAL $0.01 CoDi charge.
 * Hard limits: fixed 1 centavo, global rate limit, charges only against DEMO_TIENDA_ID.
 */
const DEMO_CENTS = 1;
const WINDOW_MIN = 10;
const MAX_PER_WINDOW = 20;

const body = z.object({
  canal: z.enum(["qr", "push"]).default("qr"),
  phone: z.string().regex(/^[0-9]{10}$/).optional(),
});

export async function POST(request: Request) {
  const tiendaId = process.env.DEMO_TIENDA_ID;
  if (!tiendaId) return Response.json({ ok: false, error: "demo_not_configured" }, { status: 503 });
  const parsed = body.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });

  const db = supabaseAdmin();
  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const { count } = await db
    .from("cobros")
    .select("id", { count: "exact", head: true })
    .eq("tienda_id", tiendaId)
    .gte("creado_en", since);
  if ((count ?? 0) >= MAX_PER_WINDOW) {
    return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  // One shared "Visitante demo" cliente; the visitor's phone is used for the push but never stored.
  let { data: cliente } = await db
    .from("clientes")
    .select("id")
    .eq("tienda_id", tiendaId)
    .eq("nombre", "Visitante demo")
    .maybeSingle();
  if (!cliente) {
    const ins = await db
      .from("clientes")
      .insert({ tienda_id: tiendaId, nombre: "Visitante demo" })
      .select("id")
      .single();
    cliente = ins.data;
  }
  if (!cliente) return Response.json({ ok: false, error: "demo_setup_failed" }, { status: 500 });

  const { data: deuda, error } = await db
    .from("deudas")
    .insert({
      tienda_id: tiendaId,
      cliente_id: cliente.id,
      monto_centavos: DEMO_CENTS,
      concepto: "Demo Libreta Viva",
    })
    .select("id, tienda_id, monto_centavos, estado, concepto")
    .single();
  if (error || !deuda) return Response.json({ ok: false, error: "demo_setup_failed" }, { status: 500 });

  try {
    const out = await crearCobro(
      { repo: supabaseCobroRepo(), pey: peyClient() },
      {
        deuda: {
          id: deuda.id,
          tiendaId: deuda.tienda_id,
          montoCentavos: deuda.monto_centavos,
          estado: deuda.estado,
          concepto: deuda.concepto,
          clienteTelefono: null,
        },
        canal: parsed.data.canal,
        phone: parsed.data.phone,
        newId: () => crypto.randomUUID(),
      },
    );
    return Response.json({ ok: true, ...out });
  } catch (e) {
    if (e instanceof ChargeCapError) return Response.json({ ok: false, error: "monto_sobre_tope" }, { status: 422 });
    if (e instanceof PeyError) {
      console.error("[demo/cobrar] pey error:", e.message);
      return Response.json({ ok: false, error: "pey_error", detalle: e.status ? `pey_${e.status}` : "pey" }, { status: 502 });
    }
    console.error("[demo] unexpected error");
    return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
  }
}
