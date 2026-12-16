"use client";

import { hitungRekapHarian, tanggalKemarinJakarta } from "@/domain/rekap";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Kartu Rekap Kemarin dari data nyata, batas hari Asia/Jakarta.
// Transaksi backdated ke kemarin mengubah angka ini.
export function KartuRekapKemarin() {
  const { keadaan } = useArNest();
  const rekap = hitungRekapHarian(
    keadaan.transaksi,
    tanggalKemarinJakarta(new Date()),
  );
  const adaData =
    rekap.totalMasuk + rekap.totalKeluar + rekap.totalJajan > 0;

  return (
    <Kartu judul="Rekap Kemarin">
      {!adaData ? (
        <p className="text-sm text-teks/70">
          Kemarin belum ada transaksi tercatat. Rekap terisi otomatis
          setelah kamu mencatat dan hari berganti (Asia/Jakarta).
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div>
              <dt className="text-xs text-teks/60">Masuk</dt>
              <dd className="font-semibold">{tampilRupiah(rekap.totalMasuk)}</dd>
            </div>
            <div>
              <dt className="text-xs text-teks/60">Keluar</dt>
              <dd className="font-semibold">{tampilRupiah(rekap.totalKeluar)}</dd>
            </div>
            <div>
              <dt className="text-xs text-teks/60">Jajan</dt>
              <dd className="font-semibold">{tampilRupiah(rekap.totalJajan)}</dd>
            </div>
          </dl>
          {rekap.pengeluaranTerbesar ? (
            <p className="pt-2 text-xs text-teks/60">
              Pengeluaran terbesar:{" "}
              {rekap.pengeluaranTerbesar.keterangan || "tanpa keterangan"} ·{" "}
              {tampilRupiah(rekap.pengeluaranTerbesar.nominal)}
            </p>
          ) : null}
        </>
      )}
    </Kartu>
  );
}
