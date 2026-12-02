"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PaymentPanel, type CobroCreado } from "./PaymentPanel";

const ERRORS: Record<string, string> = {
  monto_sobre_tope: "Este monto supera el tope de seguridad configurado.",
  pey_error: "No se pudo crear el cobro. Intenta de nuevo.",
  deuda_no_cobrable: "Esta deuda ya no se puede cobrar.",
};

export function CobrarButton({
  deudaId,
  monto,
  telefono,
}: {
  deudaId: string;
  monto: string;
  telefono: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState(telefono ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cobro, setCobro] = useState<CobroCreado | null>(null);

  async function cobrar(canal: "push" | "qr") {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/cobros", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deudaId, canal, phone: phone || undefined }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(ERRORS[j.error] ?? "No se pudo cobrar.");
      setCobro(j);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="min-h-12 rounded-xl bg-indigo-700 px-5 font-semibold text-white active:scale-95"
      >
        Cobrar
      </button>
    );
  }
  return (
    <div className="mt-3 w-full space-y-3">
      {cobro ? (
        <PaymentPanel
          cobro={cobro}
          monto={monto}
          statusUrl={`/api/cobros/${cobro.cobroId}`}
          onPaid={() => setTimeout(() => router.refresh(), 2500)}
        />
      ) : (
        <>
          <label className="block text-sm">
            Celular del cliente (10 dígitos)
            <input
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 px-3 text-lg"
              placeholder="55 1234 5678"
            />
          </label>
          <div className="flex gap-2">
            <button
              disabled={busy || phone.length !== 10}
              onClick={() => cobrar("push")}
              className="min-h-12 flex-1 rounded-xl bg-indigo-700 font-semibold text-white disabled:opacity-40"
            >
              Enviar a su celular
            </button>
            <button
              disabled={busy}
              onClick={() => cobrar("qr")}
              className="min-h-12 flex-1 rounded-xl border-2 border-indigo-700 font-semibold text-indigo-700 disabled:opacity-40"
            >
              Mostrar QR
            </button>
          </div>
          {err && <p className="text-sm text-red-700">{err}</p>}
        </>
      )}
    </div>
  );
}
