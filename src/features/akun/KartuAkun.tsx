"use client";

import { useEffect, useRef, useState } from "react";
import { Kartu } from "@/shared/komponen/Kartu";
import { PesanGalat, TombolHalus } from "@/shared/komponen/formulir";
import {
  BATAS_TUNGGU_GIS_MS,
  clientIdGoogle,
  pasangTombolGis,
  tentukanKeadaanTombolLogin,
  type StatusGis,
} from "./login-google";
import { useAkun, type StatusSinkron } from "./PenyediaAkun";

// Kartu akun + status sinkronisasi yang jujur: tidak pernah
// mengklaim tersinkron sebelum putaran sinkron benar-benar selesai,
// antrean offline ditampilkan apa adanya.

function LogoGoogle() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5l-3.9 3C3.3 21.3 7.3 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.2 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.5 8.2 0 10 0 12s.5 3.8 1.3 5.4l3.9-3z"
      />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.6l3.9 3c.9-2.8 3.6-4.9 6.8-4.9z"
      />
    </svg>
  );
}

export function labelStatusSinkron(
  status: StatusSinkron,
  jumlahAntrean: number,
): string {
  switch (status) {
    case "tanpa-env":
      return "Belum terhubung ke Supabase — data hanya di perangkat ini";
    case "belum-login":
      return "Belum masuk — data hanya di perangkat ini";
    case "offline":
      return jumlahAntrean > 0
        ? `Offline — ${jumlahAntrean} perubahan menunggu terkirim`
        : "Offline — perubahan akan terkirim saat online";
    case "menyinkron":
      return "Menyinkronkan…";
    case "tersinkron":
      return "Tersinkron";
    case "gagal":
      return jumlahAntrean > 0
        ? `Sinkronisasi gagal — ${jumlahAntrean} perubahan masih di antrean`
        : "Sinkronisasi gagal";
  }
}

// Tombol kustom matte glass tetap yang terlihat; bila GIS siap,
// tombol resmi GIS dirender transparan tepat menutupinya sehingga
// klik membuka picker akun langsung dari domain ArNest.
//
// Bug yang diperbaiki: tombol kustom dulu full-width (±700px di
// desktop) sedangkan iframe GIS maks ±400px terpusat, jadi klik di
// tepi tombol mengenai tombol kustom dan memicu fallback redirect
// Supabase. Sekarang wadah dibatasi max-w-[400px] (lebar maks
// iframe GIS) dan tingginya disamakan (h-10 = tombol GIS large),
// tombol kustom pointer-events-none saat GIS siap, dan selama GIS
// disiapkan klik ditahan (keadaan memuat jujur) — redirect hanya
// bila client ID kosong atau GIS gagal/timeout.
function TombolMasukGoogle() {
  const { masukGoogle, masukDenganTokenGoogle } = useAkun();
  const wadahGis = useRef<HTMLDivElement>(null);
  const [statusGis, setStatusGis] = useState<StatusGis>("menyiapkan");
  const keadaan = tentukanKeadaanTombolLogin(clientIdGoogle, statusGis);

  useEffect(() => {
    if (!clientIdGoogle || !wadahGis.current) return;
    let masihAktif = true;
    // Timeout hanya membuka fallback; bila GIS tiba belakangan,
    // keadaan naik lagi ke "siap" dan overlay mengambil alih.
    const pewaktu = window.setTimeout(() => {
      if (masihAktif) setStatusGis((s) => (s === "siap" ? s : "gagal"));
    }, BATAS_TUNGGU_GIS_MS);
    pasangTombolGis(wadahGis.current, clientIdGoogle, (token, nonce) => {
      void masukDenganTokenGoogle(token, nonce);
    })
      .then(() => {
        if (masihAktif) setStatusGis("siap");
      })
      .catch(() => {
        if (masihAktif) setStatusGis("gagal");
      });
    return () => {
      masihAktif = false;
      window.clearTimeout(pewaktu);
    };
  }, [masukDenganTokenGoogle]);

  return (
    <div className="relative mx-auto h-10 w-full max-w-[400px]">
      <button
        type="button"
        disabled={keadaan === "menyiapkan-gis"}
        aria-hidden={keadaan === "gis"}
        tabIndex={keadaan === "gis" ? -1 : undefined}
        onClick={
          keadaan === "redirect" ? () => void masukGoogle() : undefined
        }
        className={`flex h-10 w-full items-center justify-center gap-3 rounded-full border border-garis bg-kanvas/40 px-4 font-semibold text-teks ${
          keadaan === "gis"
            ? "pointer-events-none"
            : keadaan === "menyiapkan-gis"
              ? "cursor-wait opacity-70"
              : ""
        }`}
      >
        <LogoGoogle />
        {keadaan === "menyiapkan-gis"
          ? "Menyiapkan login Google…"
          : "Lanjutkan dengan Google"}
      </button>
      <div
        ref={wadahGis}
        aria-hidden={keadaan !== "gis"}
        className={
          keadaan === "gis"
            ? "absolute inset-0 flex items-center justify-center opacity-[0.01] [&>div]:w-full [&_iframe]:block"
            : "pointer-events-none absolute inset-0 opacity-0"
        }
      />
    </div>
  );
}

