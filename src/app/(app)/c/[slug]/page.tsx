import { notFound } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { formatMXN } from "@/server/money";
import { display, label, paper } from "@/components/ui";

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
      <p className={label}>Constancia de buen pagador</p>
      <h1 className="font-[family-name:var(--font-hand)] text-5xl leading-none">{data.nombre}</h1>
      <div className={`${paper} p-5`}>
        <p className={`foil-text ${display} text-8xl leading-none`}>{data.pagos_verificados}</p>
        <p className="text-[#44566a]">pagos verificados con CoDi</p>
        <p className="mt-3 text-lg">{formatMXN(Number(data.total_pagado_centavos))} pagados</p>
        {desde && <p className="text-sm text-[#44566a]">desde {desde}</p>}
      </div>
      <p className="text-xs text-[#8a9993]">
        Registro informativo, compartido con consentimiento de la persona. No es una calificación crediticia.
      </p>
    </main>
  );
}
