import { describe, expect, it } from "vitest";
import { extraerDeDictado, ExtractionError, type VisionClient } from "@/server/extractor/extract";
import { TOOL_NAME } from "@/server/extractor/schema";

const fake = (content: Array<{ type: string; name?: string; input?: unknown }>) => {
  const calls: unknown[] = [];
  const client: VisionClient = {
    messages: {
      async create(args: unknown) {
        calls.push(args);
        return { content };
      },
    },
  };
  return { client, calls };
};

describe("extraerDeDictado", () => {
  it("returns validated rows from the tool call and sends the text (no image)", async () => {
    const { client, calls } = fake([
      {
        type: "tool_use",
        name: TOOL_NAME,
        input: {
          paginaLegible: true,
          filas: [
            { nombre: "Doña Chela", monto_centavos: 4800, concepto: "tortillas", confianza: "alta" },
            { nombre: "Don Beto", monto_centavos: 13550, confianza: "media" },
          ],
        },
      },
    ]);
    const r = await extraerDeDictado(client, { model: "m", texto: "Doña Chela debe 48 de tortillas" });
    expect(r.filas).toHaveLength(2);
    expect(r.filas[1].monto_centavos).toBe(13550);
    const sent = JSON.stringify(calls[0]);
    expect(sent).toContain("Doña Chela debe 48");
    expect(sent).not.toContain('"type":"image"');
  });

  it("throws ExtractionError when the model returns no tool call", async () => {
    const { client } = fake([{ type: "text" }]);
    await expect(extraerDeDictado(client, { model: "m", texto: "hola" })).rejects.toBeInstanceOf(ExtractionError);
  });

  it("throws ExtractionError when the output fails validation", async () => {
    const { client } = fake([
      { type: "tool_use", name: TOOL_NAME, input: { paginaLegible: true, filas: [{ nombre: "", monto_centavos: -5, confianza: "alta" }] } },
    ]);
    await expect(extraerDeDictado(client, { model: "m", texto: "x y z" })).rejects.toBeInstanceOf(ExtractionError);
  });
});
