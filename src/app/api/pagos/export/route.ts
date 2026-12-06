import { HttpError, jsonError, requireTienda } from "@/server/auth";
import { pagosToCsv, toPagoRow, type CobroJoin } from "@/server/services/pagos";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  try {
    const s = await requireTienda();
    const { data, error } = await s.db
      .from("cobros")
      .select("id, canal, monto_centavos, estado, creado_en, pagado_en, deuda:deudas(concepto, cliente:clientes(nombre))")
      .order("creado_en", { ascending: false })
      .limit(5000);
    if (error) throw new HttpError(500, "query_failed");
    const csv = pagosToCsv(((data ?? []) as unknown as CobroJoin[]).map(toPagoRow));
    return new Response("﻿" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="pagos-libreta-viva.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return jsonError(e);
  }
}
