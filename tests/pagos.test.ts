import { describe, expect, it } from "vitest";
import { csvCell, pagosToCsv, resumir, toPagoRow } from "@/server/services/pagos";

describe("resumir", () => {
  it("separa cobrado, en espera y fallidos", () => {
    const r = resumir([
      { estado: "pagado", monto_centavos: 1000 },
      { estado: "pagado", monto_centavos: 250 },
      { estado: "enviado", monto_centavos: 500 },
      { estado: "creado", monto_centavos: 100 },
      { estado: "vencido", monto_centavos: 999 },
      { estado: "error", monto_centavos: 999 },
    ]);
    expect(r).toEqual({ cobradoCentavos: 1250, pagados: 2, enEsperaCentavos: 600, enEspera: 2, fallidos: 2 });
  });
});

describe("csv", () => {
  it("neutraliza fórmulas y escapa comillas", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell(null)).toBe("");
  });
  it("genera montos con dos decimales", () => {
    const csv = pagosToCsv([
      { id: "1", canal: "qr", monto_centavos: 1, estado: "pagado", creado_en: "2026-12-05T10:00:00Z", pagado_en: null, cliente: "Ana", concepto: null, constancia_slug: null },
    ]);
    expect(csv.split("\n")[1]).toContain("QR CoDi,Pagado,0.01");
  });
});

describe("toPagoRow", () => {
  it("acepta joins como objeto o arreglo", () => {
    const base = { id: "1", canal: "push" as const, monto_centavos: 5, estado: "pagado" as const, creado_en: "x", pagado_en: null };
    expect(toPagoRow({ ...base, deuda: { concepto: "pan", cliente: { nombre: "Rosa" } } }).cliente).toBe("Rosa");
    expect(toPagoRow({ ...base, deuda: [{ concepto: null, cliente: [{ nombre: "Memo" }] }] }).cliente).toBe("Memo");
    expect(toPagoRow({ ...base, deuda: null }).cliente).toBeNull();
  });

  it("expone la constancia solo si el cliente tiene slug público", () => {
    const base = { id: "1", canal: "qr" as const, monto_centavos: 1, estado: "pagado" as const, creado_en: "x", pagado_en: "y" };
    expect(toPagoRow({ ...base, deuda: { concepto: null, cliente: { nombre: "Rosa", public_slug: "abc123" } } }).constancia_slug).toBe("abc123");
    expect(toPagoRow({ ...base, deuda: { concepto: null, cliente: { nombre: "Rosa" } } }).constancia_slug).toBeNull();
  });
});
