"use client";

import { useRef, useState } from "react";
import { eksporTransaksiCsv, imporTransaksiCsv } from "@/data/csv";
import { useArNest } from "@/features/keadaan";
import { Ikon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import { TombolHalus, tampilkanToast } from "@/shared/komponen/formulir";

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
    tampilkanToast("CSV diekspor");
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
    tampilkanToast("Impor CSV selesai");
  }

  return (
    <Kartu
      judul="Ekspor / impor data"
      keterangan="Datamu milikmu, kapan pun bisa dibawa pergi"
      ikon="unduh"
    >
      <p className="pb-4 text-sm leading-relaxed text-redup">
        Format CSV:{" "}
        <span className="break-all">
          tanggal;jenis;nominal;dompet;kategori;keterangan
        </span>
        .
        Baris transfer memakai jenis &ldquo;transfer&rdquo; dengan
        kolom kategori sebagai dompet tujuan. Dompet/kategori baru
        dibuat dari namanya saat impor; saldo awalnya tetap belum
        diisi sampai kamu isi.
      </p>
      <div className="flex flex-wrap gap-2">
        <TombolHalus onClick={ekspor}>
          <Ikon nama="unduh" className="h-4 w-4" />
          Ekspor CSV
        </TombolHalus>
        <TombolHalus onClick={() => inputFile.current?.click()}>
          <Ikon nama="unggah" className="h-4 w-4" />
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
      {pesan ? (
        <p role="status" className="pt-3.5 text-sm text-redup">
          {pesan}
        </p>
      ) : null}
    </Kartu>
  );
}
