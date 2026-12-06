"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { alertBox, btnPrimary, display, input, label } from "./ui";

export function NuevaTienda() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(false);
    const r = await fetch("/api/tienda", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre }),
    });
    setBusy(false);
    if (r.ok) router.refresh();
    else setErr(true);
  }

  return (
    <form onSubmit={submit} className="space-y-3 pt-10">
      <p className={label}>Primer paso</p>
      <h1 className={`${display} text-[clamp(2.5rem,12vw,4rem)] leading-[1.02]`}>¿Cómo se llama tu tienda?</h1>
      <input
        required
        minLength={2}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        className={input}
        placeholder="Abarrotes Doña Mary"
      />
      <button
        disabled={busy}
        className={`${btnPrimary} w-full`}
      >
        Continuar
      </button>
      {err && <p role="alert" className={alertBox}>No se pudo guardar. Intenta de nuevo.</p>}
    </form>
  );
}
