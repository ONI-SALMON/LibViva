"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PaymentPanel, type CobroCreado } from "./PaymentPanel";
import { input } from "./ui";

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
        className="min-h-12 bg-[#0b0d0c] px-5 font-[family-name:var(--font-display)] text-lg uppercase tracking-wide text-[#e9efec] active:translate-y-px"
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
          <label className="block font-mono text-xs uppercase tracking-widest text-[#44566a]">
            Celular del cliente (10 dígitos)
            <input
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              className={`${input} mt-1 normal-case tracking-normal`}
              placeholder="55 1234 5678"
            />
          </label>
          <div className="flex gap-2">
            <button
              disabled={busy || phone.length !== 10}
              onClick={() => cobrar("push")}
              className="min-h-12 flex-1 bg-[#0b0d0c] font-semibold text-[#e9efec] disabled:opacity-40"
            >
              Enviar a su celular
            </button>
            <button
              disabled={busy}
              onClick={() => cobrar("qr")}
              className="min-h-12 flex-1 border-2 border-[#0b0d0c] font-semibold text-[#0b0d0c] disabled:opacity-40"
            >
              Mostrar QR
            </button>
          </div>
          {err && <p className="text-sm text-red-800">{err}</p>}
        </>
      )}
    </div>
  );
}
