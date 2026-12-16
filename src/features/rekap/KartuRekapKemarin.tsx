import type { RekapHarian } from "@/domain/rekap";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Kartu Rekap Kemarin tampil saat pertama membuka aplikasi;
// notifikasi pukul 06.00 bisa diubah di pengaturan (PRD.md).
export function KartuRekapKemarin({ rekap }: { rekap: RekapHarian | null }) {
  return (
    <Kartu judul="Rekap Kemarin">
      {rekap === null ? (
        <p className="text-sm text-ivory/70">
          Belum ada data. Rekap kemarin muncul setelah transaksi pertama
          tercatat dan hari berganti (Asia/Jakarta).
        </p>
      ) : (
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div>
            <dt className="text-xs text-ivory/60">Masuk</dt>
            <dd className="font-semibold">{tampilRupiah(rekap.totalMasuk)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ivory/60">Keluar</dt>
            <dd className="font-semibold">{tampilRupiah(rekap.totalKeluar)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ivory/60">Jajan</dt>
            <dd className="font-semibold">{tampilRupiah(rekap.totalJajan)}</dd>
          </div>
        </dl>
      )}
    </Kartu>
  );
}
