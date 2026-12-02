import { describe, it, expect } from "vitest";
import { clienteKey, confirmarSchema, planConfirmacion } from "@/server/services/confirmar";

describe("planConfirmacion", () => {
  it("groups rows of the same person ignoring case and accents", () => {
    const plan = planConfirmacion([
      { nombre: "Doña Lupe", monto_centavos: 3500 },
      { nombre: " dona  lupe ", monto_centavos: 1200, telefono: "5512345678" },
      { nombre: "Don Beto", monto_centavos: 5000 },
    ]);
    expect(plan.clientes).toHaveLength(2);
    expect(plan.deudas).toHaveLength(3);
    expect(plan.clientes.find((c) => c.key === clienteKey("Doña Lupe"))?.telefono).toBe("5512345678");
  });
});

describe("confirmarSchema", () => {
  it("rejects non-integer or non-positive amounts", () => {
    for (const monto_centavos of [0, -5, 12.5]) {
      expect(confirmarSchema.safeParse({ filas: [{ nombre: "A", monto_centavos }] }).success).toBe(false);
    }
  });
  it("rejects malformed phones but accepts an empty one", () => {
    expect(confirmarSchema.safeParse({ filas: [{ nombre: "A", monto_centavos: 100, telefono: "123" }] }).success).toBe(false);
    const ok = confirmarSchema.safeParse({ filas: [{ nombre: "A", monto_centavos: 100, telefono: "" }] });
    expect(ok.success).toBe(true);
  });
  it("requires at least one row", () => {
    expect(confirmarSchema.safeParse({ filas: [] }).success).toBe(false);
  });
});
