"use client";

import { useState } from "react";
import type { JenisTransaksi } from "@/domain/tipe";
import { StatusSinkronRingkas } from "@/features/akun";
import { DaftarDompet } from "@/features/dompet";
import { useArNest } from "@/features/keadaan";
import { KartuOnboarding } from "@/features/onboarding";
import { KartuBatasJajan } from "@/features/pengaturan";
import { KartuRekapKemarin } from "@/features/rekap";
import { RingkasanTabungan } from "@/features/tabungan";
import { FormTransaksi } from "@/features/transaksi";
import { Kartu } from "@/shared/komponen/Kartu";
import { LogoArNest } from "@/shared/komponen/LogoArNest";
import { TombolUtama } from "@/shared/komponen/formulir";

function sapaan(): string {
  const jamJakarta = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hour12: false,
    }).format(new Date()),
  );
  if (jamJakarta < 11) return "Selamat pagi";
  if (jamJakarta < 15) return "Selamat siang";
  if (jamJakarta < 19) return "Selamat sore";
  return "Selamat malam";
}

// Beranda hidup dari data nyata lokal-first (kerangka Figma):
// onboarding eksplisit, kartu total/terkunci/bebas, Rekap Kemarin,
// batas jajan berlabel sumber, dompet, dan catat cepat.
export default function BerandaPage() {
  const { siap } = useArNest();
  const [jenisCatat, setJenisCatat] = useState<JenisTransaksi | null>(null);

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-3">
        <LogoArNest className="mt-0.5 h-12 w-12 shrink-0" />
        <div>
          <h1 className="text-2xl font-semibold">{sapaan()}, Zennn</h1>
          <p className="text-sm text-teks/70">
            ArNest — rumahnya dimensi HARTA, tabunganmu terjaga.
          </p>
          <StatusSinkronRingkas />
        </div>
      </header>
      {siap ? (
        <>
          <KartuOnboarding />
          <RingkasanTabungan />
          <KartuRekapKemarin />
          <KartuBatasJajan />
          <DaftarDompet />
          <Kartu judul="Catat cepat">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setJenisCatat("masuk")}
                className="rounded-full border border-garis px-2 py-2.5 text-sm font-semibold"
              >
                + Pemasukan
              </button>
              <button
                type="button"
                onClick={() => setJenisCatat("keluar")}
                className="rounded-full border border-garis px-2 py-2.5 text-sm font-semibold"
              >
                − Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setJenisCatat("jajan")}
                className="rounded-full border border-garis px-2 py-2.5 text-sm font-semibold"
              >
                − Jajan
              </button>
            </div>
            <div className="pt-3">
              <TombolUtama onClick={() => setJenisCatat("jajan")}>
                + Catat transaksi
              </TombolUtama>
            </div>
          </Kartu>
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-teks/70">Memuat data lokal…</p>
        </Kartu>
      )}
      {jenisCatat ? (
        <FormTransaksi
          jenisAwal={jenisCatat}
          onTutup={() => setJenisCatat(null)}
        />
      ) : null}
    </div>
  );
}
