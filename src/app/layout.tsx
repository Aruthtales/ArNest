import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PenyediaAkun } from "@/features/akun";
import { PenyediaArNest } from "@/features/keadaan";
import { PwaArNest } from "@/features/pwa";
import { NativeArNest } from "@/features/native";
import { NavigasiBawah } from "@/shared/komponen/NavigasiBawah";
import { ToastArNest } from "@/shared/komponen/formulir";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArNest",
  description:
    "Aplikasi keuangan pribadi: dompet, tabungan terkunci, dan rekap harian.",
  applicationName: "ArNest",
  appleWebApp: {
    capable: true,
    title: "ArNest",
    statusBarStyle: "black-translucent",
  },
};

export const viewport = {
  themeColor: "#14122a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-mode="gelap" suppressHydrationWarning>
      <body className="starfield min-h-dvh text-teks antialiased">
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
            <main className="mx-auto w-full max-w-6xl px-4 pb-36 pt-6 sm:px-6 lg:px-8">
              {children}
            </main>
            <NavigasiBawah />
            <ToastArNest />
            <PwaArNest />
            <NativeArNest />
          </PenyediaAkun>
        </PenyediaArNest>
      </body>
    </html>
  );
}
