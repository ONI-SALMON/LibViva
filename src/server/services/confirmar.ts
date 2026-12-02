import { z } from "zod";

export const filaConfirmadaSchema = z.object({
  nombre: z.string().trim().min(1).max(80),
  telefono: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  monto_centavos: z.number().int().positive().max(100_000_00),
  concepto: z.string().trim().max(120).optional(),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const confirmarSchema = z.object({
  fotoId: z.string().uuid().optional(),
  filas: z.array(filaConfirmadaSchema).min(1).max(200),
});
export type FilaConfirmada = z.infer<typeof filaConfirmadaSchema>;

export interface PlanConfirmacion {
  clientes: { key: string; nombre: string; telefono?: string }[];
  deudas: { clienteKey: string; monto_centavos: number; concepto?: string; fecha?: string | null }[];
}

/** Normalised key so "Doña Lupe" and "dona lupe " collapse into one cliente. */
export function clienteKey(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function planConfirmacion(filas: FilaConfirmada[]): PlanConfirmacion {
  const clientes = new Map<string, { key: string; nombre: string; telefono?: string }>();
  const deudas: PlanConfirmacion["deudas"] = [];
  for (const f of filas) {
    const key = clienteKey(f.nombre);
    const c = clientes.get(key);
    if (!c) clientes.set(key, { key, nombre: f.nombre, telefono: f.telefono });
    else if (!c.telefono && f.telefono) c.telefono = f.telefono;
    deudas.push({ clienteKey: key, monto_centavos: f.monto_centavos, concepto: f.concepto, fecha: f.fecha });
  }
  return { clientes: [...clientes.values()], deudas };
}
