/**
 * Sends a correctly SIGNED fake `codi.pn.payment_received` to your local/deployed webhook, to verify the
 * route + DB wiring without waiting for Pey. NOTE: the route still confirms with GET /transaction/{id},
 * so for a full reconcile use a real transactionId from `pnpm pey:smoke` (otherwise expect 503 not_paid_yet/404).
 *   WEBHOOK_URL=http://localhost:3000/api/webhooks/pey TX_ID=<ulid> AMOUNT=0.01 pnpm webhook:test
 * Uses PEY_WEBHOOK_SECRET from .env.local.
 */
import { Webhook } from "standardwebhooks";
import { randomUUID } from "node:crypto";

const secret = process.env.PEY_WEBHOOK_SECRET;
if (!secret) throw new Error("Falta PEY_WEBHOOK_SECRET");
const url = process.env.WEBHOOK_URL ?? "http://localhost:3000/api/webhooks/pey";
const payload = JSON.stringify({
  type: "codi.pn.payment_received",
  amount: Number(process.env.AMOUNT ?? "0.01"),
  transactionId: process.env.TX_ID ?? "01TESTTRANSACTIONID00000",
  datePaid: Math.floor(Date.now() / 1000),
});
const id = `msg_${randomUUID()}`;
const ts = new Date();
const signature = new Webhook(secret).sign(id, ts, payload);

async function main() {
const res = await fetch(url, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    "webhook-id": id,
    "webhook-timestamp": String(Math.floor(ts.getTime() / 1000)),
    "webhook-signature": signature,
  },
  body: payload,
});
console.log(res.status, await res.text());
}
main().catch((e) => {
  console.error("FALLÓ:", e instanceof Error ? e.message : e);
  process.exit(1);
});
