"use client";

import {
  hitungBatasJajan,
  labelSumberBatasJajan,
} from "@/domain/batas-jajan";
import { hitungRekapHarian, tanggalJakarta } from "@/domain/rekap";
import { hitungRingkasanKeuangan } from "@/domain/uang";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Batas jajan hari ini dari data nyata, selalu dengan label
// sumbernya dan cincin progress jajan hari ini.
export function KartuBatasJajan() {
  const { keadaan } = useArNest();
  const ringkasan = hitungRingkasanKeuangan(
    keadaan.dompet,
    keadaan.transaksi,
    keadaan.transfer,
    keadaan.alokasiTabungan,
  );
  const batas = hitungBatasJajan({
    uangBebas: ringkasan.uangBebas,
    tanggalPemasukanBerikutnya:
      keadaan.pengaturan.tanggalPemasukanBerikutnya,
    overrideManual: keadaan.pengaturan.batasJajanOverride,
    sekarang: new Date(),
  });
  const jajanHariIni = hitungRekapHarian(
    keadaan.transaksi,
    tanggalJakarta(new Date()),
  ).totalJajan;
  const persenTerpakai =
    batas.nominal > 0
      ? Math.min(100, Math.round((jajanHariIni / batas.nominal) * 100))
      : jajanHariIni > 0
        ? 100
        : 0;
  const sisa = Math.max(0, batas.nominal - jajanHariIni);
  const keliling = 2 * Math.PI * 34;

  return (
    <Kartu
      judul="Batas jajan hari ini"
      keterangan={labelSumberBatasJajan(batas)}
      ikon="jajan"
    >
      <div className="flex items-center gap-5">
        <div className="relative h-[88px] w-[88px] shrink-0">
          <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
            <circle
              cx="44"
              cy="44"
              r="34"
              fill="none"
              stroke="var(--arnest-garis)"
              strokeWidth="9"
            />
            <circle
              cx="44"
              cy="44"
              r="34"
              fill="none"
              stroke="var(--arnest-jajan)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={keliling}
              strokeDashoffset={keliling * (1 - persenTerpakai / 100)}
              className="transition-[stroke-dashoffset] duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold leading-none">
              {persenTerpakai}%
            </span>
            <span className="pt-0.5 text-[10px] text-redup">terpakai</span>
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[26px] font-bold leading-tight tracking-tight">
            {tampilRupiah(batas.nominal)}
            <span className="text-sm font-normal text-redup"> / hari</span>
          </p>
          <p className="pt-1.5 text-sm text-redup">
            Terpakai {tampilRupiah(jajanHariIni)} · sisa{" "}
            <span className="font-semibold text-teks">
              {tampilRupiah(sisa)}
            </span>
          </p>
          <div
            className="sr-only"
            role="progressbar"
            aria-valuenow={persenTerpakai}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Jajan hari ini terhadap batas"
          />
        </div>
      </div>
    </Kartu>
  );
}
