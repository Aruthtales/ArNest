"use client";

import { useEffect, useState } from "react";
import { registerPlugin } from "@capacitor/core";
import { isNative } from "@/features/native";
import { URL_MANIFEST_PEMBARUAN, VERSI_APLIKASI } from "@/shared/versi";
import { Ikon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import { PesanGalat } from "@/shared/komponen/formulir";
import {
  nilaiStatusPembaruan,
  parseManifestPembaruan,
  type StatusPembaruan,
} from "./manifest";

interface PluginPembaruan {
  versiTerpasang(): Promise<{ versionCode: number; versionName: string }>;
  unduhDanPasang(opsi: { urlApk: string; sha256: string }): Promise<void>;
  addListener(
    peristiwa: "progresUnduh",
    pendengar: (data: { persen: number }) => void,
  ): Promise<{ remove: () => Promise<void> }>;
}

const PembaruanNative = registerPlugin<PluginPembaruan>("PembaruanArNest");

// Pembaruan langsung dari aplikasi: cek manifest di domain ArNest
// sendiri, unduh APK di dalam aplikasi dengan progres, verifikasi
// sidik jari, lalu installer Android. Tidak mengarah ke GitHub.
export function KartuPembaruan() {
  const [versi, setVersi] = useState<{ code: number; name: string }>({
    code: VERSI_APLIKASI.versionCode,
    name: VERSI_APLIKASI.versionName,
  });
  const [status, setStatus] = useState<StatusPembaruan | null>(null);
  const [memeriksa, setMemeriksa] = useState(false);
  const [persen, setPersen] = useState<number | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const native = isNative();

  useEffect(() => {
    if (!native) return;
    PembaruanNative.versiTerpasang()
      .then((hasil) =>
        setVersi({ code: hasil.versionCode, name: hasil.versionName }),
      )
      .catch(() => undefined);
  }, [native]);

  async function cek() {
    setMemeriksa(true);
    setGalat(null);
    try {
      const jawaban = await fetch(URL_MANIFEST_PEMBARUAN, {
        cache: "no-store",
      });
      if (!jawaban.ok) throw new Error("Manifest tidak terjangkau.");
      const manifest = parseManifestPembaruan(await jawaban.json());
      setStatus(nilaiStatusPembaruan(versi.code, manifest));
    } catch (kesalahan) {
      setGalat(
        kesalahan instanceof Error
          ? `Gagal memeriksa: ${kesalahan.message}`
          : "Gagal memeriksa pembaruan.",
      );
    } finally {
      setMemeriksa(false);
    }
  }

  async function updateLangsung() {
    if (status?.keadaan !== "tersedia") return;
    setGalat(null);
    setPersen(0);
    const pendengar = await PembaruanNative.addListener(
      "progresUnduh",
      (data) => setPersen(data.persen),
    );
    try {
      await PembaruanNative.unduhDanPasang({
        urlApk: status.manifest.urlApk,
        sha256: status.manifest.sha256,
      });
      setPersen(100);
    } catch (kesalahan) {
      const pesan =
        kesalahan instanceof Error ? kesalahan.message : "Unduhan gagal.";
      setGalat(
        pesan.includes("IZIN_PASANG")
          ? "Izinkan ArNest memasang aplikasi di pengaturan yang baru terbuka, lalu ketuk Update langsung lagi."
          : pesan,
      );
      setPersen(null);
    } finally {
      await pendengar.remove();
    }
  }

  const tersedia = status?.keadaan === "tersedia";

  return (
    <Kartu
      judul="Pembaruan"
      keterangan={`Versi terpasang ${versi.name}`}
      ikon="unduh"
    >
      <div className="space-y-3">
        {status?.keadaan === "terbaru" ? (
          <p className="text-sm text-redup">
            Sudah versi terbaru ({status.manifest.versionName}).
          </p>
        ) : null}
        {status?.keadaan === "belum-siap" ? (
          <p className="text-sm text-redup">
            Versi {status.manifest.versionName} sedang disiapkan, belum
            bisa diunduh.
          </p>
        ) : null}
        {tersedia ? (
          <p className="text-sm">
            Versi baru {status.manifest.versionName} tersedia.
            {status.manifest.catatan ? (
              <span className="block pt-1 text-redup">
                {status.manifest.catatan}
              </span>
            ) : null}
          </p>
        ) : null}
        {!native ? (
          <p className="text-sm leading-relaxed text-redup">
            Di web ArNest selalu versi terbaru. Update langsung dari
            dalam aplikasi tersedia di aplikasi Android.
          </p>
        ) : null}
        {persen !== null ? (
          <div>
            <div
              className="h-2 overflow-hidden rounded-full bg-kanvas/50"
              role="progressbar"
              aria-valuenow={persen}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres unduhan pembaruan"
            >
              <div
                className="h-full rounded-full bg-emas transition-all"
                style={{ width: `${persen}%` }}
              />
            </div>
            <p className="pt-1.5 text-xs text-redup">
              {persen < 100
                ? `Mengunduh… ${persen}%`
                : "Unduhan terverifikasi, membuka installer…"}
            </p>
          </div>
        ) : null}
        <PesanGalat pesan={galat} />
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={cek}
            disabled={memeriksa || persen !== null}
            className="flex min-h-11 items-center gap-2 rounded-full border border-garis bg-kanvas/30 px-4 py-2 text-sm font-medium transition active:scale-[0.98] disabled:opacity-50"
          >
            <Ikon nama="unduh" className="h-4 w-4 text-emas" />
            {memeriksa ? "Memeriksa…" : "Cek pembaruan"}
          </button>
          {native ? (
            <button
              type="button"
              onClick={updateLangsung}
              disabled={!tersedia || persen !== null}
              className="flex min-h-11 items-center gap-2 rounded-full bg-emas px-4 py-2 text-sm font-semibold text-kanvas transition active:scale-[0.98] disabled:opacity-40"
            >
              Update langsung
            </button>
          ) : null}
        </div>
      </div>
    </Kartu>
  );
}
