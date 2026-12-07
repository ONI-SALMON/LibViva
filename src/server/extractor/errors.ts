/** Secret-free description of a vision-provider failure: `detalle` is safe to show, `log` is for server logs. */
export function describirErrorProveedor(e: unknown, provider: string): { detalle: string; log: string } {
  const err = e as { status?: number; message?: string; error?: { error?: { type?: string; message?: string } } };
  if (e instanceof Error && /^gemini_[A-Za-z0-9_]+$/.test(e.message)) return { detalle: e.message, log: e.message };
  const status = err?.status;
  const tipo = String(err?.error?.error?.type ?? "").replace(/[^a-z_]/g, "").slice(0, 40);
  const msg = String(err?.error?.error?.message ?? err?.message ?? "").slice(0, 300);
  const detalle = status ? [provider, status, tipo].filter(Boolean).join("_") : provider;
  return { detalle, log: `${detalle} ${msg}`.trim() };
}
