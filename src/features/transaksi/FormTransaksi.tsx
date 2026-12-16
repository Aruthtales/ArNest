"use client";

import { useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import type { JenisTransaksi, Transaksi } from "@/domain/tipe";
import { tambahTransaksi, ubahTransaksi } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import {
  Bidang,
  LembarFormulir,
  PesanGalat,
  TombolUtama,
  kelasInput,
  parseNominal,
} from "@/shared/komponen/formulir";

const PILIHAN_JENIS: { nilai: JenisTransaksi; label: string }[] = [
  { nilai: "masuk", label: "Pemasukan" },
  { nilai: "keluar", label: "Pengeluaran" },
  { nilai: "jajan", label: "Jajan" },
];

// Form catat/ubah transaksi. Dipakai Beranda (catat cepat) dan
// layar Transaksi. Validasi aturan bisnis di repository/domain;
// form hanya menampilkan pesannya.
export function FormTransaksi({
  transaksiAwal,
  jenisAwal = "jajan",
  onTutup,
}: {
  transaksiAwal?: Transaksi;
  jenisAwal?: JenisTransaksi;
  onTutup: () => void;
}) {
  const { keadaan, terapkan } = useArNest();
  const [jenis, setJenis] = useState<JenisTransaksi>(
    transaksiAwal?.jenis ?? jenisAwal,
  );
  const [nominal, setNominal] = useState(
    transaksiAwal ? String(transaksiAwal.nominal) : "",
  );
  const [dompetId, setDompetId] = useState(
    transaksiAwal?.dompetId ?? keadaan.dompet[0]?.id ?? "",
  );
  const [kategoriId, setKategoriId] = useState<string>(
    transaksiAwal?.kategoriId ?? "",
  );
  const [tanggal, setTanggal] = useState(
    transaksiAwal
      ? tanggalJakarta(transaksiAwal.terjadiPada)
      : tanggalJakarta(new Date()),
  );
  const [keterangan, setKeterangan] = useState(
    transaksiAwal?.keterangan ?? "",
  );
  const [galat, setGalat] = useState<string | null>(null);

  const kategoriSesuai = keadaan.kategori.filter(
    (item) => item.jenis === jenis,
  );

  function simpan() {
    const input = {
      jenis,
      nominal: parseNominal(nominal),
      dompetId,
      kategoriId: kategoriId || null,
      keterangan: keterangan.trim(),
      // Tengah hari Jakarta: tanggal pilihan tidak bergeser zona.
      terjadiPada: new Date(`${tanggal}T12:00:00+07:00`),
    };
    try {
      terapkan((sekarang) =>
        transaksiAwal
          ? ubahTransaksi(sekarang, transaksiAwal.id, input)
          : tambahTransaksi(sekarang, input),
      );
      onTutup();
    } catch (kesalahan) {
      setGalat(
        kesalahan instanceof Error ? kesalahan.message : "Gagal menyimpan.",
      );
    }
  }

  return (
    <LembarFormulir
      judul={transaksiAwal ? "Ubah transaksi" : "Catat transaksi"}
      onTutup={onTutup}
    >
      <form
        className="space-y-4"
        onSubmit={(peristiwa) => {
          peristiwa.preventDefault();
          simpan();
        }}
      >
        <div
          role="radiogroup"
          aria-label="Jenis transaksi"
          className="grid grid-cols-3 gap-1 rounded-full border border-garis p-1"
        >
          {PILIHAN_JENIS.map((pilihan) => (
            <button
              key={pilihan.nilai}
              type="button"
              role="radio"
              aria-checked={jenis === pilihan.nilai}
              onClick={() => {
                setJenis(pilihan.nilai);
                setKategoriId("");
              }}
              className={`rounded-full px-2 py-2 text-sm ${
                jenis === pilihan.nilai
                  ? "bg-emas font-semibold text-kanvas"
                  : "text-teks/70"
              }`}
            >
              {pilihan.label}
            </button>
          ))}
        </div>
        <Bidang label="Nominal (Rp)">
          <input
            className={kelasInput}
            inputMode="numeric"
            placeholder="mis. 15000"
            value={nominal}
            onChange={(peristiwa) => setNominal(peristiwa.target.value)}
            autoFocus
          />
        </Bidang>
        <div className="grid grid-cols-2 gap-3">
          <Bidang label="Dompet">
            <select
              className={kelasInput}
              value={dompetId}
              onChange={(peristiwa) => setDompetId(peristiwa.target.value)}
            >
              {keadaan.dompet.map((dompet) => (
                <option key={dompet.id} value={dompet.id}>
                  {dompet.nama}
                </option>
              ))}
            </select>
          </Bidang>
          <Bidang label="Kategori">
            <select
              className={kelasInput}
              value={kategoriId}
              onChange={(peristiwa) => setKategoriId(peristiwa.target.value)}
            >
              <option value="">Tanpa kategori</option>
              {kategoriSesuai.map((kategori) => (
                <option key={kategori.id} value={kategori.id}>
                  {kategori.nama}
                </option>
              ))}
            </select>
          </Bidang>
        </div>
        <Bidang label="Tanggal">
          <input
            type="date"
            className={kelasInput}
            value={tanggal}
            onChange={(peristiwa) => setTanggal(peristiwa.target.value)}
          />
        </Bidang>
        <Bidang label="Keterangan">
          <input
            className={kelasInput}
            placeholder="mis. kopi susu"
            value={keterangan}
            onChange={(peristiwa) => setKeterangan(peristiwa.target.value)}
          />
        </Bidang>
        <PesanGalat pesan={galat} />
        <TombolUtama type="submit">Simpan</TombolUtama>
      </form>
    </LembarFormulir>
  );
}
