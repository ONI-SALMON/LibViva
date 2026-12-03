/** Light, narrow shell for the tendero app screens (mobile-first). */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#fbf7ee] text-stone-900">
      <div className="mx-auto w-full max-w-md px-4 pb-16 pt-6">{children}</div>
    </div>
  );
}
