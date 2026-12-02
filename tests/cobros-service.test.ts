import { describe, it, expect, vi } from "vitest";
import {
  crearCobro,
  DeudaNoCobrableError,
  type CobroRepo,
  type DeudaRef,
} from "@/server/services/cobros";
import { ChargeCapError, PeyError } from "@/server/pey/client";

const deuda = (over: Partial<DeudaRef> = {}): DeudaRef => ({
  id: "d1",
  tiendaId: "t1",
  montoCentavos: 1,
  estado: "pendiente",
  concepto: "Fiado",
  clienteTelefono: "5512345678",
  ...over,
});

function repo() {
  const calls: string[] = [];
  const r: CobroRepo = {
    insertCobro: vi.fn(async () => void calls.push("insert")),
    updateCobro: vi.fn(async (_id, p) => void calls.push(`update:${JSON.stringify(p)}`)),
    marcarDeudaEnCobro: vi.fn(async () => void calls.push("en_cobro")),
  };
  return { r, calls };
}
const qrOk = async () => ({ id: "QR1", qrString: "000201...", qrImage: "b64" });

describe("crearCobro", () => {
  it("push happy path stores transactionId and marks the debt en_cobro", async () => {
    const { r, calls } = repo();
    const pey = {
      crearPush: vi.fn(async () => ({ transactionId: "TX1", codiId: "1" })),
      crearQR: vi.fn(qrOk),
    };
    const out = await crearCobro({ repo: r, pey }, { deuda: deuda(), canal: "push", newId: () => "c1" });
    expect(out).toMatchObject({ cobroId: "c1", canal: "push", fallback: false });
    expect(pey.crearQR).not.toHaveBeenCalled();
    expect(calls.join("|")).toContain('"peyTransactionId":"TX1"');
    expect(calls).toContain("en_cobro");
  });

  it("always charges the amount stored on the debt (never client-provided)", async () => {
    const { r } = repo();
    const pey = { crearPush: vi.fn(async () => ({ transactionId: "T", codiId: "1" })), crearQR: vi.fn(qrOk) };
    await crearCobro({ repo: r, pey }, { deuda: deuda({ montoCentavos: 1 }), canal: "push", newId: () => "c1" });
    expect(pey.crearPush).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 1, cobroId: "c1" }));
  });

  it("falls back to QR when push fails (payer without CoDi)", async () => {
    const { r } = repo();
    const pey = {
      crearPush: vi.fn(async () => {
        throw new PeyError("boom", 400);
      }),
      crearQR: vi.fn(qrOk),
    };
    const out = await crearCobro({ repo: r, pey }, { deuda: deuda(), canal: "push", newId: () => "c1" });
    expect(out).toMatchObject({ canal: "qr", fallback: true, qrImage: "b64" });
    expect(r.updateCobro).toHaveBeenCalledWith("c1", expect.objectContaining({ peyCodiId: "QR1", canal: "qr" }));
  });

  it("goes straight to QR when no phone is known", async () => {
    const { r } = repo();
    const pey = { crearPush: vi.fn(), crearQR: vi.fn(qrOk) };
    const out = await crearCobro(
      { repo: r, pey },
      { deuda: deuda({ clienteTelefono: null }), canal: "push", newId: () => "c1" },
    );
    expect(out.canal).toBe("qr");
    expect(pey.crearPush).not.toHaveBeenCalled();
  });

  it("does NOT fall back when the amount cap is exceeded", async () => {
    const { r } = repo();
    const pey = {
      crearPush: vi.fn(async () => {
        throw new ChargeCapError(5000, 100);
      }),
      crearQR: vi.fn(qrOk),
    };
    await expect(
      crearCobro({ repo: r, pey }, { deuda: deuda({ montoCentavos: 5000 }), canal: "push", newId: () => "c1" }),
    ).rejects.toBeInstanceOf(ChargeCapError);
    expect(pey.crearQR).not.toHaveBeenCalled();
    expect(r.updateCobro).toHaveBeenCalledWith("c1", { estado: "error" });
  });

  it("marks the cobro as error if both channels fail", async () => {
    const { r } = repo();
    const fail = async () => {
      throw new PeyError("down", 503);
    };
    await expect(
      crearCobro({ repo: r, pey: { crearPush: vi.fn(fail), crearQR: vi.fn(fail) } }, {
        deuda: deuda(),
        canal: "push",
        newId: () => "c1",
      }),
    ).rejects.toBeInstanceOf(PeyError);
    expect(r.updateCobro).toHaveBeenLastCalledWith("c1", { estado: "error" });
  });

  it("refuses debts that are already paid or cancelled", async () => {
    const { r } = repo();
    const pey = { crearPush: vi.fn(), crearQR: vi.fn() };
    for (const estado of ["pagada", "cancelada"] as const) {
      await expect(
        crearCobro({ repo: r, pey }, { deuda: deuda({ estado }), canal: "qr", newId: () => "c" }),
      ).rejects.toBeInstanceOf(DeudaNoCobrableError);
    }
    expect(r.insertCobro).not.toHaveBeenCalled();
  });
});
