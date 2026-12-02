"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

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
      <h1 className="text-2xl font-bold">¿Cómo se llama tu tienda?</h1>
      <input
        required
        minLength={2}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        className="block min-h-12 w-full rounded-xl border border-stone-300 px-3 text-lg"
        placeholder="Abarrotes Doña Mary"
      />
      <button
        disabled={busy}
        className="min-h-12 w-full rounded-xl bg-indigo-700 font-semibold text-white disabled:opacity-50"
      >
        Continuar
      </button>
      {err && <p className="text-red-700">No se pudo guardar. Intenta de nuevo.</p>}
    </form>
  );
}
