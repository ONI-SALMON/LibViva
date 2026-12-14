import { z } from "zod";
import { HttpError, jsonError, requireTienda } from "@/server/auth";
import { describirErrorProveedor } from "@/server/extractor/errors";
import { visionFromEnv } from "@/server/extractor/provider";
import { extraerDeDictado, ExtractionError } from "@/server/extractor/extract";

/** Dictated debts: text (transcribed in the browser) -> same draft rows as a photo. Nothing becomes a debt until confirmed. */
const body = z.object({ texto: z.string().trim().min(3).max(2000) });

export async function POST(request: Request) {
  try {
    const s = await requireTienda();
    const vision = visionFromEnv();
    if (!vision) throw new HttpError(503, "vision_not_configured");
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "invalid_body");

    let extraccion;
    try {
      extraccion = await extraerDeDictado(vision.client, { model: vision.model, texto: parsed.data.texto });
    } catch (e) {
      if (e instanceof ExtractionError) {
        console.error("[libreta/dictar]", e.message);
        throw new HttpError(422, "extraction_failed");
      }
      const { detalle, log } = describirErrorProveedor(e, vision.provider);
      console.error("[libreta/dictar] provider error", log);
      return Response.json({ ok: false, error: "provider_error", detalle }, { status: 502 });
    }

    const { data, error } = await s.db
      .from("libreta_fotos")
      .insert({ tienda_id: s.tiendaId, extraccion_json: extraccion })
      .select("id")
      .single();
    if (error) throw new Error(error.message);

    return Response.json({ ok: true, fotoId: data.id, extraccion });
  } catch (e) {
    return jsonError(e);
  }
}
