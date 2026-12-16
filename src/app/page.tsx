import { isSupabaseTerkonfigurasi } from "@/data/supabase";
import { DaftarDompet } from "@/features/dompet";
import { KartuBatasJajan } from "@/features/pengaturan";
import { KartuRekapKemarin } from "@/features/rekap";
import { RingkasanTabungan } from "@/features/tabungan";
import { Kartu } from "@/shared/komponen/Kartu";

// Beranda: kerangka nyata dengan state kosong yang jujur sampai
// Supabase terhubung dan data Zennn terimpor. Angka contoh tidak
// ditampilkan seolah data asli.
export default function BerandaPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold">ArNest</h1>
        <p className="text-sm text-teks/70">
          Rumahnya dimensi HARTA — tabunganmu, terjaga.
        </p>
      </header>
      {!isSupabaseTerkonfigurasi ? (
        <Kartu judul="Belum terhubung">
          <p className="text-sm text-teks/70">
            Supabase belum dikonfigurasi. Buat proyek Supabase ArNest,
            jalankan migrasi di supabase/migrations, lalu isi
            NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY
            di .env.local (lihat .env.example).
          </p>
        </Kartu>
      ) : null}
      <RingkasanTabungan ringkasan={null} />
      <KartuRekapKemarin rekap={null} />
      <KartuBatasJajan batas={null} />
      <DaftarDompet daftarDompet={[]} />
    </div>
  );
}
