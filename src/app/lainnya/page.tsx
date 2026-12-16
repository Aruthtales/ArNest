"use client";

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
          <PengaturanKeuangan />
          <KelolaDompet />
          <KelolaKategori />
          <EksporImpor />
          <Kartu judul="Penyimpanan data">
            <p className="text-sm text-teks/70">
              Data tersimpan lokal di perangkat ini (localStorage) sampai
              proyek Supabase ArNest dibuat dan terhubung. Belum ada
              sinkronisasi atau akun; ekspor CSV di atas adalah
              cadangannya.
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
