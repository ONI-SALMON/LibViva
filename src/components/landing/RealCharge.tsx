"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

interface Salud {
  demoListo: boolean;
  maxChargeCents: number;
}

/** Offers the real $0.01 charge only when the server reports it is fully configured. */
export function RealCharge() {
  const [s, setS] = useState<Salud | null | "error">(null);
  useEffect(() => {
    fetch("/api/salud")
      .then((r) => r.json())
      .then(setS)
      .catch(() => setS("error"));
  }, []);

  if (s === null) return <p className="text-[#9aa8a2]">Revisando si el cobro real está activo…</p>;
  if (s !== "error" && s.demoListo) {
    return (
      <Link
        href="/demo"
        className="foil-bg inline-flex min-h-14 items-center px-8 font-[family-name:var(--font-display)] text-2xl uppercase tracking-wide text-[#0b0d0c]"
      >
        Págale tú mismo $0.01
      </Link>
    );
  }
  return (
    <p role="status" className="max-w-md border border-[#26302d] p-4 text-[#c3cfc9]">
      El cobro real todavía no está activo en este despliegue. Se enciende cuando las llaves de Pey, Supabase y la tienda demo están configuradas. Mientras tanto, el simulador de arriba muestra el mismo recorrido.
    </p>
  );
}
