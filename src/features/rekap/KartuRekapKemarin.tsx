"use client";

import { hitungRekapHarian, tanggalKemarinJakarta } from "@/domain/rekap";
import type { JenisTransaksi } from "@/domain/tipe";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon, type NamaIkon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";

const BARIS: {
  jenis: JenisTransaksi;
  label: string;
  ikon: NamaIkon;
  kelas: string;
}[] = [
  { jenis: "masuk", label: "Masuk", ikon: "masuk", kelas: "text-masuk" },
  { jenis: "keluar", label: "Keluar", ikon: "keluar", kelas: "text-keluar" },
  { jenis: "jajan", label: "Jajan", ikon: "jajan", kelas: "text-jajan" },
];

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
  const nominal: Record<JenisTransaksi, number> = {
    masuk: rekap.totalMasuk,
    keluar: rekap.totalKeluar,
    jajan: rekap.totalJajan,
  };

  return (
    <Kartu
      judul="Rekap Kemarin"
      keterangan="Tertutup setelah 00.00 Asia/Jakarta"
      ikon="kalender"
    >
      {!adaData ? (
        <p className="text-sm leading-relaxed text-redup">
          Kemarin belum ada transaksi tercatat. Rekap terisi otomatis
          setelah kamu mencatat dan hari berganti.
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-3">
            {BARIS.map((baris) => (
              <div
                key={baris.jenis}
                className="min-w-0 rounded-3xl border border-garis bg-kanvas/30 p-3 sm:p-3.5"
              >
                <dt className="flex items-center gap-1.5 text-xs text-redup">
                  <span className={baris.kelas}>
                    <AvatarIkon
                      nama={baris.ikon}
                      className="h-7 w-7 rounded-lg"
                    />
                  </span>
                  {baris.label}
                </dt>
                <dd className="truncate pt-2 text-[15px] font-bold tracking-tight sm:text-base">
                  {tampilRupiah(nominal[baris.jenis])}
                </dd>
              </div>
            ))}
          </dl>
          {rekap.pengeluaranTerbesar ? (
            <p className="pt-3.5 text-xs text-redup">
              Pengeluaran terbesar:{" "}
              <span className="font-medium text-teks">
                {rekap.pengeluaranTerbesar.keterangan || "tanpa keterangan"}
              </span>{" "}
              · {tampilRupiah(rekap.pengeluaranTerbesar.nominal)}
            </p>
          ) : null}
        </>
      )}
    </Kartu>
  );
}
