import { KartuRekapKemarin } from "@/features/rekap";
import { Kartu } from "@/shared/komponen/Kartu";

export default function RekapPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Rekap</h1>
      <KartuRekapKemarin rekap={null} />
      <Kartu judul="Mingguan & Bulanan">
        <p className="text-sm text-ivory/70">
          Rekap mingguan, bulanan, dan kalender pengeluaran menyusul
          setelah data transaksi terhubung.
        </p>
      </Kartu>
    </div>
  );
}
