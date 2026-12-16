import { RingkasanTabungan } from "@/features/tabungan";
import { Kartu } from "@/shared/komponen/Kartu";

export default function TabunganPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Tabungan</h1>
      <RingkasanTabungan ringkasan={null} />
      <Kartu judul="Setor / Tarik">
        <p className="text-sm text-ivory/70">
          Alokasi tabungan terkunci per dompet. Setor dan tarik
          menyusul setelah data terhubung.
        </p>
      </Kartu>
    </div>
  );
}
