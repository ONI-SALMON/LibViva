"use client";
import { useEffect } from "react";
import { useCobroEstado } from "@/lib/usePolling";

export interface CobroCreado {
  cobroId: string;
  canal: "push" | "qr";
  fallback: boolean;
  qrString?: string;
  qrImage?: string | null;
}

/** Shows what the payer must do and flips to "Pagado" the moment the webhook reconciles. */
export function PaymentPanel({
  cobro,
  statusUrl,
  monto,
  onPaid,
  onRetry,
}: {
  cobro: CobroCreado;
  statusUrl: string;
  monto: string;
  onPaid?: () => void;
  /** When given, shows a "Nuevo cobro" button (used by the public demo to restart after cancel/expiry). */
  onRetry?: () => void;
}) {
  const estado = useCobroEstado(statusUrl);
  useEffect(() => {
    if (estado === "pagado") onPaid?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  if (estado === "pagado") {
    return (
      <div role="status" className="foil-bg p-1">
        <div className="bg-[#0b0d0c] p-6 text-center">
          <p className="foil-text font-[family-name:var(--font-display)] text-6xl uppercase leading-none">Pagado</p>
          <p className="mt-2 text-[#c9d4cf]">{monto} confirmados por CoDi</p>
        </div>
      </div>
    );
  }
  if (estado === "vencido") {
    return (
      <div role="status" className="bg-[#dde3e6] p-4 text-center text-[#1b2a3a] shadow-[6px_8px_0_#000]">
        <p className="font-[family-name:var(--font-hand)] text-3xl leading-none">Este cobro venció</p>
        <p className="mt-1 text-sm text-[#44566a]">No se recibió el pago a tiempo (o se canceló en el banco). No se cobró nada.</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-3 min-h-12 w-full border-2 border-[#1b2a3a] px-4 font-semibold">
            Generar un cobro nuevo
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="bg-[#dde3e6] p-4 text-center text-[#1b2a3a] shadow-[6px_8px_0_#000]">
      {cobro.canal === "push" ? (
        <>
          <p className="font-[family-name:var(--font-hand)] text-3xl leading-none">Le llegó el cobro a su celular</p>
          <p className="mt-1 text-sm text-[#44566a]">Debe abrir la notificación de su banco y autorizar {monto}.</p>
        </>
      ) : (
        <>
          {cobro.fallback && (
            <p className="mb-2 border border-amber-700/40 bg-amber-100 p-2 text-sm">
              No se pudo enviar al celular. Que escanee este QR con la app de su banco.
            </p>
          )}
          {cobro.qrImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={`Código QR de CoDi por ${monto}`}
              className="mx-auto h-56 w-56"
              src={`data:image/png;base64,${cobro.qrImage}`}
            />
          ) : (
            <p className="break-all font-mono text-xs">{cobro.qrString}</p>
          )}
          <p className="mt-2 text-sm text-[#44566a]">Escanea con la app de tu banco · {monto}</p>
        </>
      )}
      <p className="mt-3 animate-pulse font-mono text-xs uppercase tracking-widest text-[#44566a]">Esperando el pago…</p>
      {estado === "error" && <p className="mt-2 text-red-800">Hubo un problema con este cobro.</p>}
      {onRetry && (
        <button onClick={onRetry} className="mt-3 text-sm underline underline-offset-4">
          ¿Te equivocaste o cancelaste? Generar un cobro nuevo
        </button>
      )}
    </div>
  );
}
