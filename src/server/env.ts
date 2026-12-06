import "server-only";
import { z } from "zod";

const schema = z.object({
  PEY_API_KEY: z.string().min(1),
  PEY_API_BASE: z.string().url().default("https://api.pey.mx"),
  PEY_WEBHOOK_SECRET: z.string().min(1),
  /** Hard cap per charge, in centavos. Default $1.00 — there is no Pey sandbox. */
  MAX_CHARGE_CENTS: z.coerce.number().int().positive().default(100),
  /** Which model reads the notebook photos. The selected provider's key is required (see refine below). */
  VISION_PROVIDER: z.enum(["anthropic", "gemini"]).default("anthropic"),
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-sonnet-5-5"),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
}).refine((e) => (e.VISION_PROVIDER === "gemini" ? Boolean(e.GEMINI_API_KEY) : Boolean(e.ANTHROPIC_API_KEY)), {
  message: "Falta la llave del proveedor de visión elegido (VISION_PROVIDER)",
  path: ["VISION_PROVIDER"],
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
