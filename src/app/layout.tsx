import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PenyediaAkun } from "@/features/akun";
import { PenyediaArNest } from "@/features/keadaan";
import { NavigasiBawah } from "@/shared/komponen/NavigasiBawah";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArNest",
  description:
    "Aplikasi keuangan pribadi: dompet, tabungan terkunci, dan rekap harian.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-mode="gelap" suppressHydrationWarning>
      <body className="starfield min-h-dvh bg-kanvas text-teks antialiased">
        {/* Mode tampilan diterapkan sebelum cat pertama supaya tidak
            berkedip; pilihan tersimpan lokal dan tersinkron ke
            profiles.mode_tampilan bila sudah masuk akun. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var m=localStorage.getItem('arnest-mode-tampilan');if(m==='gelap'||m==='terang'||m==='sistem')document.documentElement.dataset.mode=m}catch(e){}",
          }}
        />
        <PenyediaArNest>
          <PenyediaAkun>
            <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6">
              {children}
            </main>
            <NavigasiBawah />
          </PenyediaAkun>
        </PenyediaArNest>
      </body>
    </html>
  );
}
