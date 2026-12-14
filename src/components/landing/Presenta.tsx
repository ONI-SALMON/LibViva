"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface Slide {
  titulo: string;
  cuerpo: string;
  detalle?: string;
}

const SLIDES: Slide[] = [
  {
    titulo: "El fiado vive en una libreta.",
    cuerpo: "En la tienda de la esquina, cada deuda se apunta a mano: nombre, concepto y monto. El problema no es anotarlo — es acordarse de cobrarlo y saber quién ya pagó.",
  },
  {
    titulo: "Foto a la libreta. Un cobro CoDi por nombre.",
    cuerpo: "LibViva toma una foto de la página. Claude lee nombres y montos, y el tendero revisa y corrige la lista. Después, cada deuda sale como un cobro CoDi directo al celular del cliente o como QR.",
  },
  {
    titulo: "Demo: foto → lista → cobro → Pagado.",
    cuerpo: "El tendero fotografía la libreta, confirma la lista que leyó la IA, y dispara los cobros. El cliente autoriza desde su app de banco y la línea se tacha sola cuando llega la confirmación de Pey.",
    detalle: "Pruébalo tú mismo con un cobro real de $0.01.",
  },
  {
    titulo: "Pagado solo si Pey lo confirma.",
    cuerpo: "La pantalla no confía en nadie: valida la firma del aviso (Standard Webhooks), consulta la transacción contra la API de Pey y compara el monto exacto. Si Pey repite el aviso, la deuda no se duplica ni se cobra dos veces.",
  },
  {
    titulo: "Con permiso, una constancia de buen pagador.",
    cuerpo: "Si el cliente acepta, su historial de pagos se muestra como constancia pública. Si no acepta, simplemente no existe. La privacidad es el default.",
  },
  {
    titulo: "Lo que sigue.",
    cuerpo: "Hoy funciona el recorrido completo: foto o dictado por voz, revisión, cobro CoDi y conciliación automática. Las ideas para después: recordatorios por WhatsApp, enlace de pago y soporte para varias cajas.",
  },
];

export function Presenta() {
  const [i, setI] = useState(0);
  const [seg, setSeg] = useState<number | null>(null);

  const ir = useCallback((d: number) => setI((x) => Math.min(SLIDES.length - 1, Math.max(0, x + d))), []);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ([" ", "ArrowRight", "ArrowLeft", "PageDown", "PageUp"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") ir(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") ir(-1);
      if (e.key.toLowerCase() === "t") setSeg((v) => (v === null ? 0 : null));
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [ir]);

  useEffect(() => {
    if (seg === null) return;
    const t = window.setInterval(() => setSeg((s) => (s === null ? null : s + 1)), 1000);
    return () => window.clearInterval(t);
  }, [seg === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = SLIDES[i];
  const reloj = seg === null ? null : `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`;

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip px-6 py-5">
      <header className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-[#8a9993]">
        <Link href="/inicio" className="hover:text-white">← LibViva</Link>
        <span>{i + 1} / {SLIDES.length}{reloj ? ` · ⏱ ${reloj}` : ""}</span>
      </header>

      <main className="relative isolate flex flex-1 flex-col justify-center">
        <div aria-hidden className="foil-bg absolute -left-10 top-[70%] -z-10 h-2 w-[120%] -rotate-[12deg] opacity-35" />
        <h1 className="max-w-5xl font-[family-name:var(--font-display)] text-[clamp(2.75rem,8vw,7rem)] uppercase leading-[1.02]">{s.titulo}</h1>
        <p className="mt-6 max-w-3xl text-[clamp(1.1rem,2.2vw,1.75rem)] text-[#c3cfc9]">{s.cuerpo}</p>
        {s.detalle && (
          <p className="mt-4 max-w-2xl text-lg text-[#7df9ff]">{s.detalle}</p>
        )}
        {i === 2 && (
          <p className="mt-6 flex flex-wrap gap-3">
            <Link href="/#prueba" className="border border-[#e9efec] px-4 py-2 hover:bg-[#e9efec] hover:text-[#0b0d0c]">Abrir simulador</Link>
            <Link href="/demo" className="border border-[#7df9ff] px-4 py-2 text-[#7df9ff] hover:bg-[#7df9ff] hover:text-[#0b0d0c]">Abrir cobro real</Link>
          </p>
        )}
      </main>

      <footer className="flex items-center justify-between gap-3">
        <button onClick={() => ir(-1)} disabled={i === 0} className="min-h-12 border border-[#26302d] px-5 disabled:opacity-30">Anterior</button>
        <p className="hidden font-mono text-xs text-[#8a9993] sm:block">← → avanzar · T cronómetro</p>
        <button onClick={() => ir(1)} disabled={i === SLIDES.length - 1} className="min-h-12 bg-[#e9efec] px-5 font-semibold text-[#0b0d0c] disabled:opacity-30">Siguiente</button>
      </footer>
    </div>
  );
}
