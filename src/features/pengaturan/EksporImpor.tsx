"use client";

import { useRef, useState } from "react";
import { eksporTransaksiCsv, imporTransaksiCsv } from "@/data/csv";
import { useArNest } from "@/features/keadaan";
import { Kartu } from "@/shared/komponen/Kartu";
import { TombolHalus } from "@/shared/komponen/formulir";

// Ekspor CSV transaksi (unduh file) dan impor CSV format yang
// sama. Karena data saat ini lokal di perangkat, ekspor ini juga
// cadangan datamu.
export function EksporImpor() {
  const { keadaan, terapkan } = useArNest();
  const inputFile = useRef<HTMLInputElement>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  function ekspor() {
    const isi = eksporTransaksiCsv(keadaan);
    const url = URL.createObjectURL(
      new Blob([isi], { type: "text/csv;charset=utf-8" }),
    );
    const tautan = document.createElement("a");
    tautan.href = url;
    tautan.download = "arnest-transaksi.csv";
    tautan.click();
    URL.revokeObjectURL(url);
    setPesan(`${keadaan.transaksi.length} transaksi diekspor ke CSV.`);
  }

  async function impor(file: File) {
    const teks = await file.text();
    let hasilPesan = "";
    terapkan((sekarang) => {
      const hasil = imporTransaksiCsv(sekarang, teks);
      hasilPesan = `${hasil.terimpor} transaksi terimpor, ${hasil.dilewati} baris dilewati.`;
      return hasil.keadaan;
    });
    setPesan(hasilPesan);
  }

  return (
    <Kartu judul="Ekspor / impor data">
      <p className="pb-3 text-sm text-teks/70">
        Format CSV: tanggal;jenis;nominal;dompet;kategori;keterangan.
        Dompet/kategori baru dibuat dari namanya saat impor; saldo awalnya
        tetap belum diisi sampai kamu isi.
      </p>
      <div className="flex flex-wrap gap-2">
        <TombolHalus onClick={ekspor}>Ekspor CSV</TombolHalus>
        <TombolHalus onClick={() => inputFile.current?.click()}>
          Impor CSV
        </TombolHalus>
        <input
          ref={inputFile}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          aria-label="Pilih file CSV untuk diimpor"
          onChange={(peristiwa) => {
            const file = peristiwa.target.files?.[0];
            if (file) void impor(file);
            peristiwa.target.value = "";
          }}
        />
      </div>
      {pesan ? <p className="pt-3 text-sm text-teks/70">{pesan}</p> : null}
    </Kartu>
  );
}
