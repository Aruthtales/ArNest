import type { Transaksi } from "@/domain/tipe";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

const LABEL_JENIS = {
  masuk: "Pemasukan",
  keluar: "Pengeluaran",
  jajan: "Jajan",
} as const;

export function DaftarTransaksi({ transaksi }: { transaksi: Transaksi[] }) {
  return (
    <Kartu judul="Transaksi">
      {transaksi.length === 0 ? (
        <p className="text-sm text-ivory/70">
          Belum ada transaksi tercatat. Form catat kilat menyusul di
          langkah MVP berikutnya.
        </p>
      ) : (
        <ul className="divide-y divide-white/10">
          {transaksi.map((item) => (
            <li key={item.id} className="flex justify-between py-2">
              <span>
                {item.keterangan || LABEL_JENIS[item.jenis]}
                <span className="ml-2 text-xs text-ivory/60">
                  {LABEL_JENIS[item.jenis]}
                </span>
              </span>
              <span className="font-semibold">
                {item.jenis === "masuk" ? "+" : "−"}
                {tampilRupiah(item.nominal)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Kartu>
  );
}
