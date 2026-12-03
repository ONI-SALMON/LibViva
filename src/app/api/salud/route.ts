import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Presence-only check of configuration. Never returns values. */
export async function GET() {
  const has = (k: string) => Boolean(process.env[k] && process.env[k]!.length > 0);
  const checks = {
    pey: has("PEY_API_KEY"),
    webhook: has("PEY_WEBHOOK_SECRET"),
    anthropic: has("ANTHROPIC_API_KEY"),
    supabase: has("SUPABASE_URL") && has("SUPABASE_SERVICE_ROLE_KEY") && has("NEXT_PUBLIC_SUPABASE_URL") && has("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    demo: has("DEMO_TIENDA_ID"),
  };
  const demoListo = checks.pey && checks.webhook && checks.supabase && checks.demo;
  return NextResponse.json({ ok: true, checks, demoListo, lecturaDemo: checks.anthropic, maxChargeCents: Number(process.env.MAX_CHARGE_CENTS ?? 100) });
}
