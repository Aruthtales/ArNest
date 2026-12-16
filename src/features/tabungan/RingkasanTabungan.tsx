"use client";

import { hitungRingkasanKeuangan } from "@/domain/uang";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Kartu hero Beranda/Tabungan: total besar, tabungan terkunci dan
// uang bebas selalu berpasangan dengan progress (kerangka Figma).
export function RingkasanTabungan() {
  const { keadaan } = useArNest();
  const ringkasan = hitungRingkasanKeuangan(
    keadaan.dompet,
    keadaan.transaksi,
    keadaan.transfer,
    keadaan.alokasiTabungan,
  );
  const persenTerkunci =
    ringkasan.totalUang > 0
      ? Math.min(100, Math.round((ringkasan.tabungan / ringkasan.totalUang) * 1000) / 10)
      : 0;

  return (
    <Kartu judul="Total uang">
      <p className="text-3xl font-semibold">{tampilRupiah(ringkasan.totalUang)}</p>
      <div className="grid grid-cols-2 gap-3 pt-3">
        <div>
          <p className="text-xs text-teks/60">Tabungan terkunci</p>
          <p className="font-semibold text-emas">
            {tampilRupiah(ringkasan.tabungan)}
          </p>
        </div>
        <div>
          <p className="text-xs text-teks/60">Uang bebas</p>
          <p className="font-semibold">{tampilRupiah(ringkasan.uangBebas)}</p>
        </div>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-teks/10"
        role="progressbar"
        aria-valuenow={persenTerkunci}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Persentase tabungan terkunci"
      >
        <div
          className="h-full rounded-full bg-emas"
          style={{ width: `${persenTerkunci}%` }}
        />
      </div>
      <p className="pt-1 text-xs text-teks/60">
        {persenTerkunci}% terkunci sebagai tabungan
        {ringkasan.dompetBelumDiisi.length > 0
          ? ` · belum diisi: ${ringkasan.dompetBelumDiisi.join(", ")}`
          : ""}
      </p>
    </Kartu>
  );
}
