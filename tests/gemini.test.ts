import { describe, expect, it, vi } from "vitest";
import { createGeminiVisionClient, parseJsonLoose } from "@/server/extractor/gemini";
import { extraerLibreta } from "@/server/extractor/extract";
import { visionConfigured, visionFromEnv, visionProviderOf } from "@/server/extractor/provider";

const okBody = (text: string) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), { status: 200 });
const rows = { paginaLegible: true, filas: [{ nombre: "Rosa", monto_centavos: 8500, confianza: "alta" }] };

describe("gemini adapter", () => {
  it("envía imagen inline, JSON mode y la llave en cabecera (no en la URL)", async () => {
    const f = vi.fn().mockResolvedValue(okBody(JSON.stringify(rows)));
    const client = createGeminiVisionClient({ apiKey: "K", fetchImpl: f as unknown as typeof fetch });
    const out = await extraerLibreta(client, { model: "gemini-x", imageBase64: "A".repeat(200), mediaType: "image/jpeg" });
    expect(out.filas[0].nombre).toBe("Rosa");
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toContain("/models/gemini-x:generateContent");
    expect(String(url)).not.toContain("K");
    expect(init.headers["x-goog-api-key"]).toBe("K");
    const body = JSON.parse(init.body);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.contents[0].parts[0].inlineData.mimeType).toBe("image/jpeg");
  });

  it("tolera JSON envuelto en ```", async () => {
    const f = vi.fn().mockImplementation(async () => okBody("```json\n" + JSON.stringify(rows) + "\n```"));
    const client = createGeminiVisionClient({ apiKey: "K", fetchImpl: f as unknown as typeof fetch });
    await expect(extraerLibreta(client, { model: "m", imageBase64: "A".repeat(200), mediaType: "image/jpeg" })).resolves.toBeTruthy();
    expect(parseJsonLoose("```\n{\"a\":1}\n```")).toEqual({ a: 1 });
  });

  it("texto no JSON o esquema inválido => ExtractionError (nunca datos inventados)", async () => {
    for (const text of ["no sé", JSON.stringify({ filas: "x" })]) {
      const f = vi.fn().mockImplementation(async () => okBody(text));
      const client = createGeminiVisionClient({ apiKey: "K", fetchImpl: f as unknown as typeof fetch });
      await expect(extraerLibreta(client, { model: "m", imageBase64: "A".repeat(200), mediaType: "image/jpeg" })).rejects.toThrow(/model/);
    }
  });

  it("error HTTP no filtra cuerpo ni llave", async () => {
    const f = vi.fn().mockResolvedValue(new Response("secret-body K", { status: 403 }));
    const client = createGeminiVisionClient({ apiKey: "K", fetchImpl: f as unknown as typeof fetch });
    await expect(client.messages.create({ model: "m", system: "s", tools: [{ name: "t", input_schema: {} }], messages: [{ content: [{ type: "text", text: "x" }] }] })).rejects.toThrow("gemini_http_403");
  });
});

describe("selector de proveedor", () => {
  it("por defecto anthropic; gemini solo si se pide", () => {
    expect(visionProviderOf({})).toBe("anthropic");
    expect(visionProviderOf({ VISION_PROVIDER: "gemini" })).toBe("gemini");
    expect(visionProviderOf({ VISION_PROVIDER: "otro" })).toBe("anthropic");
  });
  it("exige la llave del proveedor elegido", () => {
    expect(visionConfigured({ VISION_PROVIDER: "gemini", ANTHROPIC_API_KEY: "x" })).toBe(false);
    expect(visionConfigured({ VISION_PROVIDER: "gemini", GEMINI_API_KEY: "x" })).toBe(true);
    expect(visionFromEnv({ VISION_PROVIDER: "gemini", GEMINI_API_KEY: "x" })?.model).toBe("gemini-3.8-flash");
    expect(visionFromEnv({ ANTHROPIC_API_KEY: "x" })?.model).toBe("claude-sonnet-5-5");
    expect(visionFromEnv({})).toBeNull();
  });
});

describe("errores de red", () => {
  it("nombra la causa sin filtrar la llave", async () => {
    const f = vi.fn().mockRejectedValue(Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } }));
    const client = createGeminiVisionClient({ apiKey: "K", fetchImpl: f as unknown as typeof fetch });
    await expect(client.messages.create({ model: "m", system: "s", tools: [{ name: "t", input_schema: {} }], messages: [{ content: [{ type: "text", text: "x" }] }] })).rejects.toThrow("gemini_fetch_ENOTFOUND");
  });
});
