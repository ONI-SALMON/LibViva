import type { Metadata } from "next";
import { Presenta } from "@/components/landing/Presenta";

export const metadata: Metadata = { title: "Libreta Viva — presentación (3 min)" };

export default function Page() {
  return <Presenta />;
}
