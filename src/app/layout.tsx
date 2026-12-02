import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Libreta Viva",
  description: "La libreta de fiado de siempre, ahora cobra sola con CoDi.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3730a3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX">
      <body className="min-h-dvh bg-[#fbf7ee] text-stone-900 antialiased">
        <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-16 pt-6">{children}</div>
      </body>
    </html>
  );
}
