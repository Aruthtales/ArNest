import type { Dompet } from "@/domain/tipe";
import { hitungSaldoDompet } from "@/domain/uang";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Dompet bawaan Tunai/DANA/OVO; saldo yang belum diisi tampil
// "belum diisi", bukan Rp0 (DESIGN.md).
export function DaftarDompet({ daftarDompet }: { daftarDompet: Dompet[] }) {
  return (
    <Kartu judul="Dompet">
      {daftarDompet.length === 0 ? (
        <p className="text-sm text-ivory/70">
          Dompet Tunai, DANA, dan OVO dibuat saat onboarding; saldo
          awalnya kamu isi sendiri.
        </p>
      ) : (
        <ul className="divide-y divide-white/10">
          {daftarDompet.map((dompet) => {
            const saldo = hitungSaldoDompet(dompet, [], []);
            return (
              <li key={dompet.id} className="flex justify-between py-2">
                <span>{dompet.nama}</span>
                <span className="font-semibold">
                  {saldo === null ? "belum diisi" : tampilRupiah(saldo)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Kartu>
  );
}
