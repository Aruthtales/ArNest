# ArNest

Aplikasi keuangan pribadi web + Android: catat pemasukan, pengeluaran,
dan jajan dalam hitungan detik, dengan dompet Tunai/DANA/OVO, tabungan
sebagai alokasi terkunci, dan rekap harian otomatis setelah pergantian
hari. Nama ArNest dari "nest egg" (tabungan masa depan), keluarga
Aruthtales, tema mengikuti Arutha.

**Status: tahap rancangan.** Belum ada kode aplikasi. Dokumen fondasi
di bawah dimatangkan dulu sebelum scaffold dimulai.

## Dokumen fondasi

- [PRD.md](PRD.md) — masalah, prinsip produk, fitur MVP, rekap harian,
  keputusan yang masih terbuka.
- [DESIGN.md](DESIGN.md) — token visual Arutha, aturan tampilan angka,
  layar dan navigasi.
- [ARCHITECTURE.md](ARCHITECTURE.md) — stack, bentuk sistem, model
  data, struktur folder, migrasi, impor awal.
- [SECURITY.md](SECURITY.md) — baseline keamanan dan checklist migrasi
  (RLS, penanda baseline).
- [AGENTS.md](AGENTS.md) — aturan kerja agent, termasuk aturan clean
  code yang wajib diikuti.

## Stack (keputusan 16 Desember 2026)

Pola Arutha: Next.js versi stabil terbaru (16.5.2 per 16-12-2026) +
TypeScript + Tailwind CSS v4 + Supabase (Auth + Postgres) + Capacitor
untuk Android. Laravel/Rust ditunda untuk proyek lain.
