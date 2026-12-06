"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Refreshes server data every few seconds while something is waiting for a payment. */
export function AutoRefresh({ active, everyMs = 5000 }: { active: boolean; everyMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const t = window.setInterval(() => {
      if (!document.hidden) router.refresh();
    }, everyMs);
    return () => window.clearInterval(t);
  }, [active, everyMs, router]);
  return null;
}
