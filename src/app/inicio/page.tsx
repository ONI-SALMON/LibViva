import type { Metadata } from "next";
import { Landing } from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "LibViva — foto a tu libreta, un cobro CoDi por cada nombre",
};

/** Always shows the public landing page, even for authenticated users. */
export default function InicioPage() {
  return <Landing />;
}
