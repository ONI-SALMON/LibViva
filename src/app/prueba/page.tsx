import type { Metadata } from "next";
import { PruebaChecklist } from "@/components/landing/PruebaChecklist";

export const metadata: Metadata = { title: "Libreta Viva — lista de prueba", robots: { index: false } };

export default function Page() {
  return <PruebaChecklist />;
}
