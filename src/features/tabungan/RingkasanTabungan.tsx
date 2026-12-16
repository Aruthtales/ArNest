import type { RingkasanKeuangan } from "@/domain/uang";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

// Tabungan dan uang bebas selalu tampil berpasangan; total saja
// tidak pernah ditampilkan seolah semuanya bebas dipakai (DESIGN.md).
export function RingkasanTabungan({
  ringkasan,
}: {
  ringkasan: RingkasanKeuangan | null;
}) {
  return (
    <Kartu judul="Tabungan vs Uang Bebas">
      {ringkasan === null ? (
        <p className="text-sm text-ivory/70">
          Belum terhubung ke data. Isi saldo awal dompet saat onboarding
          untuk melihat tabungan dan uang bebasmu.
        </p>
      ) : (
        <div className="space-y-1">
          <p className="flex justify-between">
            <span className="text-ivory/70">Total uang</span>
            <span className="font-semibold">
              {tampilRupiah(ringkasan.totalUang)}
            </span>
          </p>
          <p className="flex justify-between">
            <span className="text-ivory/70">Tabungan terkunci</span>
            <span className="font-semibold">
              {tampilRupiah(ringkasan.tabungan)}
            </span>
          </p>
          <p className="flex justify-between">
            <span className="text-ivory/70">Uang bebas</span>
            <span className="font-semibold text-emas">
              {tampilRupiah(ringkasan.uangBebas)}
            </span>
          </p>
          {ringkasan.dompetBelumDiisi.length > 0 ? (
            <p className="pt-1 text-xs text-ivory/60">
              Belum diisi: {ringkasan.dompetBelumDiisi.join(", ")}
            </p>
          ) : null}
        </div>
      )}
    </Kartu>
  );
}
