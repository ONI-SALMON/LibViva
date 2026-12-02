import { z } from "zod";
import { HttpError, jsonError, requireTienda } from "@/server/auth";
import { env } from "@/server/env";
import { visionClient } from "@/server/deps";
import { extraerLibreta, ExtractionError } from "@/server/extractor/extract";

const body = z.object({
  imageBase64: z.string().min(100).max(7_000_000), // ~5 MB of image
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

export async function POST(request: Request) {
  try {
    const s = await requireTienda();
    const parsed = body.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "invalid_body");

    let extraccion;
    try {
      extraccion = await extraerLibreta(visionClient(), {
        model: env().ANTHROPIC_MODEL,
        imageBase64: parsed.data.imageBase64,
        mediaType: parsed.data.mediaType,
      });
    } catch (e) {
      if (e instanceof ExtractionError) throw new HttpError(422, "extraction_failed");
      throw e;
    }

    // The draft is stored for audit/metrics only; nothing becomes a debt until the tendero confirms.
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
