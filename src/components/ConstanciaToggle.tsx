"use client";
import { useState } from "react";

export function ConstanciaToggle({ clienteId, slug: initial }: { clienteId: string; slug: string | null }) {
  const [slug, setSlug] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function set(consentimiento: boolean) {
    setBusy(true);
    const r = await fetch(`/api/clientes/${clienteId}/constancia`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consentimiento }),
    });
    const j = await r.json();
    if (j.ok) setSlug(j.slug);
    setBusy(false);
  }

  return slug ? (
    <div className="text-sm">
      <a className="font-medium text-indigo-700 underline" href={`/c/${slug}`}>
        Ver constancia de buen pagador
      </a>{" "}
      ·{" "}
      <button disabled={busy} className="underline" onClick={() => set(false)}>
        Quitar
      </button>
    </div>
  ) : (
    <button disabled={busy} onClick={() => set(true)} className="text-sm text-indigo-700 underline">
      Crear constancia (el cliente aceptó)
    </button>
  );
}
