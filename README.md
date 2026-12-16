# ArNest

Aplikasi keuangan pribadi web + Android: catat pemasukan, pengeluaran,
dan jajan dalam hitungan detik, dengan dompet Tunai/DANA/OVO, tabungan
sebagai alokasi terkunci, dan rekap harian otomatis setelah pergantian
hari. Nama ArNest dari "nest egg" (tabungan masa depan), keluarga
Aruthtales, tema mengikuti Arutha.

**Status: CRUD MVP lokal-first (16 Desember 2026).** Dompet, kategori,
transaksi, transfer antar dompet, dan tabungan terkunci sudah bisa
ditambah/diubah/dihapus; Beranda dan Rekap hidup dari data nyata
(grafik 7 hari, kategori berpersentase, kalender heatmap); ekspor dan
impor CSV transaksi tersedia. **Data tersimpan lokal di perangkat ini
(localStorage) dan belum tersinkron** — proyek Supabase ArNest belum
dibuat, jadi belum ada akun/auth/sinkronisasi. Repository lokal
berbentuk sama dengan skema Supabase (migrasi 000001-000002, RLS +
penanda baseline) supaya nanti tinggal disambungkan. Onboarding
menawarkan angka awal Zennn sebagai isian yang bisa diubah, hanya
masuk setelah tindakan eksplisit; DANA/OVO tetap "belum diisi" sampai
diisi sendiri. File CI ada di `.github/workflows/ci.yml` secara lokal
tetapi belum ter-push karena integrasi GitHub tidak punya izin
workflows.

## Dokumen fondasi

- [PRD.md](PRD.md) — masalah, prinsip produk, fitur MVP, rekap harian,
  keputusan final 16-12-2026.
- [DESIGN.md](DESIGN.md) — token visual Arutha, aturan tampilan angka,
  layar dan navigasi.
- [ARCHITECTURE.md](ARCHITECTURE.md) — stack, bentuk sistem, model
  data, struktur folder, migrasi, impor awal.
- [SECURITY.md](SECURITY.md) — baseline keamanan dan checklist migrasi
  (RLS, penanda baseline).
- [AGENTS.md](AGENTS.md) — aturan kerja agent, termasuk aturan clean
  code yang wajib diikuti.

## Stack (keputusan 16 Desember 2026)

Pola Arutha: Next.js 16.5.2 + TypeScript + Tailwind CSS v4 + Supabase
(Auth + Postgres) + Capacitor untuk Android. Laravel/Rust ditunda
untuk proyek lain.

## Jalan lokal

```bash
pnpm install
pnpm dev
```

Verifikasi: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`.

## Supabase (diisi Zennn sendiri)

1. Buat proyek Supabase baru untuk ArNest.
2. Jalankan migrasi di `supabase/migrations/` (SQL editor atau
   Supabase CLI), lalu cek Advisors: tidak boleh ada peringatan
   tabel publik (RLS aktif di semua tabel).
3. Salin `.env.example` menjadi `.env.local` dan isi
   `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` dari
   dashboard. Nilai asli tidak pernah di-commit atau lewat chat.

Tanpa env itu aplikasi tetap build dan jalan dengan state kosong.

## Android (Capacitor)

Konfigurasi dasar ada di `capacitor.config.ts`
(appId `id.aruthtales.arnest`). Folder `android/` belum di-generate;
saat mulai membangun APK:

```bash
pnpm build
pnpm exec cap add android
```

Versi APK tidak naik dan release tidak terbit tanpa instruksi
eksplisit Zennn (lihat AGENTS.md).
