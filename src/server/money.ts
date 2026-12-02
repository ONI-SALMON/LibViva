/** Money helpers. Internally everything is integer centavos; Pey speaks MXN as a number. */

export function pesosToCentavos(pesos: number): number {
  if (!Number.isFinite(pesos)) throw new Error("invalid amount");
  return Math.round(pesos * 100);
}

export function centavosToPesos(centavos: number): number {
  if (!Number.isInteger(centavos)) throw new Error("centavos must be an integer");
  return centavos / 100;
}

export function formatMXN(centavos: number): string {
  return new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    centavos / 100,
  );
}
