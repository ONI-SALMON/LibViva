"use client";
import { useState } from "react";
import { PaymentPanel, type CobroCreado } from "@/components/PaymentPanel";
import { alertBox, btnGhost, btnPrimary, input, paper } from "@/components/ui";

const ERR: Record<string, string> = {
  demo_not_configured: "La demo todavía no está configurada.",
  rate_limited: "Hay muchas pruebas en este momento. Intenta en unos minutos.",
  pey_error: "No se pudo crear el cobro. Intenta de nuevo.",
};

export default function Demo() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cobro, setCobro] = useState<CobroCreado | null>(null);

  async function go(canal: "push" | "qr") {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/demo/cobrar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ canal, phone: canal === "push" ? phone : undefined }),
    });
    const j = await r.json();
    setBusy(false);
    if (!j.ok) return setErr(ERR[j.error] ?? "No se pudo crear el cobro.");
    setCobro(j);
  }

  return (
    <main className="space-y-5 pt-6">
      <div className={`${paper} p-4`}>
        <p className="font-mono text-xs uppercase tracking-widest text-[#44566a]">Libreta de Doña Lupe · ejemplo</p>
        <p className="mt-1 font-[family-name:var(--font-hand)] text-3xl">
          <b>Visitante demo</b> — debe <b>$0.01</b>
        </p>
        <p className="text-sm text-[#44566a]">Es un cobro CoDi real de un centavo. Págalo y mira cómo se concilia.</p>
      </div>

      {cobro ? (
        <PaymentPanel cobro={cobro} monto="$0.01" statusUrl={`/api/demo/estado?id=${cobro.cobroId}`} onRetry={() => setCobro(null)} />
      ) : (
        <div className="space-y-3">
          <button
            disabled={busy}
            onClick={() => go("qr")}
            className={`${btnPrimary} w-full`}
          >
            Mostrar QR para pagar
          </button>
          <div className="space-y-2 border border-[#26302d] bg-[#131716] p-3">
            <label className="block font-mono text-xs uppercase tracking-widest text-[#8a9993]">
              O que te llegue a tu celular (no lo guardamos)
              <input
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className={`${input} mt-1 normal-case tracking-normal`}
                placeholder="10 dígitos"
              />
            </label>
            <button
              disabled={busy || phone.length !== 10}
              onClick={() => go("push")}
              className={`${btnGhost} w-full`}
            >
              Enviar cobro a mi celular
            </button>
          </div>
          {err && <p role="alert" className={alertBox}>{err}</p>}
        </div>
      )}
    </main>
  );
}
