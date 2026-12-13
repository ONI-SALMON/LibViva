/** A demo QR/push stays valid ~10 min at Pey. After that, an unpaid cobro is shown as "vencido" (display only). */
export const DEMO_VIGENCIA_MS = 10 * 60_000;

export function estadoVisible(estado: string, creadoEn: string, now: number = Date.now()): string {
  if ((estado === "creado" || estado === "enviado") && now - new Date(creadoEn).getTime() > DEMO_VIGENCIA_MS) {
    return "vencido";
  }
  return estado;
}
