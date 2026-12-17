"use client";

import { hitungRingkasanKeuangan } from "@/domain/uang";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";

// Hero saldo: total besar sebagai jangkar visual, tabungan
// terkunci dan uang bebas selalu berpasangan dengan bilah
// komposisi (prinsip hero saldo aplikasi keuangan: satu angka
// utama, sisanya pendukung yang tenang).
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
      ? Math.min(
          100,
          Math.round((ringkasan.tabungan / ringkasan.totalUang) * 1000) / 10,
        )
      : 0;

  return (
    <Kartu hero className="naik-lembut">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-redup">
        Total uang
      </p>
      <p className="truncate pt-1.5 text-[40px] font-bold leading-none tracking-tight sm:text-5xl">
        {tampilRupiah(ringkasan.totalUang)}
      </p>

      <div
        className="mt-6 flex h-3 overflow-hidden rounded-full bg-teks/10"
        role="progressbar"
        aria-valuenow={persenTerkunci}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Persentase tabungan terkunci"
      >
        <div
          className="h-full rounded-full bg-emas transition-[width] duration-500"
          style={{ width: `${persenTerkunci}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 pt-5">
        <div className="min-w-0 rounded-3xl border border-garis bg-kanvas/30 p-4">
          <div className="flex items-center gap-2 text-redup">
            <AvatarIkon nama="kunci" className="h-8 w-8 rounded-xl" />
            <p className="text-xs font-medium">Tabungan terkunci</p>
          </div>
          <p className="truncate pt-2.5 text-lg font-bold tracking-tight text-emas sm:text-xl">
            {tampilRupiah(ringkasan.tabungan)}
          </p>
          <p className="pt-0.5 text-xs text-redup">
            {persenTerkunci}% dari total
          </p>
        </div>
        <div className="min-w-0 rounded-3xl border border-garis bg-kanvas/30 p-4">
          <div className="flex items-center gap-2 text-redup">
            <AvatarIkon nama="terbuka" className="h-8 w-8 rounded-xl" />
            <p className="text-xs font-medium">Uang bebas</p>
          </div>
          <p className="truncate pt-2.5 text-lg font-bold tracking-tight sm:text-xl">
            {tampilRupiah(ringkasan.uangBebas)}
          </p>
          <p className="pt-0.5 text-xs text-redup">boleh dipakai</p>
        </div>
      </div>

      {ringkasan.dompetBelumDiisi.length > 0 ? (
        <p className="pt-4 text-xs text-redup">
          Belum diisi: {ringkasan.dompetBelumDiisi.join(", ")} — total di
          atas belum termasuk dompet itu.
        </p>
      ) : null}
    </Kartu>
  );
}
