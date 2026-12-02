"use client";
import { useState } from "react";
import { PaymentPanel, type CobroCreado } from "@/components/PaymentPanel";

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
      <div className="rounded-2xl border border-stone-300 bg-white p-4 shadow-sm [background-image:repeating-linear-gradient(transparent,transparent_27px,#c7d2fe_28px)]">
        <p className="text-sm text-stone-500">Libreta de Doña Lupe · ejemplo</p>
        <p className="mt-1 text-xl">
          <b>Visitante demo</b> — debe <b>$0.01</b>
        </p>
        <p className="text-sm text-stone-600">Es un cobro CoDi real de un centavo. Págalo y mira cómo se concilia.</p>
      </div>

      {cobro ? (
        <PaymentPanel cobro={cobro} monto="$0.01" statusUrl={`/api/demo/estado?id=${cobro.cobroId}`} />
      ) : (
        <div className="space-y-3">
          <button
            disabled={busy}
            onClick={() => go("qr")}
            className="min-h-14 w-full rounded-2xl bg-indigo-700 text-lg font-semibold text-white disabled:opacity-50"
          >
            Mostrar QR para pagar
          </button>
          <div className="space-y-2 rounded-2xl bg-white p-3">
            <label className="block text-sm">
              O que te llegue a tu celular (no lo guardamos)
              <input
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 px-3 text-lg"
                placeholder="10 dígitos"
              />
            </label>
            <button
              disabled={busy || phone.length !== 10}
              onClick={() => go("push")}
              className="min-h-12 w-full rounded-xl border-2 border-indigo-700 font-semibold text-indigo-700 disabled:opacity-40"
            >
              Enviar cobro a mi celular
            </button>
          </div>
          {err && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-800">{err}</p>}
        </div>
      )}
    </main>
  );
}
