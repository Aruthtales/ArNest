"use client";

import { hitungSaldoDompet, hitungTabunganDompet } from "@/domain/uang";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Ringkasan dompet dari data nyata; saldo yang belum diisi tampil
// "belum diisi", bukan Rp0 (docs/DESIGN.md).
export function DaftarDompet() {
  const { keadaan } = useArNest();
  return (
    <Kartu judul="Dompet">
      <ul className="divide-y divide-garis">
        {keadaan.dompet.map((dompet) => {
          const saldo = hitungSaldoDompet(
            dompet,
            keadaan.transaksi,
            keadaan.transfer,
          );
          const terkunci = hitungTabunganDompet(
            dompet.id,
            keadaan.alokasiTabungan,
          );
          return (
            <li key={dompet.id} className="flex justify-between py-2.5">
              <span>
                {dompet.nama}
                {terkunci > 0 ? (
                  <span className="block text-xs text-teks/60">
                    terkunci {tampilRupiah(terkunci)}
                  </span>
                ) : null}
              </span>
              <span className="font-semibold">
                {saldo === null ? (
                  <span className="font-normal text-teks/60">belum diisi</span>
                ) : (
                  tampilRupiah(saldo)
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Kartu>
  );
}
