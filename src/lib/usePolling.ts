"use client";
import { useEffect, useState } from "react";
import { chime } from "./chime";

export type EstadoCobro = "creado" | "enviado" | "pagado" | "vencido" | "error" | null;

/** Polls `url` every 2s until the cobro is paid (or `maxMs` passes). Plays the chime once on payment. */
export function useCobroEstado(url: string | null, maxMs = 10 * 60_000) {
  const [estado, setEstado] = useState<EstadoCobro>(null);
  useEffect(() => {
    if (!url) return;
    let stop = false;
    const started = Date.now();
    const tick = async () => {
      if (stop) return;
      try {
        const r = await fetch(url, { cache: "no-store" });
        const j = await r.json();
        if (j.ok) {
          setEstado(j.estado);
          if (j.estado === "pagado") {
            chime();
            return;
          }
          if (j.estado === "vencido" || j.estado === "error") return;
        }
      } catch {
        /* transient network error: keep polling */
      }
      if (Date.now() - started < maxMs) setTimeout(tick, 2000);
    };
    tick();
    return () => {
      stop = true;
    };
  }, [url, maxMs]);
  return estado;
}
