"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/data/supabase";
import { Kartu } from "@/shared/komponen/Kartu";
import { LogoArNest } from "@/shared/komponen/LogoArNest";

// Callback OAuth Google (PKCE): tukar code dari Supabase menjadi
// sesi persisten, lalu kembali ke Lainnya tempat status akun dan
// sinkronisasi pertama (klaim data lokal) berjalan. Gagal tukar
// tidak mengunci aplikasi — data lokal tetap utuh.
export default function AuthCallbackPage() {
  const router = useRouter();
  const [pesan, setPesan] = useState("Menyelesaikan login Google…");

  useEffect(() => {
    void (async () => {
      if (!supabase) {
        setPesan(
          "Supabase belum terkonfigurasi di aplikasi ini. Data lokalmu tetap aman.",
        );
        return;
      }
      const parameter = new URLSearchParams(window.location.search);
      const code = parameter.get("code");
      const galatOAuth = parameter.get("error_description");
      if (galatOAuth) {
        setPesan(`Login Google dibatalkan/gagal: ${galatOAuth}`);
        return;
      }
      if (!code) {
        setPesan("Kode login tidak ditemukan. Coba masuk lagi dari Lainnya.");
        return;
      }
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        setPesan(
          `Gagal menyelesaikan login: ${error.message}. Data lokalmu tetap aman, coba lagi dari Lainnya.`,
        );
        return;
      }
      router.replace("/lainnya");
    })();
  }, [router]);

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-3">
        <LogoArNest className="h-12 w-12 shrink-0" />
        <h1 className="text-2xl font-semibold">ArNest</h1>
      </header>
      <Kartu>
        <p className="text-sm text-teks/80">{pesan}</p>
      </Kartu>
    </div>
  );
}
