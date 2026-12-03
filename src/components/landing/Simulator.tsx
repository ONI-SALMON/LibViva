"use client";
import { useEffect, useRef, useState } from "react";
import { chime } from "@/lib/chime";

type Fase = "foto" | "leyendo" | "revisar" | "cobrar";
type EstadoDeuda = "pendiente" | "enviado" | "pagado";

interface Deuda {
  id: string;
  nombre: string;
  concepto: string;
  centavos: number;
  estado: EstadoDeuda;
  incluir: boolean;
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
    setFase("foto");
  }

  const cobrado = deudas.filter((d) => d.estado === "pagado").reduce((a, d) => a + d.centavos, 0);
  const pendiente = deudas.filter((d) => d.estado !== "pagado").reduce((a, d) => a + d.centavos, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="relative -rotate-1 rounded-sm bg-[#dde3e6] p-5 text-[#1b2a3a] shadow-[8px_10px_0_#000]">
        <p className="font-mono text-xs uppercase tracking-widest text-[#1b2a3a]/60">Libreta de ejemplo · tienda en la Narvarte</p>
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
        {fase === "leyendo" && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden">
            <div className="foil-bg absolute inset-x-0 h-2 animate-[scan_1.8s_ease-in-out_forwards] opacity-90" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <p role="note" className="w-fit border border-amber-300/60 px-3 py-1 font-mono text-xs uppercase tracking-widest text-amber-200">
          Simulación · no se envía ningún cobro
        </p>

        {fase === "foto" && (
          <div className="space-y-3">
            <p className="text-lg text-[#c3cfc9]">Esto es lo que ve la cámara. Así empieza.</p>
            <button onClick={tomarFoto} className="min-h-14 w-full bg-[#e9efec] px-6 font-[family-name:var(--font-display)] text-xl uppercase tracking-wide text-[#0b0d0c] hover:bg-white sm:w-auto">
              Tomar foto de la libreta
            </button>
          </div>
        )}

        {fase === "leyendo" && (
          <p role="status" className="text-lg text-[#c3cfc9]">
            Claude está leyendo la letra de la libreta…
          </p>
        )}

        {fase === "revisar" && (
          <div className="space-y-3">
            <p className="text-lg text-[#c3cfc9]">Esto fue lo que leyó. Nada se guarda hasta que tú lo confirmes.</p>
            <ul className="divide-y divide-[#26302d] border-y border-[#26302d]">
              {deudas.map((d) => (
                <li key={d.id}>
                  <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-2">
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={d.incluir}
                        onChange={(e) => setDeudas((ds) => ds.map((x) => (x.id === d.id ? { ...x, incluir: e.target.checked } : x)))}
                        className="size-5 accent-[#7df9ff]"
                      />
                      <span>
                        {d.nombre}
                        <span className="block text-sm text-[#8a9993]">{d.concepto}</span>
                      </span>
                    </span>
                    <span className="font-mono">{mxn(d.centavos)}</span>
                  </label>
                </li>
              ))}
            </ul>
            <button
              onClick={confirmar}
              disabled={!deudas.some((d) => d.incluir)}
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
            <button onClick={reiniciar} className="text-sm text-[#9aa8a2] underline underline-offset-4">
              Empezar de nuevo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
