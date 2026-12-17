"use client";

import { useState } from "react";
import { ubahPengaturan } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { Ikon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import {
  Bidang,
  PesanGalat,
  TombolUtama,
  kelasInput,
  formatIsianNominal,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";

// Pengaturan keuangan: jam notifikasi rekap, tanggal pemasukan
// berikutnya (kosong = fallback 30 hari berlabel), dan override
// batas jajan manual (kosong = otomatis).
export function PengaturanKeuangan() {
  const { keadaan, terapkan } = useArNest();
  const [jam, setJam] = useState(keadaan.pengaturan.jamNotifikasiRekap);
  const [tanggalPemasukan, setTanggalPemasukan] = useState(
    keadaan.pengaturan.tanggalPemasukanBerikutnya ?? "",
  );
  const [override, setOverride] = useState(
    keadaan.pengaturan.batasJajanOverride === null
      ? ""
      : String(keadaan.pengaturan.batasJajanOverride),
  );
  const [pesan, setPesan] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  function simpan() {
    try {
      terapkan((sekarang) =>
        ubahPengaturan(sekarang, {
          jamNotifikasiRekap: jam || "06:00",
          tanggalPemasukanBerikutnya: tanggalPemasukan || null,
          batasJajanOverride:
            override.trim() === "" ? null : parseNominal(override),
        }),
      );
      setGalat(null);
      setPesan("Pengaturan tersimpan di perangkat ini.");
      tampilkanToast("Pengaturan tersimpan");
    } catch (kesalahan) {
      setPesan(null);
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu judul="Pengaturan keuangan" keterangan="Rekap, pemasukan, dan batas jajan" ikon="pengaturan">
      <form
        className="space-y-4"
        onSubmit={(peristiwa) => {
          peristiwa.preventDefault();
          simpan();
        }}
      >
        <Bidang label="Jam notifikasi rekap">
          <input
            type="time"
            className={kelasInput}
            value={jam}
            onChange={(peristiwa) => setJam(peristiwa.target.value)}
          />
        </Bidang>
        <Bidang label="Tanggal pemasukan berikutnya (kosong = pakai 30 hari)">
          <input
            type="date"
            className={kelasInput}
            value={tanggalPemasukan}
            onChange={(peristiwa) =>
              setTanggalPemasukan(peristiwa.target.value)
            }
          />
        </Bidang>
        <Bidang label="Batas jajan manual per hari, Rp (kosong = otomatis)">
          <input
            className={kelasInput}
            inputMode="numeric"
            value={override}
            onChange={(peristiwa) =>
                setOverride(formatIsianNominal(peristiwa.target.value))
              }
            placeholder="otomatis"
          />
        </Bidang>
        <PesanGalat pesan={galat} />
        {pesan ? <p className="text-sm text-redup">{pesan}</p> : null}
        <TombolUtama type="submit">
          <Ikon nama="centang" className="h-5 w-5" />
          Simpan pengaturan
        </TombolUtama>
      </form>
    </Kartu>
  );
}
