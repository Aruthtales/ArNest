import {
  labelSumberBatasJajan,
  type BatasJajan,
} from "@/domain/batas-jajan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Batas jajan selalu tampil dengan label sumbernya: manual,
// otomatis sampai tanggal pemasukan, atau fallback 30 hari
// karena tanggal belum diisi (keputusan 16-12-2026).
export function KartuBatasJajan({ batas }: { batas: BatasJajan | null }) {
  return (
    <Kartu judul="Batas Jajan Hari Ini">
      {batas === null ? (
        <p className="text-sm text-teks/70">
          Belum terhubung ke data. Batas dihitung dari uang bebas
          dibagi sisa hari sampai tanggal pemasukan berikutnya;
          kalau tanggal itu belum diisi, hitungan memakai 30 hari
          dan diberi label apa adanya.
        </p>
      ) : (
        <div>
          <p className="text-2xl font-semibold text-emas">
            {tampilRupiah(batas.nominal)}
            <span className="text-sm font-normal text-teks/60"> / hari</span>
          </p>
          <p className="pt-1 text-xs text-teks/60">
            {labelSumberBatasJajan(batas)}
          </p>
        </div>
      )}
    </Kartu>
  );
}
