import { z } from "zod";
import { extraerLibreta, ExtractionError } from "@/server/extractor/extract";
import { visionFromEnv } from "@/server/extractor/provider";

/**
 * Public, stateless reading of a notebook photo for the landing simulator.
 * Stores nothing: the image is sent to Claude and the draft returned. Charges are NOT created here.
 * Rate limit is best-effort and per server instance (serverless memory), keyed by IP.
 */
export const dynamic = "force-dynamic";

const body = z.object({
  imageBase64: z.string().min(100).max(5_000_000),
  mediaType: z.literal("image/jpeg"),
});

const WINDOW_MS = 10 * 60_000;
const MAX_PER_IP = 6;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_IP) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function POST(request: Request) {
  const vision = visionFromEnv();
  if (!vision) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });

  try {
    const extraccion = await extraerLibreta(vision.client, {
      model: vision.model,
      imageBase64: parsed.data.imageBase64,
      mediaType: parsed.data.mediaType,
    });
    return Response.json({ ok: true, extraccion });
  } catch (e) {
    if (e instanceof ExtractionError) {
      console.error("[demo/extraer] extraction_failed:", e.message);
      return Response.json({ ok: false, error: "extraction_failed" }, { status: 422 });
    }
    // Only a short status code is exposed (e.g. gemini_http_403, anthropic_401), never bodies or keys.
    const status = (e as { status?: number }).status;
    const detalle = e instanceof Error && /^gemini_[A-Za-z0-9_]+$/.test(e.message) ? e.message : status ? `${vision.provider}_${status}` : vision.provider;
    console.error("[demo/extraer] provider error:", detalle);
    return Response.json({ ok: false, error: "server_error", detalle }, { status: 502 });
  }
}
