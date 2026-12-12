"use client";
import Link from "next/link";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const { error } = await supabaseBrowser().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${location.origin}/auth/callback` },
      });
      setState(error ? "error" : "sent");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="relative isolate min-h-dvh overflow-x-clip px-5 py-6">
      <div aria-hidden className="foil-bg absolute -left-[10%] top-[72%] -z-10 h-3 w-[130%] -rotate-[14deg] opacity-60" />
      <span
        aria-hidden
        className="absolute bottom-4 left-1 -z-10 rotate-180 select-none font-[family-name:var(--font-display)] text-[clamp(5rem,26vw,14rem)] uppercase leading-none text-transparent [-webkit-text-stroke:1px_#26302d] [writing-mode:vertical-rl]"
      >
        Fiado
      </span>

      <Link href="/inicio" className="font-[family-name:var(--font-display)] text-xl uppercase tracking-wide">
        ← LibViva
      </Link>

      <main className="mx-auto mt-14 max-w-md pl-8 sm:pl-0">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#8a9993]">Entrar como tendero</p>
        <h1 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2.75rem,12vw,5rem)] uppercase leading-[1.02]">Abre tu libreta.</h1>

        {state === "sent" ? (
          <div role="status" className="mt-8 border border-[#7df9ff]/50 p-5">
            <p className="text-lg">
              Te enviamos un enlace a <b>{email}</b>.
            </p>
            <p className="mt-2 text-[#9aa8a2]">Ábrelo desde este mismo celular para entrar.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <label className="block">
              <span className="font-mono text-xs uppercase tracking-widest text-[#8a9993]">Tu correo</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tienda@correo.com"
                className="mt-2 block min-h-14 w-full border border-[#3b4a45] bg-[#131716] px-4 text-lg text-[#e9efec] placeholder:text-[#5f6f69] focus:border-[#7df9ff] focus:outline-none"
              />
            </label>
            <button
              disabled={state === "sending"}
              className="min-h-14 w-full bg-[#e9efec] px-6 font-[family-name:var(--font-display)] text-xl uppercase tracking-wide text-[#0b0d0c] hover:bg-white disabled:opacity-50"
            >
              {state === "sending" ? "Enviando…" : "Enviarme el enlace"}
            </button>
            {state === "error" && (
              <p role="alert" className="border border-amber-300/60 p-3 text-amber-200">
                No se pudo enviar. Revisa el correo e intenta de nuevo.
              </p>
            )}
            <p className="text-sm text-[#9aa8a2]">Sin contraseña: te llega un enlace de un solo uso.</p>
          </form>
        )}

        <p className="mt-10 text-sm text-[#9aa8a2]">
          ¿Solo quieres ver cómo funciona? <Link href="/#prueba" className="underline underline-offset-4 hover:text-white">Prueba el simulador</Link>.
        </p>
      </main>
    </div>
  );
}
