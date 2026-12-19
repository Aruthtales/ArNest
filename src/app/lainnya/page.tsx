"use client";

import { KartuAkun } from "@/features/akun";
import { KelolaDompet } from "@/features/dompet";
import { useArNest } from "@/features/keadaan";
import { KelolaKategori } from "@/features/kategori";
import { KartuPasangAplikasi } from "@/features/pwa";
import { KartuPembaruan } from "@/features/pembaruan";
import {
  EksporImpor,
  PengaturanKeuangan,
  PengaturanMode,
} from "@/features/pengaturan";
import { JudulHalaman, Kartu } from "@/shared/komponen/Kartu";
import { LogoArNest } from "@/shared/komponen/LogoArNest";

export default function LainnyaPage() {
  const { siap } = useArNest();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <JudulHalaman
        judul="Lainnya"
        keterangan="Akun, tampilan, dan pengaturan ArNest"
      />
      <Kartu
        judul="Mode tampilan"
        keterangan="Satu keluarga warna di kedua mode"
        ikon="bulan"
      >
        <PengaturanMode />
      </Kartu>
      {siap ? (
        <>
          <KartuAkun />
          <PengaturanKeuangan />
          <KelolaDompet />
          <KelolaKategori />
          <EksporImpor />
          <KartuPembaruan />
          <KartuPasangAplikasi />
          <Kartu
            judul="Penyimpanan data"
            keterangan="Offline-first, datamu di perangkatmu"
            ikon="sarang"
          >
            <p className="text-sm leading-relaxed text-redup">
              Data utama tersimpan lokal di perangkat ini dan aplikasi
              bisa dipakai penuh tanpa internet. Bila sudah masuk
              Google, perubahan tersinkron ke Supabase sebagai cadangan
              saat online; ekspor CSV di atas tetap tersedia kapan pun.
            </p>
          </Kartu>
          <footer className="flex flex-col items-center gap-2 pb-2 pt-4 text-center">
            <LogoArNest className="h-10 w-10 opacity-80" />
            <p className="text-xs text-redup">
              ArNest — rumahnya dimensi HARTA
            </p>
          </footer>
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-redup">Memuat data lokal…</p>
        </Kartu>
      )}
    </div>
  );
}
