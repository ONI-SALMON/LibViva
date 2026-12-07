"use client";
import { useEffect, useRef, useState } from "react";
import { mensajeIlegible } from "@/lib/ilegible";
import { chime } from "@/lib/chime";
import { CameraCapture, type Captura } from "@/components/CameraCapture";

type Fase = "foto" | "leyendo" | "revisar" | "cobrar";
type EstadoDeuda = "pendiente" | "enviado" | "pagado";

interface Deuda {
  id: string;
  nombre: string;
  concepto: string;
  centavos: number;
  estado: EstadoDeuda;
  incluir: boolean;
  /** amount as typed while editing */
  pesos?: string;
}

const EJEMPLO: Omit<Deuda, "estado" | "incluir">[] = [
  { id: "d1", nombre: "Doña Chela", concepto: "tortillas y refresco", centavos: 4800 },
  { id: "d2", nombre: "Don Beto", concepto: "leche, huevo, gas", centavos: 13550 },
  { id: "d3", nombre: "Joaquín", concepto: "cigarros sueltos", centavos: 6000 },
  { id: "d4", nombre: "La Güera", concepto: "pan de la mañana", centavos: 2300 },
];

const mxn = (c: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(c / 100);

/** In-browser walkthrough. Nothing here calls Pey, Anthropic or Supabase. */
export function Simulator() {
  const [fase, setFase] = useState<Fase>("foto");
  const [deudas, setDeudas] = useState<Deuda[]>([]);
  const timers = useRef<number[]>([]);
  const [camara, setCamara] = useState(false);
  const [foto, setFoto] = useState<string | null>(null);
  const [lecturaDisp, setLecturaDisp] = useState<boolean | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/salud")
      .then((r) => r.json())
      .then((j) => setLecturaDisp(Boolean(j.lecturaDemo)))
      .catch(() => setLecturaDisp(false));
  }, []);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  function tomarFoto() {
    setFase("leyendo");
    later(() => {
      setDeudas(EJEMPLO.map((d) => ({ ...d, estado: "pendiente", incluir: true })));
      setFase("revisar");
    }, 1800);
  }

  async function leerFoto(c: Captura) {
    setCamara(false);
    setAviso(null);
    setFoto(c.dataUrl);
    setFase("leyendo");
    try {
      const r = await fetch("/api/demo/extraer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: c.base64, mediaType: "image/jpeg" }),
      });
      const j = await r.json();
      if (r.status === 429) throw new Error("Hay muchas lecturas en este momento. Intenta en unos minutos.");
      if (!j.ok) {
        if (j.error === "not_configured") throw new Error("La lectura de fotos todavía no está configurada en este sitio (falta la llave del modelo).");
        if (j.error === "extraction_failed") throw new Error("El modelo respondió, pero no pude armar una lista con esa foto. Prueba con más luz y la página completa.");
        throw new Error(`No se pudo contactar al modelo${j.detalle ? ` (${j.detalle})` : ""}. Revisa la llave y el modelo configurados.`);
      }
      if (!j.extraccion.paginaLegible) throw new Error(mensajeIlegible(j.extraccion.motivo));
      const filas = (j.extraccion.filas as { nombre: string; monto_centavos: number | null; concepto?: string }[])
        .filter((f) => f.monto_centavos && f.nombre.trim())
        .slice(0, 12);
      if (filas.length === 0) throw new Error("No encontré nombres con monto en esa foto.");
      setDeudas(
        filas.map((f, i) => ({
          id: `r${i}`,
          nombre: f.nombre.trim(),
          concepto: f.concepto ?? "",
          centavos: f.monto_centavos as number,
          estado: "pendiente" as const,
          incluir: true,
        })),
      );
      setFase("revisar");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "No pude leer esa foto.");
      setFoto(null);
      setFase("foto");
    }
  }

  function editar(id: string, patch: Partial<Deuda>) {
    setDeudas((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function agregarFila() {
    setDeudas((ds) => [...ds, { id: `n${Date.now()}`, nombre: "", concepto: "", centavos: 0, pesos: "", estado: "pendiente", incluir: true }]);
  }

  const filasInvalidas = deudas.some((d) => d.incluir && (d.centavos <= 0 || !d.nombre.trim()));

  function confirmar() {
    setDeudas((ds) => ds.filter((d) => d.incluir));
    setFase("cobrar");
  }

  function cobrar(id: string) {
    setDeudas((ds) => ds.map((d) => (d.id === id ? { ...d, estado: "enviado" } : d)));
    later(() => {
      setDeudas((ds) => ds.map((d) => (d.id === id ? { ...d, estado: "pagado" } : d)));
      chime();
    }, 2600);
  }

  function reiniciar() {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setDeudas([]);
    setFoto(null);
    setAviso(null);
    setFase("foto");
  }

  const cobrado = deudas.filter((d) => d.estado === "pagado").reduce((a, d) => a + d.centavos, 0);
  const pendiente = deudas.filter((d) => d.estado !== "pagado").reduce((a, d) => a + d.centavos, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative -rotate-1 rounded-sm bg-[#dde3e6] p-5 text-[#1b2a3a] shadow-[8px_10px_0_#000]">
        <p className="font-mono text-xs uppercase tracking-widest text-[#1b2a3a]/60">{foto ? "Tu foto · no se guarda" : "Libreta de ejemplo · tienda en la Narvarte"}</p>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="Tu foto de la libreta" className="mt-3 max-h-[420px] w-full object-contain" />
        ) : (
        <ul className="ruled mt-3 font-[family-name:var(--font-hand)] text-3xl leading-[56px]">
          {EJEMPLO.map((d) => (
            <li key={d.id} className="flex justify-between gap-3">
              <span>
                {d.nombre} — {d.concepto}
              </span>
              <span className="font-bold">{mxn(d.centavos)}</span>
            </li>
          ))}
        </ul>
        )}
        {fase === "leyendo" && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
            <div className="foil-bg absolute inset-x-0 h-2 animate-[scan_1.8s_ease-in-out_forwards] opacity-90" />
          </div>
        )}
      </div>

      {camara && <CameraCapture onCapture={leerFoto} onCancel={() => setCamara(false)} />}
      <div className="flex flex-col gap-4">
        <p role="note" className="w-fit border border-amber-300/60 px-3 py-1 font-mono text-xs uppercase tracking-widest text-amber-200">
          Simulación · no se envía ningún cobro
        </p>

        {fase === "foto" && (
          <div className="space-y-3">
            <p className="text-lg text-[#c3cfc9]">Usa la libreta de ejemplo, o fotografía una tuya.</p>
            <div className="flex flex-wrap gap-3">
              <button onClick={tomarFoto} className="min-h-14 bg-[#e9efec] px-6 font-[family-name:var(--font-display)] text-xl uppercase tracking-wide text-[#0b0d0c] hover:bg-white">
                Usar la de ejemplo
              </button>
              <button
                onClick={() => setCamara(true)}
                disabled={!lecturaDisp}
                className="min-h-14 border-2 border-[#7df9ff] px-6 font-[family-name:var(--font-display)] text-xl uppercase tracking-wide text-[#7df9ff] hover:bg-[#7df9ff] hover:text-[#0b0d0c] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Usar mi cámara
              </button>
            </div>
            <p className="text-sm text-[#9aa8a2]">
              {lecturaDisp === false
                ? "La lectura con tu cámara se activa cuando Claude está configurado en este despliegue."
                : "Con tu cámara, Claude lee tu foto de verdad. La foto no se guarda; el cobro sigue siendo simulado."}
            </p>
            {aviso && <p role="alert" className="border border-amber-300/60 p-3 text-amber-200">{aviso}</p>}
          </div>
        )}

        {fase === "leyendo" && (
          <p role="status" className="text-lg text-[#c3cfc9]">
            Claude está leyendo la letra de la libreta…
          </p>
        )}

        {fase === "revisar" && (
          <div className="space-y-3">
            <p className="text-lg text-[#c3cfc9]">Esto fue lo que leyó. Corrige cualquier nombre o monto; nada se guarda hasta que tú lo confirmes.</p>
            <ul className="divide-y divide-[#26302d] border-y border-[#26302d]">
              {deudas.map((d) => (
                <li key={d.id} className={`flex items-center gap-3 py-2 ${d.incluir ? "" : "opacity-50"}`}>
                  <input
                    type="checkbox"
                    aria-label={`Incluir a ${d.nombre || "esta fila"}`}
                    checked={d.incluir}
                    onChange={(e) => editar(d.id, { incluir: e.target.checked })}
                    className="size-5 shrink-0 accent-[#7df9ff]"
                  />
                  <input
                    aria-label="Nombre"
                    value={d.nombre}
                    onChange={(e) => editar(d.id, { nombre: e.target.value })}
                    className="min-h-11 min-w-0 flex-1 border border-[#3b4a45] bg-[#131716] px-2 text-[#e9efec] focus:border-[#7df9ff] focus:outline-none"
                  />
                  <div className="relative w-24 shrink-0">
                    <span aria-hidden className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[#c3cfc9]">$</span>
                  <input
                    aria-label="Monto en pesos"
                    inputMode="decimal"
                    value={d.pesos ?? String(d.centavos / 100)}
                    onChange={(e) => {
                      const txt = e.target.value;
                      const n = Number(txt.replace(",", "."));
                      editar(d.id, { pesos: txt, centavos: Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0 });
                    }}
                    className={`min-h-11 w-full pl-6 border bg-[#131716] px-2 font-mono text-[#e9efec] focus:outline-none ${d.incluir && d.centavos <= 0 ? "border-amber-300" : "border-[#3b4a45] focus:border-[#7df9ff]"}`}
                  />
                  </div>
                </li>
              ))}
            </ul>
            <button onClick={agregarFila} className="text-sm text-[#c3cfc9] underline underline-offset-4 hover:text-white">
              Agregar una fila que no leí
            </button>
            {filasInvalidas && <p role="note" className="text-sm text-amber-200">Faltan nombres o montos por corregir (en ámbar).</p>}
            <button
              onClick={confirmar}
              disabled={!deudas.some((d) => d.incluir) || filasInvalidas}
              className="min-h-14 w-full bg-[#e9efec] px-6 font-[family-name:var(--font-display)] text-xl uppercase tracking-wide text-[#0b0d0c] disabled:opacity-40 sm:w-auto"
            >
              Confirmar y guardar
            </button>
          </div>
        )}

        {fase === "cobrar" && (
          <div className="space-y-3">
            <ul className="space-y-2">
              {deudas.map((d) => (
                <li key={d.id} className="relative overflow-hidden border border-[#26302d] bg-[#131716] p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className={d.estado === "pagado" ? "opacity-60" : ""}>
                      <p className="font-[family-name:var(--font-hand)] text-3xl leading-none">{d.nombre}</p>
                      <p className="font-mono text-sm text-[#9aa8a2]">{mxn(d.centavos)}</p>
                    </div>
                    {d.estado === "pendiente" && (
                      <button onClick={() => cobrar(d.id)} className="min-h-12 border-2 border-[#7df9ff] px-4 font-semibold text-[#7df9ff] hover:bg-[#7df9ff] hover:text-[#0b0d0c]">
                        Cobrar con CoDi
                      </button>
                    )}
                    {d.estado === "enviado" && (
                      <span role="status" className="text-sm text-amber-200">
                        Esperando que {d.nombre.split(" ").slice(-1)[0]} autorice en su banco…
                      </span>
                    )}
                    {d.estado === "pagado" && <span className="foil-text font-[family-name:var(--font-display)] text-3xl uppercase">Pagado</span>}
                  </div>
                  {d.estado === "pagado" && <div aria-hidden className="foil-bg strike-line absolute left-3 right-3 top-1/2 h-[4px]" />}
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-2 gap-3 font-mono text-sm">
              <div className="border border-[#26302d] p-3">
                <dt className="text-[#8a9993]">Por cobrar</dt>
                <dd className="text-xl">{mxn(pendiente)}</dd>
              </div>
              <div className="border border-[#26302d] p-3">
                <dt className="text-[#8a9993]">Cobrado</dt>
                <dd className="foil-text text-xl">{mxn(cobrado)}</dd>
              </div>
            </dl>
            {deudas.some((d) => d.estado === "pagado") && (
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#8a9993]">Historial de pagos · simulado</p>
                <ul className="mt-2 divide-y divide-[#26302d] border-y border-[#26302d] text-sm">
                  {deudas
                    .filter((d) => d.estado === "pagado")
                    .map((d) => (
                      <li key={d.id} className="flex justify-between py-2">
                        <span>{d.nombre} · Push CoDi</span>
                        <span className="font-mono">{mxn(d.centavos)} · Pagado</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
            <button onClick={reiniciar} className="text-sm text-[#9aa8a2] underline underline-offset-4">
              Empezar de nuevo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
