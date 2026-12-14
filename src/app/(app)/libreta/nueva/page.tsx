"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { CameraCapture, type Captura } from "@/components/CameraCapture";
import { alertBox, btnPrimary, display, input, label } from "@/components/ui";
import { mensajeErrorLectura, mensajeIlegible } from "@/lib/ilegible";
import { useDictado } from "@/lib/useDictado";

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

  const [camara, setCamara] = useState(false);
  const [voz, setVoz] = useState(false);
  const [texto, setTexto] = useState("");
  const onTexto = useCallback((t: string) => setTexto(t), []);
  const dictado = useDictado(onTexto);

  async function onDictar() {
    dictado.detener();
    setError(null);
    setPhase("reading");
    try {
      const r = await fetch("/api/libreta/dictar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const j = await r.json();
      if (!j.ok) {
        throw new Error(
          j.error === "extraction_failed"
            ? "No pude armar la lista con lo que dictaste. Intenta de nuevo diciendo nombre y monto."
            : mensajeErrorLectura(j),
        );
      }
      if (!j.extraccion.paginaLegible || j.extraccion.filas.length === 0) {
        throw new Error("No encontré deudas en lo que dictaste. Di el nombre y el monto, por ejemplo: «Doña Chela debe 48 pesos de tortillas».");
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

  async function onCaptura(c: Captura) {
    setCamara(false);
    setError(null);
    setPhase("reading");
    try {
      const imageBase64 = c.base64;
      const r = await fetch("/api/libreta/extraer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mediaType: "image/jpeg" }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(mensajeErrorLectura(j));
      if (!j.extraccion.paginaLegible || j.extraccion.filas.length === 0) {
        throw new Error(mensajeIlegible(j.extraccion.motivo));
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
        <p className={label}>Paso 1 de 3</p>
        <h1 className={`${display} text-[clamp(2.5rem,12vw,4rem)] leading-[1.02]`}>Fotografía una página</h1>
        <p className="text-[#9aa8a2]">Con buena luz, la página completa y derecha.</p>
        <button
          onClick={() => setCamara(true)}
          disabled={phase === "reading"}
          className="flex min-h-44 w-full flex-col items-center justify-center border-2 border-dashed border-[#7df9ff]/60 bg-[#131716] text-center hover:border-[#7df9ff] disabled:opacity-60"
        >
          <span aria-hidden className="font-[family-name:var(--font-hand)] text-6xl text-[#7df9ff]">+</span>
          <span className="mt-1 font-[family-name:var(--font-display)] text-xl uppercase tracking-wide">{phase === "reading" ? "Leyendo tu libreta…" : "Abrir cámara"}</span>
        </button>
        {camara && <CameraCapture onCapture={onCaptura} onCancel={() => setCamara(false)} />}
        <div className="space-y-3 border border-[#26302d] bg-[#131716] p-3">
          <button
            type="button"
            onClick={() => setVoz((v) => !v)}
            aria-expanded={voz}
            className="w-full text-left font-[family-name:var(--font-display)] text-lg uppercase tracking-wide"
          >
            {voz ? "−" : "+"} O dicta tus deudas
          </button>
          {voz && (
            <div className="space-y-3">
              <p className="text-sm text-[#9aa8a2]">
                Di nombre, monto y lo que se llevó. Ejemplo: «Doña Chela debe 48 pesos de tortillas, Don Beto 135 con 50 de leche».
              </p>
              <textarea
                aria-label="Texto dictado"
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder={dictado.soportado ? "Toca el micrófono y habla, o escribe aquí." : "Tu navegador no tiene dictado: escribe aquí o usa el micrófono del teclado."}
                className={`${input} w-full`}
              />
              <div className="flex gap-2">
                {dictado.soportado && (
                  <button
                    type="button"
                    onClick={() => (dictado.escuchando ? dictado.detener() : dictado.iniciar(texto))}
                    disabled={phase === "reading"}
                    className="min-h-12 flex-1 border-2 border-[#7df9ff] px-4 font-semibold text-[#7df9ff] disabled:opacity-60"
                  >
                    {dictado.escuchando ? "● Escuchando… toca para parar" : "🎤 Dictar"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDictar}
                  disabled={phase === "reading" || texto.trim().length < 3}
                  className={`${btnPrimary} flex-1`}
                >
                  Armar lista
                </button>
              </div>
              {dictado.error && <p role="alert" className="text-sm text-amber-200">{dictado.error}</p>}
              <p className="text-xs text-[#8a9993]">
                No se guarda el audio. En Chrome el dictado lo procesa el servicio de voz de Google. Siempre revisas la lista antes de guardar nada.
              </p>
            </div>
          )}
        </div>
        {error && <p role="alert" className={alertBox}>{error}</p>}
      </main>
    );
  }

  const blocked = filas.some(needsFix);
  return (
    <main className="space-y-4">
      <p className={label}>Paso 2 de 3</p>
      <h1 className={`${display} text-[clamp(2.5rem,12vw,4rem)] leading-[1.02]`}>Revisa lo que leí</h1>
      <p className="text-sm text-[#9aa8a2]">
        Corrige lo que esté mal. Las filas en ámbar son las que no leí bien: no se guarda nada hasta que las confirmes.
      </p>
      <ul className="space-y-3">
        {filas.map((f, i) => (
          <li
            key={i}
            className={`space-y-2 border p-3 ${needsFix(f) ? "border-amber-300/70 bg-amber-300/10" : "border-[#26302d] bg-[#131716]"}`}
          >
            <input
              aria-label="Nombre"
              value={f.nombre}
              onChange={(e) => upd(i, { nombre: e.target.value })}
              className={`${input} font-semibold`}
            />
            <div className="flex gap-2">
              <div className="relative w-1/2">
                <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[#c3cfc9]">$</span>
                <input
                  aria-label="Monto en pesos"
                  inputMode="decimal"
                  value={f.pesos}
                  onChange={(e) => upd(i, { pesos: e.target.value })}
                  placeholder="monto"
                  className={`${input} w-full pl-7`}
                />
              </div>
              <input
                aria-label="Celular (opcional)"
                inputMode="numeric"
                maxLength={10}
                value={f.telefono}
                onChange={(e) => setFilas((fs) => fs.map((x, k) => (k === i ? { ...x, telefono: e.target.value.replace(/\D/g, "") } : x)))}
                placeholder="Celular (opcional)"
                className={`${input} w-1/2`}
              />
            </div>
            {f.nota && <p className="text-xs text-amber-200">{f.nota}</p>}
            <button
              className="text-sm text-[#ff9a9a] underline"
              onClick={() => setFilas((fs) => fs.filter((_, k) => k !== i))}
            >
              Quitar fila
            </button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className={alertBox}>{error}</p>}
      <button
        disabled={blocked || filas.length === 0 || phase === "saving"}
        onClick={confirmar}
        className={`${btnPrimary} w-full`}
      >
        {phase === "saving" ? "Guardando…" : `Confirmar ${filas.length} deudas`}
      </button>
      {blocked && <p className="text-center text-sm text-amber-200">Faltan filas por corregir.</p>}
    </main>
  );
}
