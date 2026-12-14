import { z } from "zod";

export const filaSchema = z.object({
  nombre: z.string().min(1),
  monto_centavos: z.number().int().positive().nullable(),
  concepto: z.string().nullish().transform((v) => v ?? undefined),
  fecha: z.string().nullable().optional(),
  confianza: z.enum(["alta", "media", "baja"]),
  nota: z.string().nullish().transform((v) => v ?? undefined),
});

export const MOTIVOS = ["poca_luz", "borrosa", "reflejo", "recortada", "no_es_libreta", "otro"] as const;
export type Motivo = (typeof MOTIVOS)[number];

export const extraccionSchema = z.object({
  paginaLegible: z.boolean(),
  /** why the page could not be read, when paginaLegible is false */
  motivo: z.enum(MOTIVOS).nullish().transform((v) => v ?? undefined),
  filas: z.array(filaSchema),
});
export type Extraccion = z.infer<typeof extraccionSchema>;
export type Fila = z.infer<typeof filaSchema>;

/** JSON schema handed to the model as a forced tool, so output is structured. */
export const TOOL_NAME = "registrar_libreta";
export const toolInputSchema = {
  type: "object",
  properties: {
    paginaLegible: { type: "boolean", description: "false SOLO si no se puede leer ningún renglón" },
    motivo: { type: "string", enum: ["poca_luz", "borrosa", "reflejo", "recortada", "no_es_libreta", "otro"], description: "si paginaLegible es false, la razón" },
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
- paginaLegible=false SOLO si no puedes leer ningún renglón (no es una libreta, está muy oscura, borrosa o cortada). Indica la razón en "motivo" y filas=[].
- Si puedes leer aunque sea un renglón, pon paginaLegible=true y devuelve lo que alcances a leer; marca confianza "baja" en lo dudoso en vez de rechazar la foto.
- Usa null o deja fuera los campos que no apliquen; nunca inventes valores.
- Ignora totales al pie, salvo que haya un renglón de deuda con nombre.`;

/** Rows that must be edited by a human before they can be confirmed. */
export function requiereRevision(f: Fila): boolean {
  return f.monto_centavos === null || f.confianza === "baja";
}

export const DICTADO_PROMPT = `Eres un asistente que convierte lo que un tendero mexicano DICTA en voz alta en filas de su libreta de fiado.
El texto viene de un reconocedor de voz: puede traer errores, muletillas y signos mal puestos.
Reglas:
- Devuelve el resultado SOLO llamando a la herramienta ${TOOL_NAME}.
- Una fila por deuda mencionada. No inventes nombres, montos ni conceptos.
- Normaliza montos dichos en palabras o cifras: "cuarenta y ocho" = 4800 centavos; "135 con 50" o "ciento treinta y cinco cincuenta" = 13550; "veinte pesos" = 2000.
- Si no se dice el monto o es ambiguo, usa monto_centavos=null y confianza "baja" con una nota.
- Si un nombre pudo ser mal transcrito por el reconocedor, baja la confianza y explica en "nota".
- El concepto es lo que se llevó (por ejemplo "tortillas y refresco"); déjalo fuera si no se dice.
- Si el texto no menciona ninguna deuda, pon paginaLegible=false, motivo="otro" y filas=[].
- Si menciona al menos una deuda, paginaLegible=true.`;
