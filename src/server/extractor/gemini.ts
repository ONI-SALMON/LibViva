import type { VisionClient } from "./extract";

interface Opts {
  apiKey: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface CreateArgs {
  model: string;
  system: string;
  tools: { name: string; input_schema: unknown }[];
  messages: { content: { type: string; source?: { media_type: string; data: string }; text?: string }[] }[];
}

/** Models sometimes wrap JSON in ``` fences even when asked for application/json. */
export function parseJsonLoose(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(t);
}

/**
 * Adapts Google's generateContent REST API to the VisionClient port used by the extractor,
 * so the rest of the app (validation, review, confirmation) does not care about the provider.
 * Output is requested as JSON and is ALWAYS re-validated with Zod by the caller.
 */
export function createGeminiVisionClient(o: Opts): VisionClient {
  const base = o.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta";
  const doFetch = o.fetchImpl ?? fetch;
  return {
    messages: {
      async create(args: unknown) {
        const a = args as CreateArgs;
        const tool = a.tools[0];
        const parts = a.messages[0].content.map((c) =>
          c.type === "image" && c.source
            ? { inlineData: { mimeType: c.source.media_type, data: c.source.data } }
            : { text: c.text ?? "" },
        );
        const system =
          `${a.system}\n\nIMPORTANTE: no hay herramientas disponibles. En lugar de llamar a ${tool.name}, ` +
          `responde SOLO con un objeto JSON que cumpla este esquema, sin texto adicional:\n${JSON.stringify(tool.input_schema)}`;

        let res: Response;
        try {
          res = await doFetch(`${base}/models/${encodeURIComponent(a.model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": o.apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts }],
            generationConfig: { responseMimeType: "application/json", temperature: 0 },
          }),
          signal: AbortSignal.timeout(o.timeoutMs ?? 60_000),
          });
        } catch (e) {
          // Short, secret-free reason: error class or network code (e.g. TimeoutError, ENOTFOUND).
          const code = (e as { cause?: { code?: string } }).cause?.code;
          throw new Error(`gemini_fetch_${code ?? (e instanceof Error ? e.name : "error")}`);
        }
        // Never include the response body or request in errors: it may echo the image.
        if (!res.ok) throw new Error(`gemini_http_${res.status}`);

        let json: { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        try {
          json = await res.json();
        } catch {
          throw new Error("gemini_bad_response");
        }
        const text = (json.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("");
        let input: unknown;
        try {
          input = parseJsonLoose(text);
        } catch {
          return { content: [] }; // extractor turns this into ExtractionError
        }
        return { content: [{ type: "tool_use", name: tool.name, input }] };
      },
    },
  };
}
