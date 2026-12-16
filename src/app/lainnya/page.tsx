"use client";

import { KartuAkun } from "@/features/akun";
import { KelolaDompet } from "@/features/dompet";
import { useArNest } from "@/features/keadaan";
import { KelolaKategori } from "@/features/kategori";
import {
  EksporImpor,
  PengaturanKeuangan,
  PengaturanMode,
} from "@/features/pengaturan";
import { Kartu } from "@/shared/komponen/Kartu";

export default function LainnyaPage() {
  const { siap } = useArNest();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Lainnya</h1>
      <Kartu judul="Mode tampilan">
        <PengaturanMode />
      </Kartu>
      {siap ? (
        <>
          <KartuAkun />
          <PengaturanKeuangan />
          <KelolaDompet />
          <KelolaKategori />
          <EksporImpor />
          <Kartu judul="Penyimpanan data">
            <p className="text-sm text-teks/70">
              Data utama tersimpan lokal di perangkat ini dan aplikasi
              bisa dipakai penuh tanpa internet. Bila sudah masuk
              Google, perubahan tersinkron ke Supabase sebagai cadangan
              saat online; ekspor CSV di atas tetap tersedia kapan pun.
            </p>
          </Kartu>
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-teks/70">Memuat data lokal…</p>
        </Kartu>
      )}
    </div>
  );
}
