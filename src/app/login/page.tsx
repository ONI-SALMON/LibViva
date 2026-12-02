"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setState(error ? "error" : "sent");
  }

  return (
    <main className="space-y-6 pt-10">
      <h1 className="text-3xl font-bold">Entra a tu libreta</h1>
      {state === "sent" ? (
        <p role="status" className="rounded-xl bg-emerald-100 p-4">
          Te enviamos un enlace a <b>{email}</b>. Ábrelo desde este mismo celular.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            Tu correo
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block min-h-12 w-full rounded-xl border border-stone-300 px-3 text-lg"
              placeholder="tienda@correo.com"
            />
          </label>
          <button
            disabled={state === "sending"}
            className="min-h-12 w-full rounded-xl bg-indigo-700 font-semibold text-white disabled:opacity-50"
          >
            {state === "sending" ? "Enviando…" : "Enviarme el enlace"}
          </button>
          {state === "error" && <p className="text-red-700">No se pudo enviar. Revisa el correo e intenta de nuevo.</p>}
        </form>
      )}
    </main>
  );
}
