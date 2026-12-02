import "server-only";
import { z } from "zod";

const schema = z.object({
  PEY_API_KEY: z.string().min(1),
  PEY_API_BASE: z.string().url().default("https://api.pey.mx"),
  PEY_WEBHOOK_SECRET: z.string().min(1),
  /** Hard cap per charge, in centavos. Default $1.00 — there is no Pey sandbox. */
  MAX_CHARGE_CENTS: z.coerce.number().int().positive().default(100),
  ANTHROPIC_API_KEY: z.string().min(1),
  ANTHROPIC_MODEL: z.string().default("claude-sonnet-5-5"),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
