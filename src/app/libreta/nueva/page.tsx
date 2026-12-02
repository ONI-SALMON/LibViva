"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { fileToJpegBase64 } from "@/lib/image";

interface Fila {
  nombre: string;
  /** pesos as typed by the user; converted to centavos on confirm */
  pesos: string;
  telefono: string;
  concepto: string;
  confianza: "alta" | "media" | "baja";
  nota?: string;
}

const pesosToCentavos = (s: string): number | null => {
  const n = Number(s.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
};

export default function NuevaLibreta() {
  const router = useRouter();
  const [phase, setPhase] = useState<"pick" | "reading" | "review" | "saving">("pick");
  const [error, setError] = useState<string | null>(null);
  const [fotoId, setFotoId] = useState<string | undefined>();
  const [filas, setFilas] = useState<Fila[]>([]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setPhase("reading");
    try {
      const imageBase64 = await fileToJpegBase64(file);
      const r = await fetch("/api/libreta/extraer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mediaType: "image/jpeg" }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error("No pudimos leer la foto. Intenta con más luz y la página completa.");
      if (!j.extraccion.paginaLegible || j.extraccion.filas.length === 0) {
        throw new Error("La foto no se ve legible. Intenta de nuevo con más luz.");
      }
      setFotoId(j.fotoId);
      setFilas(
        j.extraccion.filas.map(
          (f: { nombre: string; monto_centavos: number | null; concepto?: string; confianza: Fila["confianza"]; nota?: string }) => ({
            nombre: f.nombre,
            pesos: f.monto_centavos ? String(f.monto_centavos / 100) : "",
            telefono: "",
            concepto: f.concepto ?? "",
            confianza: f.confianza,
            nota: f.nota,
          }),
        ),
      );
      setPhase("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setPhase("pick");
    }
  }

  const needsFix = (f: Fila) => pesosToCentavos(f.pesos) === null || f.confianza === "baja" || !f.nombre.trim();
  const upd = (i: number, patch: Partial<Fila>) =>
    setFilas((fs) => fs.map((f, k) => (k === i ? { ...f, ...patch, confianza: patch.pesos !== undefined || patch.nombre !== undefined ? "alta" : f.confianza } : f)));

  async function confirmar() {
    setPhase("saving");
    setError(null);
    const payload = {
      fotoId,
      filas: filas.map((f) => ({
        nombre: f.nombre.trim(),
        telefono: f.telefono || undefined,
        monto_centavos: pesosToCentavos(f.pesos),
        concepto: f.concepto || undefined,
      })),
    };
    const r = await fetch("/api/libreta/confirmar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await r.json();
    if (!j.ok) {
      setError("No se pudo guardar. Revisa los datos.");
      setPhase("review");
      return;
    }
    router.push("/");
    router.refresh();
  }

  if (phase === "pick" || phase === "reading") {
    return (
      <main className="space-y-5 pt-6">
        <h1 className="text-2xl font-bold">Fotografía una página</h1>
        <p className="text-stone-600">Con buena luz, la página completa y derecha.</p>
        <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-400 bg-white text-center">
          <span className="text-5xl">📷</span>
          <span className="mt-2 text-lg font-semibold">{phase === "reading" ? "Leyendo tu libreta…" : "Tomar o elegir foto"}</span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={phase === "reading"}
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-800">{error}</p>}
      </main>
    );
  }

  const blocked = filas.some(needsFix);
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold">Revisa lo que leí</h1>
      <p className="text-sm text-stone-600">
        Corrige lo que esté mal. Las filas en amarillo son las que no leí bien: no se guarda nada hasta que las confirmes.
      </p>
      <ul className="space-y-3">
        {filas.map((f, i) => (
          <li
            key={i}
            className={`space-y-2 rounded-2xl border p-3 ${needsFix(f) ? "border-amber-400 bg-amber-50" : "border-stone-200 bg-white"}`}
          >
            <input
              aria-label="Nombre"
              value={f.nombre}
              onChange={(e) => upd(i, { nombre: e.target.value })}
              className="min-h-11 w-full rounded-lg border border-stone-300 px-3 text-lg font-semibold"
            />
            <div className="flex gap-2">
              <input
                aria-label="Monto en pesos"
                inputMode="decimal"
                value={f.pesos}
                onChange={(e) => upd(i, { pesos: e.target.value })}
                placeholder="$ monto"
                className="min-h-11 w-1/2 rounded-lg border border-stone-300 px-3"
              />
              <input
                aria-label="Celular (opcional)"
                inputMode="numeric"
                maxLength={10}
                value={f.telefono}
                onChange={(e) => setFilas((fs) => fs.map((x, k) => (k === i ? { ...x, telefono: e.target.value.replace(/\D/g, "") } : x)))}
                placeholder="Celular (opcional)"
                className="min-h-11 w-1/2 rounded-lg border border-stone-300 px-3"
              />
            </div>
            {f.nota && <p className="text-xs text-amber-800">{f.nota}</p>}
            <button
              className="text-sm text-red-700 underline"
              onClick={() => setFilas((fs) => fs.filter((_, k) => k !== i))}
            >
              Quitar fila
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-800">{error}</p>}
      <button
        disabled={blocked || filas.length === 0 || phase === "saving"}
        onClick={confirmar}
        className="min-h-14 w-full rounded-2xl bg-indigo-700 text-lg font-semibold text-white disabled:opacity-40"
      >
        {phase === "saving" ? "Guardando…" : `Confirmar ${filas.length} deudas`}
      </button>
      {blocked && <p className="text-center text-sm text-amber-800">Faltan filas por corregir.</p>}
    </main>
  );
}
