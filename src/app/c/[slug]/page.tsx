import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { formatMXN } from "@/server/money";

/** Public, informational. Only exists for clients who explicitly consented (see constancias_publicas view). */
export default async function Constancia({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data } = await db
    .from("constancias_publicas")
    .select("nombre, pagos_verificados, total_pagado_centavos, primer_pago")
    .eq("public_slug", slug)
    .maybeSingle();
  if (!data) notFound();

  const desde = data.primer_pago
    ? new Date(data.primer_pago).toLocaleDateString("es-MX", { year: "numeric", month: "long" })
    : null;

  return (
    <main className="space-y-4 pt-8 text-center">
      <p className="text-sm uppercase tracking-wide text-indigo-700">Constancia de buen pagador</p>
      <h1 className="text-3xl font-bold">{data.nombre}</h1>
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <p className="text-5xl font-bold">{data.pagos_verificados}</p>
        <p className="text-stone-600">pagos verificados con CoDi</p>
        <p className="mt-3 text-lg">{formatMXN(Number(data.total_pagado_centavos))} pagados</p>
        {desde && <p className="text-sm text-stone-500">desde {desde}</p>}
      </div>
      <p className="text-xs text-stone-500">
        Registro informativo, compartido con consentimiento de la persona. No es una calificación crediticia.
      </p>
    </main>
  );
}
