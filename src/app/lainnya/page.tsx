import { KATEGORI_BAWAAN } from "@/features/kategori";
import { Kartu } from "@/shared/komponen/Kartu";

export default function LainnyaPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Lainnya</h1>
      <Kartu judul="Pengaturan">
        <ul className="space-y-1 text-sm text-ivory/80">
          <li>Jam notifikasi rekap: 06.00 (bisa diubah)</li>
          <li>Batas jajan: otomatis dari uang bebas, bisa ditimpa manual</li>
          <li>Ekspor / impor data: menyusul di MVP</li>
        </ul>
      </Kartu>
      <Kartu judul="Kategori bawaan">
        <ul className="flex flex-wrap gap-2">
          {KATEGORI_BAWAAN.map((kategori) => (
            <li
              key={`${kategori.jenis}-${kategori.nama}`}
              className="rounded-full border border-white/10 px-3 py-1 text-xs"
              style={{ color: kategori.warna }}
            >
              {kategori.nama}
            </li>
          ))}
        </ul>
      </Kartu>
    </div>
  );
}