export function KartuAkun() {
  const {
    pengguna,
    status,
    jumlahAntrean,
    terakhirSinkron,
    pesanGalat,
    keluar,
    sinkronSekarang,
  } = useAkun();

  return (
    <Kartu judul="Akun & sinkronisasi">
      {pengguna ? (
        <div className="space-y-2">
          <p className="text-sm">
            Masuk sebagai{" "}
            <span className="font-semibold">
              {pengguna.nama || pengguna.email}
            </span>
            {pengguna.nama && pengguna.email ? (
              <span className="text-teks/70"> ({pengguna.email})</span>
            ) : null}
          </p>
          <p className="text-sm text-teks/70">
            {labelStatusSinkron(status, jumlahAntrean)}
            {terakhirSinkron
              ? ` · terakhir ${new Intl.DateTimeFormat("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Jakarta",
                }).format(new Date(terakhirSinkron))} WIB`
              : ""}
          </p>
          <div className="flex gap-2 pt-1">
            <TombolHalus onClick={sinkronSekarang}>Sinkronkan sekarang</TombolHalus>
            <TombolHalus onClick={() => void keluar()}>Keluar</TombolHalus>
          </div>
          <p className="text-xs text-teks/60">
            Keluar tidak menghapus data di perangkat ini; aplikasi tetap
            bisa dipakai offline.
          </p>
        </div>
      ) : status === "tanpa-env" ? (
        <p className="text-sm text-teks/70">
          {labelStatusSinkron(status, jumlahAntrean)}. Login Google akan
          aktif setelah proyek Supabase ArNest dibuat dan env-nya diisi
          (langkahnya di README). Sampai saat itu aplikasi tetap bisa
          dipakai penuh offline; ekspor CSV adalah cadangannya.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-teks/70">
            Masuk dengan Google supaya data tersinkron dan tercadang di
            Supabase. Tanpa masuk pun aplikasi bisa dipakai penuh
            offline — data yang sudah ada ikut terunggah saat pertama
            masuk, tidak hilang.
          </p>
          <TombolMasukGoogle />
          <p className="text-xs text-teks/60">
            {labelStatusSinkron(status, jumlahAntrean)}
            {jumlahAntrean > 0
              ? ` · ${jumlahAntrean} perubahan menunggu`
              : ""}
          </p>
        </div>
      )}
      <div className="pt-2">
        <PesanGalat pesan={pesanGalat} />
      </div>
    </Kartu>
  );
}

// Indikator ringkas untuk Beranda: satu baris jujur soal status.
export function StatusSinkronRingkas() {
  const { status, jumlahAntrean } = useAkun();
  return (
    <p className="text-xs text-teks/60">
      {labelStatusSinkron(status, jumlahAntrean)}
    </p>
  );
}
