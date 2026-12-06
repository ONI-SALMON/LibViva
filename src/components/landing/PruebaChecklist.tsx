"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Checks = Record<"pey" | "webhook" | "vision" | "supabase" | "demo", boolean>;

const FILAS: { k: keyof Checks; t: string; como: string }[] = [
  { k: "supabase", t: "Supabase", como: "Aplica supabase/migrations/0001_init.sql y pon SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY." },
  { k: "vision", t: "Lectura de fotos (Claude o Gemini)", como: "Elige VISION_PROVIDER (anthropic o gemini) y pon la llave de ese proveedor: ANTHROPIC_API_KEY o GEMINI_API_KEY. Prueba con una libreta escrita a mano en /libreta/nueva." },
  { k: "pey", t: "Pey API", como: "Pon PEY_API_KEY. No hay sandbox: cada cobro es real y está topado por MAX_CHARGE_CENTS." },
  { k: "webhook", t: "Webhook de Pey", como: "Registra https://TU-DOMINIO/api/webhooks/pey en Pey y pon PEY_WEBHOOK_SECRET. Verifica nombres de cabeceras con pnpm webhook:test." },
  { k: "demo", t: "Tienda demo", como: "Crea la tienda de la demo y pon su id en DEMO_TIENDA_ID." },
];

const PASOS = [
  "pnpm check (lint, tipos y pruebas) en verde",
  "pnpm pey:smoke con un cobro de $0.01 a tu propio celular",
  "Pagar el cobro y ver que el webhook lo concilia (estado «pagado»)",
  "Subir una libreta escrita a mano, corregir la lista y confirmar",
  "Cobrar una deuda de la libreta por push y otra por QR",
  "Reenviar el mismo webhook y comprobar que no se duplica",
  "Abrir /demo desde otro celular y pagar $0.01",
  "Medir la precisión de lectura con 10 libretas distintas (meta ≥ 85 %)",
];

export function PruebaChecklist() {
  const [c, setC] = useState<Checks | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    fetch("/api/salud").then((r) => r.json()).then((j) => setC(j.checks)).catch(() => setErr(true));
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/" className="font-mono text-xs uppercase tracking-widest text-[#8a9993] hover:text-white">← Libreta Viva</Link>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl uppercase">Lista de prueba</h1>
      <p className="mt-2 text-[#c3cfc9]">Verde significa que la variable existe en este despliegue. No prueba que la llave sea válida: eso lo hacen los pasos de abajo.</p>

      <ul className="mt-8 divide-y divide-[#26302d] border-y border-[#26302d]">
        {FILAS.map((f) => (
          <li key={f.k} className="py-4">
            <p className="flex items-center gap-3 font-semibold">
              <span aria-hidden className={`inline-block size-3 rounded-full ${c?.[f.k] ? "bg-emerald-400" : "bg-[#3b4a45]"}`} />
              {f.t}
              <span className="font-mono text-xs font-normal text-[#8a9993]">{c === null ? (err ? "sin respuesta" : "…") : c[f.k] ? "configurado" : "falta"}</span>
            </p>
            <p className="mt-1 text-sm text-[#9aa8a2]">{f.como}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 font-[family-name:var(--font-display)] text-3xl uppercase">Recorrido de prueba</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-6 text-[#c3cfc9]">
        {PASOS.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ol>
    </main>
  );
}
