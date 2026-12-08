import { z } from "zod";
import { centavosToPesos } from "../money";

/** Schemas per docs/PEY_NOTES.md (verified against Pey's OpenAPI, 1-dic-2026). */
const pushRes = z.object({ transactionId: z.string(), codiId: z.string() });
const qrRes = z.object({
  id: z.string(),
  qrString: z.string(),
  qrImage: z.string().nullable().optional(),
});
const linkRes = z.object({ id: z.string(), url: z.string().url() });
export const transactionRes = z.object({
  id: z.string(),
  status: z.enum(["PENDING", "PAID"]),
  amount: z.number(),
  currency: z.string().optional(),
  paymentMethod: z.enum(["CARD", "CODI"]).optional(),
  payableType: z.enum(["PAYMENT_LINK", "API_CODI_QR", "API_CODI_PN"]).optional(),
  payableId: z.string().optional(),
  datePaid: z.number().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type PeyTransaction = z.infer<typeof transactionRes>;

export class PeyError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "PeyError";
  }
}

export class ChargeCapError extends Error {
  constructor(readonly cents: number, readonly cap: number) {
    super(`charge ${cents}c exceeds cap ${cap}c`);
    this.name = "ChargeCapError";
  }
}

export interface PeyConfig {
  apiKey: string;
  baseUrl: string;
  maxChargeCents: number;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Reference id (<= 7 digits) and metadata carry our cobro id so webhooks can be matched. */
export interface ChargeOpts {
  cobroId: string;
  amountCents: number;
  concept?: string;
  expirationSec?: number;
}

export function createPeyClient(cfg: PeyConfig) {
  const doFetch = cfg.fetchImpl ?? fetch;

  function guard(cents: number) {
    if (!Number.isInteger(cents) || cents <= 0) throw new PeyError("invalid amount");
    if (cents > cfg.maxChargeCents) throw new ChargeCapError(cents, cfg.maxChargeCents);
  }

  async function call<T>(method: "GET" | "POST", path: string, schema: z.ZodType<T>, body?: unknown) {
    const res = await doFetch(`${cfg.baseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(cfg.timeoutMs ?? 15_000),
    });
    if (!res.ok) {
      // Pey's error body (never our key) is kept short so it can be logged for diagnosis.
      const txt = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 300);
      throw new PeyError(`Pey ${method} ${path} -> ${res.status}${txt ? ` ${txt}` : ""}`, res.status);
    }
    return schema.parse(await res.json());
  }

  const clip = (s?: string) => (s ? s.slice(0, 40) : undefined); // concept max 40

  return {
    async crearPush(o: ChargeOpts & { phone: string }) {
      guard(o.amountCents);
      if (!/^[0-9]{10}$/.test(o.phone)) throw new PeyError("phone must be 10 digits");
      return call("POST", "/codi/pn", pushRes, {
        amount: centavosToPesos(o.amountCents),
        phoneNumber: o.phone,
        concept: clip(o.concept),
        expiration: Math.max(360, o.expirationSec ?? 360),
        metadata: { cobroId: o.cobroId },
      });
    },
    async crearQR(o: ChargeOpts) {
      guard(o.amountCents);
      return call("POST", "/codi/qr", qrRes, {
        amount: centavosToPesos(o.amountCents),
        concept: clip(o.concept),
        expiration: Math.max(360, o.expirationSec ?? 600),
        generateImage: true,
        metadata: { cobroId: o.cobroId },
      });
    },
    async crearEnlace(o: ChargeOpts & { successUrl: string; backUrl: string }) {
      guard(o.amountCents);
      return call("POST", "/payment-link/create", linkRes, {
        amount: centavosToPesos(o.amountCents),
        successUrl: o.successUrl,
        backUrl: o.backUrl,
        clientReferenceId: o.cobroId,
        metadata: { cobroId: o.cobroId },
      });
    },
    obtenerTransaccion(id: string) {
      return call("GET", `/transaction/${encodeURIComponent(id)}`, transactionRes);
    },
  };
}
export type PeyClient = ReturnType<typeof createPeyClient>;
