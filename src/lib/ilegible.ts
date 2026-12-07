/** Plain-language explanation for a page the model could not read. */
export function mensajeIlegible(motivo?: string | null): string {
  switch (motivo) {
    case "poca_luz":
      return "La foto salió oscura. Acércate a una ventana o enciende una luz y repite.";
    case "borrosa":
      return "La foto salió borrosa. Sostén firme el celular, deja que enfoque y repite.";
    case "reflejo":
      return "Hay un reflejo sobre la página. Cambia el ángulo para evitar el brillo y repite.";
    case "recortada":
      return "La página sale cortada. Encuádrala completa y derecha, y repite.";
    case "no_es_libreta":
      return "No parece una página de libreta de fiado. Fotografía una hoja con nombres y montos.";
    default:
      return "No se alcanzó a leer ningún renglón. Prueba con luz pareja, la página completa y derecha.";
  }
}

/** Message for a failed extraction request, using only the short codes the API exposes. */
export function mensajeErrorLectura(j: { error?: string; detalle?: string }): string {
  if (j.error === "vision_not_configured" || j.error === "not_configured") {
    return "Falta configurar la llave del modelo en el servidor.";
  }
  if (j.error === "extraction_failed") {
    return "El modelo respondió, pero no pude armar la lista. Intenta de nuevo con la misma foto; si se repite, cambia el encuadre.";
  }
  if (j.error === "unauthorized" || j.error === "no_tienda") return "Tu sesión expiró. Entra de nuevo.";
  return `No se pudo completar la lectura${j.detalle ? ` (${j.detalle})` : j.error ? ` (${j.error})` : ""}. Si se repite, avísale al autor.`;
}
