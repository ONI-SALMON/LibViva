import { describe, it, expect, vi } from "vitest";
import { createPeyClient, ChargeCapError, PeyError } from "@/server/pey/client";
import { pesosToCentavos, centavosToPesos } from "@/server/money";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function client(fetchImpl: typeof fetch, cap = 100) {
  return createPeyClient({
    apiKey: "k",
    baseUrl: "https://api.pey.mx",
    maxChargeCents: cap,
    fetchImpl,
  });
}

describe("money", () => {
  it("round-trips centavos without float drift", () => {
    expect(pesosToCentavos(0.1 + 0.2)).toBe(30);
    expect(centavosToPesos(1)).toBe(0.01);
  });
});

describe("pey client", () => {
  it("refuses charges above the cap BEFORE any network call", async () => {
    const f = vi.fn();
    const c = client(f as unknown as typeof fetch, 100);
    await expect(c.crearQR({ cobroId: "c", amountCents: 101 })).rejects.toBeInstanceOf(ChargeCapError);
    expect(f).not.toHaveBeenCalled();
  });

  it("sends push with MXN pesos, bearer auth and clipped concept", async () => {
    const f = vi.fn().mockResolvedValue(json({ transactionId: "T", codiId: "123" }));
    const c = client(f as unknown as typeof fetch);
    const r = await c.crearPush({
      cobroId: "c1",
      amountCents: 1,
      phone: "5512345678",
      concept: "x".repeat(80),
    });
    expect(r.transactionId).toBe("T");
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("https://api.pey.mx/codi/pn");
    expect(init.headers.Authorization).toBe("Bearer k");
    const body = JSON.parse(init.body);
    expect(body.amount).toBe(0.01);
    expect(body.concept).toHaveLength(40);
    expect(body.expiration).toBeGreaterThanOrEqual(360);
    expect(body.metadata).toEqual({ cobroId: "c1" });
  });

  it("rejects malformed phone numbers", async () => {
    const c = client(vi.fn() as unknown as typeof fetch);
    await expect(c.crearPush({ cobroId: "c", amountCents: 1, phone: "123" })).rejects.toBeInstanceOf(
      PeyError,
    );
  });

  it("surfaces HTTP errors", async () => {
    const f = vi.fn().mockResolvedValue(json({}, 429));
    await expect(client(f as unknown as typeof fetch).obtenerTransaccion("T")).rejects.toMatchObject({
      status: 429,
    });
  });

  it("validates the shape of Pey responses", async () => {
    const f = vi.fn().mockResolvedValue(json({ id: "T", status: "WEIRD", amount: 1 }));
    await expect(client(f as unknown as typeof fetch).obtenerTransaccion("T")).rejects.toThrow();
  });
});
