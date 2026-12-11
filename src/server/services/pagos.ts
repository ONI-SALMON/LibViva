/** Pure helpers for the payments history (no I/O), so they are unit-testable. */

export type CobroEstado = "creado" | "enviado" | "pagado" | "vencido" | "error";
export type CobroCanal = "push" | "qr" | "enlace";

export interface PagoRow {
  id: string;
  canal: CobroCanal;
  monto_centavos: number;
  estado: CobroEstado;
  creado_en: string;
  pagado_en: string | null;
  cliente: string | null;
  concepto: string | null;
  /** Public slug of the client's constancia, only when the client consented. */
  constancia_slug: string | null;
}

export const ESTADO_LABEL: Record<CobroEstado, string> = {
  creado: "Creado",
  enviado: "Esperando pago",
  pagado: "Pagado",
  vencido: "Vencido",
  error: "Error",
};

export const CANAL_LABEL: Record<CobroCanal, string> = {
  push: "Push CoDi",
  qr: "QR CoDi",
  enlace: "Enlace",
};

export interface Resumen {
  cobradoCentavos: number;
  pagados: number;
  enEsperaCentavos: number;
  enEspera: number;
  fallidos: number;
}

export function resumir(rows: Pick<PagoRow, "estado" | "monto_centavos">[]): Resumen {
  const r: Resumen = { cobradoCentavos: 0, pagados: 0, enEsperaCentavos: 0, enEspera: 0, fallidos: 0 };
  for (const p of rows) {
    if (p.estado === "pagado") {
      r.cobradoCentavos += p.monto_centavos;
      r.pagados += 1;
    } else if (p.estado === "creado" || p.estado === "enviado") {
      r.enEsperaCentavos += p.monto_centavos;
      r.enEspera += 1;
    } else {
      r.fallidos += 1;
    }
  }
  return r;
}

/** Neutralise spreadsheet formula injection and quote for CSV. */
export function csvCell(v: string | number | null): string {
  let s = v === null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function pagosToCsv(rows: PagoRow[]): string {
  const head = ["fecha_creado", "fecha_pagado", "cliente", "concepto", "canal", "estado", "monto_mxn"];
  const lines = rows.map((p) =>
    [
      p.creado_en,
      p.pagado_en,
      p.cliente,
      p.concepto,
      CANAL_LABEL[p.canal],
      ESTADO_LABEL[p.estado],
      (p.monto_centavos / 100).toFixed(2),
    ]
      .map(csvCell)
      .join(","),
  );
  return [head.join(","), ...lines].join("\n") + "\n";
}

/** Shape of a joined cobro row as PostgREST returns it (embeds may arrive as object or array). */
type Embed<T> = T | T[] | null;
export interface CobroJoin {
  id: string;
  canal: CobroCanal;
  monto_centavos: number;
  estado: CobroEstado;
  creado_en: string;
  pagado_en: string | null;
  deuda: Embed<{ concepto: string | null; cliente: Embed<{ nombre: string; public_slug?: string | null }> }>;
}

const one = <T,>(x: Embed<T>): T | null => (Array.isArray(x) ? (x[0] ?? null) : x);

export function toPagoRow(c: CobroJoin): PagoRow {
  const deuda = one(c.deuda);
  const cliente = deuda ? one(deuda.cliente) : null;
  return {
    id: c.id,
    canal: c.canal,
    monto_centavos: c.monto_centavos,
    estado: c.estado,
    creado_en: c.creado_en,
    pagado_en: c.pagado_en,
    cliente: cliente?.nombre ?? null,
    concepto: deuda?.concepto ?? null,
    constancia_slug: cliente?.public_slug ?? null,
  };
}
