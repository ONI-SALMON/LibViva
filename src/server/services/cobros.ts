import { ChargeCapError, PeyError, type PeyClient } from "../pey/client";

export type Canal = "push" | "qr";

export interface DeudaRef {
  id: string;
  tiendaId: string;
  montoCentavos: number;
  estado: "pendiente" | "en_cobro" | "pagada" | "cancelada";
  concepto: string | null;
  clienteTelefono: string | null;
}

/** Persistence port (Supabase adapter in supabase-cobros.ts; in-memory in tests). */
export interface CobroRepo {
  insertCobro(row: {
    id: string;
    deudaId: string;
    tiendaId: string;
    canal: Canal;
    montoCentavos: number;
  }): Promise<void>;
  updateCobro(
    id: string,
    patch: Partial<{
      canal: Canal;
      estado: "creado" | "enviado" | "error";
      peyTransactionId: string;
      peyCodiId: string;
      qrString: string;
    }>,
  ): Promise<void>;
  marcarDeudaEnCobro(deudaId: string): Promise<void>;
}

export interface CrearCobroInput {
  deuda: DeudaRef; // already authorised by the caller (RLS-scoped read)
  canal: Canal;
  phone?: string;
  newId: () => string;
}

export interface CrearCobroResult {
  cobroId: string;
  canal: Canal;
  fallback: boolean;
  qrString?: string;
  qrImage?: string | null;
}

export class DeudaNoCobrableError extends Error {
  constructor(estado: string) {
    super(`deuda no cobrable (estado: ${estado})`);
    this.name = "DeudaNoCobrableError";
  }
}

/**
 * The amount ALWAYS comes from the stored debt, never from the client.
 * Push falls back to QR if Pey can't deliver it (e.g. payer has no CoDi).
 */
export async function crearCobro(
  deps: { repo: CobroRepo; pey: Pick<PeyClient, "crearPush" | "crearQR"> },
  input: CrearCobroInput,
): Promise<CrearCobroResult> {
  const { deuda } = input;
  if (deuda.estado !== "pendiente" && deuda.estado !== "en_cobro") {
    throw new DeudaNoCobrableError(deuda.estado);
  }
  const cobroId = input.newId();
  const concept = deuda.concepto ?? "Libreta Viva";
  const base = { cobroId, amountCents: deuda.montoCentavos, concept };

  await deps.repo.insertCobro({
    id: cobroId,
    deudaId: deuda.id,
    tiendaId: deuda.tiendaId,
    canal: input.canal,
    montoCentavos: deuda.montoCentavos,
  });

  const phone = input.phone ?? deuda.clienteTelefono ?? undefined;
  let fallback = false;

  try {
    if (input.canal === "push" && phone) {
      try {
        const r = await deps.pey.crearPush({ ...base, phone });
        await deps.repo.updateCobro(cobroId, { estado: "enviado", peyTransactionId: r.transactionId });
        await deps.repo.marcarDeudaEnCobro(deuda.id);
        return { cobroId, canal: "push", fallback: false };
      } catch (e) {
        if (e instanceof ChargeCapError) throw e;
        console.error("[cobros] push failed, falling back to QR:", e instanceof Error ? e.message : "unknown");
        fallback = true; // push failed -> QR below
      }
    } else if (input.canal === "push") {
      fallback = true; // no phone known
    }

    const qr = await deps.pey.crearQR(base);
    await deps.repo.updateCobro(cobroId, {
      canal: "qr",
      estado: "enviado",
      peyCodiId: qr.id,
      qrString: qr.qrString,
    });
    await deps.repo.marcarDeudaEnCobro(deuda.id);
    return { cobroId, canal: "qr", fallback, qrString: qr.qrString, qrImage: qr.qrImage ?? null };
  } catch (e) {
    await deps.repo.updateCobro(cobroId, { estado: "error" });
    if (e instanceof ChargeCapError || e instanceof PeyError) throw e;
    throw e;
  }
}
