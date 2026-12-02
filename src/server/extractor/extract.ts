import { extraccionSchema, SYSTEM_PROMPT, TOOL_NAME, toolInputSchema, type Extraccion } from "./schema";

export type ImageMediaType = "image/jpeg" | "image/png" | "image/webp";

/** Minimal port over the Anthropic SDK so tests can inject a fake. */
export interface VisionClient {
  messages: {
    create(args: unknown): Promise<{ content: Array<{ type: string; name?: string; input?: unknown }> }>;
  };
}

export class ExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExtractionError";
  }
}

export async function extraerLibreta(
  client: VisionClient,
  opts: { model: string; imageBase64: string; mediaType: ImageMediaType },
): Promise<Extraccion> {
  const res = await client.messages.create({
    model: opts.model,
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [
      {
        name: TOOL_NAME,
        description: "Registra las filas transcritas de la libreta de fiado.",
        input_schema: toolInputSchema,
      },
    ],
    tool_choice: { type: "tool", name: TOOL_NAME },
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "base64", media_type: opts.mediaType, data: opts.imageBase64 },
          },
          { type: "text", text: "Transcribe esta página de la libreta de fiado." },
        ],
      },
    ],
  });

  const block = res.content.find((b) => b.type === "tool_use" && b.name === TOOL_NAME);
  if (!block) throw new ExtractionError("model returned no structured result");
  const parsed = extraccionSchema.safeParse(block.input);
  if (!parsed.success) throw new ExtractionError("model output failed validation");
  return parsed.data;
}
