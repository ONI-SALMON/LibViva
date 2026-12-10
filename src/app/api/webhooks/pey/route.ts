import { env } from "@/server/env";
import { createPeyClient } from "@/server/pey/client";
import { processWebhook } from "@/server/pey/webhook";
import { supabaseWebhookStore } from "@/server/supabase-store";

export async function POST(request: Request) {
  // RAW body: the signature is computed over the exact bytes Pey sent.
  const rawBody = await request.text();
  const headers: Record<string, string> = {};
  request.headers.forEach((v, k) => (headers[k.toLowerCase()] = v));

  const e = env();
  const result = await processWebhook(
    {
      secret: e.PEY_WEBHOOK_SECRET,
      pey: createPeyClient({
        apiKey: e.PEY_API_KEY,
        baseUrl: e.PEY_API_BASE,
        maxChargeCents: e.MAX_CHARGE_CENTS,
      }),
      store: supabaseWebhookStore(),
    },
    { rawBody, headers },
  );
  // Outcome only (status + reason code): no body, headers or secrets, so a missed "Pagado" can be diagnosed from the logs.
  console.log("[webhook/pey]", result.status, JSON.stringify(result.body));
  return Response.json(result.body, { status: result.status });
}
