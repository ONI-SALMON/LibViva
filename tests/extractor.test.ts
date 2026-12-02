import { describe, it, expect, vi } from "vitest";
import { extraerLibreta, ExtractionError, type VisionClient } from "@/server/extractor/extract";
import { requiereRevision } from "@/server/extractor/schema";

const fake = (content: unknown[]): VisionClient => ({
  messages: { create: vi.fn().mockResolvedValue({ content }) },
});
const opts = { model: "claude-sonnet-5-5", imageBase64: "AAAA", mediaType: "image/jpeg" as const };

describe("extraerLibreta", () => {
  it("returns validated rows from the forced tool call", async () => {
    const c = fake([
      {
        type: "tool_use",
        name: "registrar_libreta",
        input: {
          paginaLegible: true,
          filas: [
            { nombre: "Doña Lupe", monto_centavos: 3500, confianza: "alta" },
            { nombre: "Don Beto", monto_centavos: null, confianza: "baja", nota: "ilegible" },
          ],
        },
      },
    ]);
    const r = await extraerLibreta(c, opts);
    expect(r.filas).toHaveLength(2);
    expect(requiereRevision(r.filas[0])).toBe(false);
    expect(requiereRevision(r.filas[1])).toBe(true); // null amount must be edited by a human
  });

  it("sends the image and forces the tool", async () => {
    const c = fake([
      { type: "tool_use", name: "registrar_libreta", input: { paginaLegible: false, filas: [] } },
    ]);
    await extraerLibreta(c, opts);
    const args = (c.messages.create as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(args.tool_choice).toEqual({ type: "tool", name: "registrar_libreta" });
    expect(args.messages[0].content[0].type).toBe("image");
  });

  it("rejects fractional or negative centavos from the model", async () => {
    const c = fake([
      {
        type: "tool_use",
        name: "registrar_libreta",
        input: { paginaLegible: true, filas: [{ nombre: "X", monto_centavos: 12.5, confianza: "alta" }] },
      },
    ]);
    await expect(extraerLibreta(c, opts)).rejects.toBeInstanceOf(ExtractionError);
  });

  it("fails loudly when the model returns no tool call", async () => {
    await expect(extraerLibreta(fake([{ type: "text" }]), opts)).rejects.toBeInstanceOf(ExtractionError);
  });
});
