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
}: {
  cobro: CobroCreado;
  statusUrl: string;
  monto: string;
  onPaid?: () => void;
}) {
  const estado = useCobroEstado(statusUrl);
  useEffect(() => {
    if (estado === "pagado") onPaid?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  if (estado === "pagado") {
    return (
      <div role="status" className="rounded-2xl bg-emerald-600 p-6 text-center text-white">
        <div className="text-5xl">✅</div>
        <p className="mt-2 text-2xl font-bold">¡Pagado!</p>
        <p className="opacity-90">{monto} confirmados por CoDi</p>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-center">
      {cobro.canal === "push" ? (
        <>
          <p className="text-lg font-semibold">Le llegó el cobro a su celular</p>
          <p className="text-sm text-stone-600">Debe abrir la notificación de su banco y autorizar {monto}.</p>
        </>
      ) : (
        <>
          {cobro.fallback && (
            <p className="mb-2 rounded bg-amber-100 p-2 text-sm">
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
          <p className="mt-2 text-sm text-stone-600">Escanea con la app de tu banco · {monto}</p>
        </>
      )}
      <p className="mt-3 animate-pulse text-sm text-stone-500">Esperando el pago…</p>
      {estado === "error" && <p className="mt-2 text-red-700">Hubo un problema con este cobro.</p>}
    </div>
  );
}
