import { describe, it, expect, beforeEach } from "vitest";
import { Webhook } from "standardwebhooks";
import { processWebhook, type CobroRef, type WebhookStore } from "@/server/pey/webhook";
import type { PeyTransaction } from "@/server/pey/client";

const SECRET = "whsec_" + Buffer.from("test-secret-0123456789abcdef").toString("base64");

function memStore(cobro: CobroRef | null) {
  const events = new Map<string, { procesado: boolean }>();
  const log = { conciliados: [] as string[], alertas: [] as string[] };
  const store: WebhookStore = {
    async registrarEvento(id) {
      if (events.has(id)) return false;
      events.set(id, { procesado: false });
      return true;
    },
    async liberarEvento(id) {
      events.delete(id);
    },
    async marcarProcesado(id) {
      const e = events.get(id);
      if (e) e.procesado = true;
    },
    async buscarCobro() {
      return cobro;
    },
    async conciliar(cobroId) {
      log.conciliados.push(cobroId);
      if (cobro) cobro.estado = "pagado";
    },
    async alertar(_id, motivo) {
      log.alertas.push(motivo);
    },
  };
  return { store, log, events };
}

function signed(payload: object, id = "msg_1") {
  const raw = JSON.stringify(payload);
  const ts = new Date();
  const sig = new Webhook(SECRET).sign(id, ts, raw);
  return {
    rawBody: raw,
    headers: {
      "webhook-id": id,
      "webhook-timestamp": String(Math.floor(ts.getTime() / 1000)),
      "webhook-signature": sig,
    },
  };
}

const event = {
  type: "codi.pn.payment_received",
  amount: 0.01,
  transactionId: "TX1",
  datePaid: 1_800_000_000,
};
const paid = (over: Partial<PeyTransaction> = {}): PeyTransaction => ({
  id: "TX1",
  status: "PAID",
  amount: 0.01,
  datePaid: 1_800_000_000,
  ...over,
});

describe("processWebhook", () => {
  let cobro: CobroRef;
  beforeEach(() => {
    cobro = { id: "c1", deudaId: "d1", montoCentavos: 1, estado: "enviado" };
  });

  it("rejects an invalid signature and touches nothing", async () => {
    const m = memStore(cobro);
    const input = signed(event);
    input.headers["webhook-signature"] = "v1,AAAA";
    const r = await processWebhook(
      { secret: SECRET, pey: { obtenerTransaccion: async () => paid() }, store: m.store },
      input,
    );
    expect(r.status).toBe(401);
    expect(m.events.size).toBe(0);
    expect(m.log.conciliados).toEqual([]);
  });

  it("rejects a body tampered after signing", async () => {
    const m = memStore(cobro);
    const input = signed(event);
    input.rawBody = input.rawBody.replace("0.01", "9999");
    const r = await processWebhook(
      { secret: SECRET, pey: { obtenerTransaccion: async () => paid() }, store: m.store },
      input,
    );
    expect(r.status).toBe(401);
  });

  it("reconciles a valid event confirmed by Pey", async () => {
    const m = memStore(cobro);
    const r = await processWebhook(
      { secret: SECRET, pey: { obtenerTransaccion: async () => paid() }, store: m.store },
      signed(event),
    );
    expect(r.status).toBe(200);
    expect(r.body.reason).toBe("reconciled");
    expect(m.log.conciliados).toEqual(["c1"]);
  });

  it("is idempotent: a duplicate delivery does not reconcile twice", async () => {
    const m = memStore(cobro);
    const deps = { secret: SECRET, pey: { obtenerTransaccion: async () => paid() }, store: m.store };
    await processWebhook(deps, signed(event, "msg_dup"));
    const r2 = await processWebhook(deps, signed(event, "msg_dup"));
    expect(r2.body.reason).toBe("duplicate");
    expect(m.log.conciliados).toHaveLength(1);
  });

  it("does NOT reconcile when Pey says PENDING, and asks for redelivery", async () => {
    const m = memStore(cobro);
    const r = await processWebhook(
      {
        secret: SECRET,
        pey: { obtenerTransaccion: async () => paid({ status: "PENDING" }) },
        store: m.store,
      },
      signed(event),
    );
    expect(r.status).toBe(503);
    expect(m.log.conciliados).toEqual([]);
    expect(m.events.size).toBe(0); // released so a redelivery is processed
  });

  it("does NOT reconcile when the amount differs; raises an alert", async () => {
    const m = memStore(cobro);
    const r = await processWebhook(
      {
        secret: SECRET,
        pey: { obtenerTransaccion: async () => paid({ amount: 5 }) },
        store: m.store,
      },
      signed(event),
    );
    expect(r.body.reason).toBe("amount_mismatch");
    expect(m.log.conciliados).toEqual([]);
    expect(m.log.alertas).toEqual(["monto_distinto"]);
  });

  it("asks for redelivery when Pey is unreachable", async () => {
    const m = memStore(cobro);
    const r = await processWebhook(
      {
        secret: SECRET,
        pey: {
          obtenerTransaccion: async () => {
            throw new Error("boom");
          },
        },
        store: m.store,
      },
      signed(event),
    );
    expect(r.status).toBe(503);
    expect(m.log.conciliados).toEqual([]);
  });

  it("ignores events for unknown cobros but records an alert", async () => {
    const m = memStore(null);
    const r = await processWebhook(
      { secret: SECRET, pey: { obtenerTransaccion: async () => paid() }, store: m.store },
      signed(event),
    );
    expect(r.body.reason).toBe("unknown_cobro");
    expect(m.log.alertas).toEqual(["cobro_no_encontrado"]);
  });
});
