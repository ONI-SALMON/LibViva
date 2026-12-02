import { z } from "zod";

export const filaSchema = z.object({
  nombre: z.string().min(1),
  monto_centavos: z.number().int().positive().nullable(),
  concepto: z.string().optional(),
  fecha: z.string().nullable().optional(),
  confianza: z.enum(["alta", "media", "baja"]),
  nota: z.string().optional(),
});

export const extraccionSchema = z.object({
  paginaLegible: z.boolean(),
  filas: z.array(filaSchema),
});
export type Extraccion = z.infer<typeof extraccionSchema>;
export type Fila = z.infer<typeof filaSchema>;

/** JSON schema handed to the model as a forced tool, so output is structured. */
export const TOOL_NAME = "registrar_libreta";
export const toolInputSchema = {
  type: "object",
  properties: {
    paginaLegible: { type: "boolean", description: "false si la foto no permite leer la libreta" },
    filas: {
      type: "array",
      items: {
        type: "object",
        properties: {
          nombre: { type: "string" },
          monto_centavos: { type: ["integer", "null"], description: "Monto en centavos; null si ilegible" },
          concepto: { type: "string" },
          fecha: { type: ["string", "null"], description: "ISO yyyy-mm-dd si aparece" },
          confianza: { type: "string", enum: ["alta", "media", "baja"] },
          nota: { type: "string" },
        },
        required: ["nombre", "monto_centavos", "confianza"],
      },
    },
  },
  required: ["paginaLegible", "filas"],
} as const;

export const SYSTEM_PROMPT = `Eres un asistente que transcribe libretas de fiado de tiendas mexicanas.
Reglas:
- Devuelve el resultado SOLO llamando a la herramienta ${TOOL_NAME}.
- Una fila por renglón de la libreta. No inventes nombres ni montos.
- Si un monto es ilegible, usa null y confianza "baja".
- Normaliza "35", "$35", "35 pesos", "treinta y cinco" a 3500 centavos.
- Si hay tachones o letra dudosa, baja la confianza y explica en "nota".
- Si la foto no es una libreta o no se puede leer, pon paginaLegible=false y filas=[].
- Ignora totales al pie, salvo que haya un renglón de deuda con nombre.`;

/** Rows that must be edited by a human before they can be confirmed. */
export function requiereRevision(f: Fila): boolean {
  return f.monto_centavos === null || f.confianza === "baja";
}
