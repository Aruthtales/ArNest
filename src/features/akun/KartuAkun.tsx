"use client";

import { useEffect, useRef, useState } from "react";
import { Ikon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import {
  DialogKonfirmasi,
  PesanGalat,
  TombolHalus,
} from "@/shared/komponen/formulir";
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
  const [isAplikasiNative, setIsAplikasiNative] = useState(false);
  const [galatNative, setGalatNative] = useState<string | null>(null);
  const wadahGis = useRef<HTMLDivElement>(null);
  const [statusGis, setStatusGis] = useState<StatusGis>("menyiapkan");
  const keadaan = tentukanKeadaanTombolLogin(clientIdGoogle, statusGis);

  useEffect(() => {
    // GIS tidak jalan di WebView Android: aplikasi native memakai
    // login Google native (Credential Manager) -> ID token yang sama.
    void import("@/features/native").then((modul) =>
      setIsAplikasiNative(modul.isNative()),
    );
  }, []);

  useEffect(() => {
    if (isAplikasiNative || !clientIdGoogle || !wadahGis.current) return;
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
  }, [masukDenganTokenGoogle, isAplikasiNative]);

  if (isAplikasiNative) {
    return (
      <div className="mx-auto w-full max-w-[400px] space-y-2">
        <button
          type="button"
          onClick={() => {
            setGalatNative(null);
            void import("@/features/native")
              .then((modul) => modul.masukGoogleNative(masukDenganTokenGoogle))
              .catch((galat: unknown) =>
                setGalatNative(
                  galat instanceof Error
                    ? galat.message
                    : "Login Google gagal.",
                ),
              );
          }}
          className="flex h-10 w-full items-center justify-center gap-3 rounded-full border border-garis bg-kanvas/50 px-4 font-semibold text-teks shadow-[0_12px_28px_-16px_var(--arnest-bayangan)]"
        >
          <LogoGoogle />
          Lanjutkan dengan Google
        </button>
        {galatNative ? <PesanGalat pesan={galatNative} /> : null}
      </div>
    );
  }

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
        className={`flex h-10 w-full items-center justify-center gap-3 rounded-full border border-garis bg-kanvas/50 px-4 font-semibold text-teks shadow-[0_12px_28px_-16px_var(--arnest-bayangan)] ${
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
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  return (
    <Kartu judul="Akun & sinkronisasi" keterangan="Cadangan cloud, aplikasi tetap offline-first" ikon="akun">
      {pengguna ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emas/15 text-lg font-bold text-emas"
            >
              {(pengguna.nama || pengguna.email || "?").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {pengguna.nama || pengguna.email}
              </p>
              {pengguna.nama && pengguna.email ? (
                <p className="truncate text-sm text-redup">{pengguna.email}</p>
              ) : null}
            </div>
          </div>
          <p className="flex items-center gap-2 text-sm text-redup">
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${status === "tersinkron" ? "bg-masuk" : "bg-emas"}`}
            />
            {labelStatusSinkron(status, jumlahAntrean)}
            {terakhirSinkron
              ? ` · terakhir ${new Intl.DateTimeFormat("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Jakarta",
                }).format(new Date(terakhirSinkron))} WIB`
              : ""}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <TombolHalus onClick={() => sinkronSekarang(true)}>
              <Ikon nama="transfer" className="h-4 w-4" />
              Sinkronkan sekarang
            </TombolHalus>
            <TombolHalus onClick={() => setKonfirmasiKeluar(true)}>Keluar</TombolHalus>
          </div>
          <p className="text-xs leading-relaxed text-redup">
            Keluar tidak menghapus data di perangkat ini; aplikasi tetap
            bisa dipakai offline.
          </p>
        </div>
      ) : status === "tanpa-env" ? (
        <p className="text-sm leading-relaxed text-redup">
          {labelStatusSinkron(status, jumlahAntrean)}. Login Google akan
          aktif setelah proyek Supabase ArNest dibuat dan env-nya diisi
          (langkahnya di README). Sampai saat itu aplikasi tetap bisa
          dipakai penuh offline; ekspor CSV adalah cadangannya.
        </p>
      ) : (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-redup">
            Masuk dengan Google supaya data tersinkron dan tercadang di
            Supabase. Tanpa masuk pun aplikasi bisa dipakai penuh
            offline — data yang sudah ada ikut terunggah saat pertama
            masuk, tidak hilang.
          </p>
          <TombolMasukGoogle />
          <p className="flex items-center gap-2 text-xs text-redup">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emas" />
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
      {konfirmasiKeluar ? (
        <DialogKonfirmasi
          judul="Keluar dari akun?"
          keterangan="Data di perangkat ini tidak dihapus dan aplikasi tetap bisa dipakai offline. Masuk lagi kapan pun untuk menyinkronkan."
          labelYa="Ya, keluar"
          onBatal={() => setKonfirmasiKeluar(false)}
          onYa={() => {
            setKonfirmasiKeluar(false);
            void keluar();
          }}
        />
      ) : null}
    </Kartu>
  );
}

// Indikator ringkas untuk Beranda: satu baris jujur soal status.
export function StatusSinkronRingkas() {
  const { status, jumlahAntrean } = useAkun();
  const baik = status === "tersinkron";
  return (
    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-garis bg-kanvas/35 px-2.5 py-1 text-[11px] text-redup">
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${baik ? "bg-masuk" : "bg-emas"}`}
      />
      {labelStatusSinkron(status, jumlahAntrean)}
    </p>
  );
}
