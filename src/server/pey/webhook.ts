import { Webhook } from "standardwebhooks";
import { z } from "zod";
import { pesosToCentavos } from "../money";
import type { PeyClient } from "./client";

/** Both CoDi events share these fields (docs/PEY_NOTES.md). */
const eventSchema = z.object({
  type: z.enum(["codi.qr.payment_received", "codi.pn.payment_received"]),
  amount: z.number(),
  transactionId: z.string(),
  codiQrId: z.string().optional(),
  datePaid: z.number().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type PeyEvent = z.infer<typeof eventSchema>;

export interface CobroRef {
  id: string;
  deudaId: string;
  montoCentavos: number;
  estado: "creado" | "enviado" | "pagado" | "vencido" | "error";
}

/** Persistence port. The Supabase adapter implements this; tests use an in-memory one. */
export interface WebhookStore {
  /** true if the event id is new; false if it was already recorded (duplicate). */
  registrarEvento(id: string, tipo: string, payload: unknown): Promise<boolean>;
  liberarEvento(id: string): Promise<void>;
  marcarProcesado(id: string): Promise<void>;
  buscarCobro(k: { transactionId: string; codiQrId?: string }): Promise<CobroRef | null>;
  /** Atomic: cobro -> pagado AND deuda -> pagada. */
  conciliar(cobroId: string, transactionId: string, pagadoEn: Date): Promise<void>;
  alertar(cobroId: string | null, motivo: string, detalle: unknown): Promise<void>;
}

export interface WebhookDeps {
  secret: string;
  pey: Pick<PeyClient, "obtenerTransaccion">;
  store: WebhookStore;
  now?: () => Date;
}

export interface WebhookResult {
  status: number;
  body: { ok: boolean; reason?: string };
}

const res = (status: number, ok: boolean, reason?: string): WebhookResult => ({
  status,
  body: { ok, reason },
});

export async function processWebhook(
  deps: WebhookDeps,
  input: { rawBody: string; headers: Record<string, string> },
): Promise<WebhookResult> {
  // 1) Signature over the RAW body (Standard Webhooks). Reject before touching anything.
  let verified: unknown;
  try {
    verified = new Webhook(deps.secret).verify(input.rawBody, input.headers);
  } catch {
    return res(401, false, "invalid_signature");
  }

  const parsed = eventSchema.safeParse(verified);
  if (!parsed.success) return res(400, false, "unparseable_event");
  const ev = parsed.data;

  const eventId = input.headers["webhook-id"];
  if (!eventId) return res(400, false, "missing_webhook_id");

  // 2) Idempotency by webhook-id.
  const isNew = await deps.store.registrarEvento(eventId, ev.type, ev);
  if (!isNew) return res(200, true, "duplicate");

  const cobro = await deps.store.buscarCobro({
    transactionId: ev.transactionId,
    codiQrId: ev.codiQrId,
  });
  if (!cobro) {
    await deps.store.alertar(null, "cobro_no_encontrado", ev);
    await deps.store.marcarProcesado(eventId);
    return res(200, true, "unknown_cobro");
  }
  if (cobro.estado === "pagado") {
    await deps.store.marcarProcesado(eventId);
    return res(200, true, "already_paid");
  }

  // 3) Never trust the event alone: confirm with Pey.
  let tx;
  try {
    tx = await deps.pey.obtenerTransaccion(ev.transactionId);
  } catch {
    await deps.store.liberarEvento(eventId); // let Pey redeliver
    return res(503, false, "pey_unreachable");
  }
  if (tx.status !== "PAID") {
    await deps.store.liberarEvento(eventId);
    return res(503, false, "not_paid_yet");
  }
  if (pesosToCentavos(tx.amount) !== cobro.montoCentavos) {
    await deps.store.alertar(cobro.id, "monto_distinto", { esperado: cobro.montoCentavos, tx });
    await deps.store.marcarProcesado(eventId);
    return res(200, true, "amount_mismatch");
  }

  const pagadoEn = tx.datePaid ? new Date(tx.datePaid * 1000) : (deps.now?.() ?? new Date());
  await deps.store.conciliar(cobro.id, ev.transactionId, pagadoEn);
  await deps.store.marcarProcesado(eventId);
  return res(200, true, "reconciled");
}
