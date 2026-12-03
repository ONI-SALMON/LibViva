"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface Slide {
  tiempo: string;
  titulo: string;
  cuerpo: string;
  guion: string;
}

/** Script for the ≤3-minute video. Times add up to 180 s. Claims here must stay true of the build. */
const SLIDES: Slide[] = [
  {
    tiempo: "0:00–0:20",
    titulo: "El fiado vive en una libreta.",
    cuerpo: "Nombre, concepto, monto. Cobrarlo es ir con cada persona, una por una.",
    guion: "En la tienda de la esquina el fiado se apunta a mano. El problema no es anotarlo: es acordarse de cobrarlo y saber quién ya pagó.",
  },
  {
    tiempo: "0:20–0:45",
    titulo: "Foto a la libreta. Un cobro CoDi por nombre.",
    cuerpo: "Claude lee la letra, el tendero revisa, y cada deuda sale como cobro CoDi.",
    guion: "Libreta Viva toma una foto de la página, Claude lee nombres y montos, y tú confirmas la lista. Después cada deuda sale como un cobro CoDi.",
  },
  {
    tiempo: "0:45–1:50",
    titulo: "Demo en vivo.",
    cuerpo: "Foto → lista → cobro → “Pagado”. Con un cobro real de $0.01.",
    guion: "Aquí muestro la libreta escrita a mano, la foto, la lista que leyó, la corrección de un monto, y el cobro. Autorizo desde mi banco y la línea se tacha cuando Pey avisa.",
  },
  {
    tiempo: "1:50–2:25",
    titulo: "Pagado solo si Pey lo confirma.",
    cuerpo: "Firma del aviso válida, transacción consultada, monto exacto. Un aviso repetido no cuenta dos veces.",
    guion: "La pantalla no se cree el aviso así nada más: valida la firma, consulta la transacción y compara el monto exacto. Si Pey repite el aviso, la deuda no se duplica.",
  },
  {
    tiempo: "2:25–2:45",
    titulo: "Con permiso, un buen pagador.",
    cuerpo: "Quien paga a tiempo puede tener una constancia pública. Solo si acepta.",
    guion: "Si el cliente acepta, su historial de pagos puede mostrarse como constancia de buen pagador. Si no acepta, no existe.",
  },
  {
    tiempo: "2:45–3:00",
    titulo: "Lo que sigue: recordatorios, voz y varias cajas.",
    cuerpo: "Hoy: foto, revisión, cobro CoDi y conciliación. Lo demás es idea.",
    guion: "Hoy funciona el recorrido completo. Lo que sigue son recordatorios por WhatsApp, dictado por voz y varias cajas. Gracias.",
  },
];

export function Presenta() {
  const [i, setI] = useState(0);
  const [notas, setNotas] = useState(true);
  const [seg, setSeg] = useState<number | null>(null);

  const ir = useCallback((d: number) => setI((x) => Math.min(SLIDES.length - 1, Math.max(0, x + d))), []);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ([" ", "ArrowRight", "ArrowLeft", "PageDown", "PageUp"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") ir(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") ir(-1);
      if (e.key.toLowerCase() === "n") setNotas((v) => !v);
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
        <Link href="/" className="hover:text-white">← Libreta Viva</Link>
        <span>{i + 1} / {SLIDES.length} · {s.tiempo}{reloj ? ` · ⏱ ${reloj}` : ""}</span>
      </header>

      <main className="relative isolate flex flex-1 flex-col justify-center">
        <div aria-hidden className="foil-bg absolute -left-10 top-[70%] -z-10 h-2 w-[120%] -rotate-[12deg] opacity-35" />
        <h1 className="max-w-5xl font-[family-name:var(--font-display)] text-[clamp(2.75rem,8vw,7rem)] uppercase leading-[1.02]">{s.titulo}</h1>
        <p className="mt-6 max-w-3xl text-[clamp(1.1rem,2.2vw,1.75rem)] text-[#c3cfc9]">{s.cuerpo}</p>
        {i === 2 && (
          <p className="mt-6 flex flex-wrap gap-3">
            <Link href="/#prueba" className="border border-[#e9efec] px-4 py-2 hover:bg-[#e9efec] hover:text-[#0b0d0c]">Abrir simulador</Link>
            <Link href="/demo" className="border border-[#7df9ff] px-4 py-2 text-[#7df9ff] hover:bg-[#7df9ff] hover:text-[#0b0d0c]">Abrir cobro real</Link>
          </p>
        )}
      </main>

      {notas && (
        <aside className="mb-4 border-l-2 border-[#7df9ff] pl-4 text-[#9aa8a2]">
          <p className="font-mono text-xs uppercase tracking-widest">Guion</p>
          <p className="mt-1 max-w-3xl">{s.guion}</p>
        </aside>
      )}

      <footer className="flex items-center justify-between gap-3">
        <button onClick={() => ir(-1)} disabled={i === 0} className="min-h-12 border border-[#26302d] px-5 disabled:opacity-30">Anterior</button>
        <p className="hidden font-mono text-xs text-[#8a9993] sm:block">← → avanzar · N guion · T cronómetro</p>
        <button onClick={() => ir(1)} disabled={i === SLIDES.length - 1} className="min-h-12 bg-[#e9efec] px-5 font-semibold text-[#0b0d0c] disabled:opacity-30">Siguiente</button>
      </footer>
    </div>
  );
}
