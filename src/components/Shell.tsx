import Link from "next/link";

/** Dark, narrow shell for the tendero app screens (mobile-first), same look as the landing. */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh overflow-x-clip">
      <div aria-hidden className="foil-bg absolute -left-[10%] top-[78%] -z-10 h-2 w-[130%] -rotate-[14deg] opacity-40" />
      <header className="sticky top-0 z-20 border-b border-[#26302d] bg-[#0b0d0c]/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <Link href="/" className="font-[family-name:var(--font-display)] text-xl uppercase tracking-wide">
            LibViva
          </Link>
          <nav aria-label="Principal" className="flex gap-4 text-sm">
            <Link href="/" className="underline-offset-4 hover:underline">Mi libreta</Link>
            <Link href="/pagos" className="underline-offset-4 hover:underline">Pagos</Link>
            <Link href="/inicio" className="text-[#8a9993] underline-offset-4 hover:underline hover:text-white">Inicio</Link>
          </nav>
        </div>
      </header>
      <div className="mx-auto w-full max-w-md px-4 pb-16 pt-6">{children}</div>
    </div>
  );
}
