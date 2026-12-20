"use client";

import { hitungSaldoDompet, hitungTabunganDompet } from "@/domain/uang";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import { TombolHitungUangFisik } from "./HitungUangFisik";

// Dompet fisik: namanya menunjukkan uang tunai, atau sudah pernah
// dihitung fisiknya. E-wallet tidak ditawari penghitung lembaran.
function isDompetFisik(nama: string, sudahDihitung: boolean): boolean {
  return sudahDihitung || /tunai|cash|fisik/i.test(nama);
}

// Kartu dompet berjajar: nama, saldo besar, chip terkunci bila
// ada. Saldo yang belum diisi tampil "belum diisi", bukan Rp0.
export function DaftarDompet() {
  const { keadaan } = useArNest();
  return (
    <Kartu judul="Dompet" keterangan="Saldo live per dompet" ikon="dompet">
      <ul className="grid gap-3 sm:grid-cols-3">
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
            <li
              key={dompet.id}
              className="rounded-3xl border border-garis bg-kanvas/30 p-4"
            >
              <span className="flex items-center gap-2.5 font-medium">
                <AvatarIkon nama="dompet" className="h-9 w-9 rounded-xl" />
                {dompet.nama}
              </span>
              <p className="pt-3 text-xl font-bold tracking-tight">
                {saldo === null ? (
                  <span className="text-base font-medium text-redup">
                    belum diisi
                  </span>
                ) : (
                  tampilRupiah(saldo)
                )}
              </p>
              {terkunci > 0 ? (
                <p className="pt-2">
                  <span className="inline-block rounded-full bg-emas/15 px-2.5 py-1 text-[11px] font-medium text-emas">
                    terkunci {tampilRupiah(terkunci)}
                  </span>
                </p>
              ) : null}
              {isDompetFisik(dompet.nama, Boolean(dompet.hitunganFisik)) ? (
                <TombolHitungUangFisik dompet={dompet} />
              ) : null}
            </li>
          );
        })}
      </ul>
    </Kartu>
  );
}
