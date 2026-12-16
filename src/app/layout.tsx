import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NavigasiBawah } from "@/shared/komponen/NavigasiBawah";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArNest",
  description:
    "Aplikasi keuangan pribadi: dompet, tabungan terkunci, dan rekap harian.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="starfield min-h-dvh bg-kanvas text-ivory antialiased">
        <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6">
          {children}
        </main>
        <NavigasiBawah />
      </body>
    </html>
  );
}
