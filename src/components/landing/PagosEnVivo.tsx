"use client";
import { useEffect, useState } from "react";

interface Pago {
  canal: "push" | "qr" | "enlace";
  monto_centavos: number;
  estado: "creado" | "enviado" | "pagado" | "vencido" | "error";
  creado_en: string;
  pagado_en: string | null;
}

const ESTADO = { creado: "Creado", enviado: "Esperando pago", pagado: "Pagado", vencido: "Vencido", error: "Error" } as const;
const CANAL = { push: "Push CoDi", qr: "QR CoDi", enlace: "Enlace" } as const;
const hora = new Intl.DateTimeFormat("es-MX", { dateStyle: "short", timeStyle: "medium", timeZone: "America/Mexico_City" });
const mxn = (c: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(c / 100);

/** Live table of the latest real demo charges (anonymous). Renders nothing until the feed is available. */
export function PagosEnVivo() {
  const [d, setD] = useState<{ pagados: number; pagos: Pago[] } | null>(null);

  useEffect(() => {
    let stop = false;
    const load = () => {
      if (document.hidden) return;
      fetch("/api/demo/pagos", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (!stop && j?.ok) setD({ pagados: j.pagados, pagos: j.pagos });
        })
        .catch(() => undefined);
    };
    load();
    const t = window.setInterval(load, 4000);
    return () => {
      stop = true;
      window.clearInterval(t);
    };
  }, []);

  if (!d) return null;
  return (
    <div className="space-y-3">
      <p className="font-mono text-xs uppercase tracking-widest text-[#8a9993]">
        Pagos reales de la demo · {d.pagados} confirmados por Pey · se actualiza solo
      </p>
      {d.pagos.length === 0 ? (
        <p className="text-[#9aa8a2]">Todavía nadie ha pagado. Serás el primero.</p>
      ) : (
        <table className="w-full max-w-xl text-left text-sm">
          <thead className="font-mono text-xs uppercase tracking-widest text-[#8a9993]">
            <tr>
              <th className="py-2 pr-3 font-normal">Hora (CDMX)</th>
              <th className="py-2 pr-3 font-normal">Canal</th>
              <th className="py-2 pr-3 font-normal">Monto</th>
              <th className="py-2 font-normal">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#26302d]">
            {d.pagos.map((p, i) => (
              <tr key={`${p.creado_en}-${i}`}>
                <td className="py-2 pr-3 font-mono">{hora.format(new Date(p.pagado_en ?? p.creado_en))}</td>
                <td className="py-2 pr-3">{CANAL[p.canal]}</td>
                <td className="py-2 pr-3 font-mono">{mxn(p.monto_centavos)}</td>
                <td className={`py-2 ${p.estado === "pagado" ? "foil-text font-semibold" : "text-[#c3cfc9]"}`}>{ESTADO[p.estado]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
