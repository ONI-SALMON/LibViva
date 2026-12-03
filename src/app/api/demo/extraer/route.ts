import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { extraerLibreta, ExtractionError, type VisionClient } from "@/server/extractor/extract";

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
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "invalid_body" }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (limited(ip)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });

  try {
    const extraccion = await extraerLibreta(new Anthropic({ apiKey }) as unknown as VisionClient, {
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5",
      imageBase64: parsed.data.imageBase64,
      mediaType: parsed.data.mediaType,
    });
    return Response.json({ ok: true, extraccion });
  } catch (e) {
    if (e instanceof ExtractionError) return Response.json({ ok: false, error: "extraction_failed" }, { status: 422 });
    return Response.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
