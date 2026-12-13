import { describe, expect, it } from "vitest";
import { estadoVisible } from "@/server/demo-estado";

const now = Date.parse("2026-12-13T12:00:00Z");
const ago = (min: number) => new Date(now - min * 60_000).toISOString();

describe("estadoVisible", () => {
  it("keeps a recent unpaid cobro as is", () => {
    expect(estadoVisible("enviado", ago(5), now)).toBe("enviado");
  });
  it("shows an unpaid cobro older than 10 min as vencido", () => {
    expect(estadoVisible("enviado", ago(11), now)).toBe("vencido");
    expect(estadoVisible("creado", ago(30), now)).toBe("vencido");
  });
  it("never changes a paid or errored cobro", () => {
    expect(estadoVisible("pagado", ago(60), now)).toBe("pagado");
    expect(estadoVisible("error", ago(60), now)).toBe("error");
  });
});
