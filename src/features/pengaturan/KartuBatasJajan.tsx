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
// sumbernya dan progress jajan hari ini (kerangka Figma).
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

  return (
    <Kartu judul="Batas Jajan Hari Ini">
      <p className="text-2xl font-semibold text-emas">
        {tampilRupiah(batas.nominal)}
        <span className="text-sm font-normal text-teks/60"> / hari</span>
      </p>
      <p className="pt-1 text-xs text-teks/60">
        {labelSumberBatasJajan(batas)}
      </p>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-teks/10"
        role="progressbar"
        aria-valuenow={persenTerpakai}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Jajan hari ini terhadap batas"
      >
        <div
          className="h-full rounded-full bg-emas"
          style={{ width: `${persenTerpakai}%` }}
        />
      </div>
      <p className="pt-1 text-xs text-teks/60">
        Terpakai {tampilRupiah(jajanHariIni)} hari ini ({persenTerpakai}%)
      </p>
    </Kartu>
  );
}
