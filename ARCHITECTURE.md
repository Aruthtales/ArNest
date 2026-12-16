# ArNest — Architecture

Keputusan stack (16 Desember 2026): pola Arutha.
Next.js versi stabil terbaru saat scaffold dimulai (per 16-12-2026:
16.5.2, rilis keamanan Desember — jangan menyalin versi lama Arutha),
TypeScript, Tailwind CSS v4, Supabase (Auth + Postgres), Capacitor
untuk Android. Laravel/Rust ditunda untuk proyek lain.

## Bentuk sistem

- Web: Next.js, deploy mengikuti pola Arutha (Vercel).
- Android: Capacitor membungkus web yang sama, APK lewat GitHub
  Actions, update lewat GitHub Release. Aturan Arutha berlaku:
  versi APK tidak naik dan release tidak terbit tanpa instruksi
  eksplisit Zennn; perbaikan diuji di web dulu.
- Data: Supabase Postgres. Web dan Android membaca sumber yang sama,
  jadi angka selalu sama.
- Zona waktu bisnis: Asia/Jakarta untuk batas hari rekap, disimpan
  eksplisit di server, tidak mengandalkan zona waktu perangkat.
- Pribadi dulu, skema siap publik (keputusan 16-12-2026): hanya
  Zennn yang memakai, tanpa fitur publik/landing/moderasi, tetapi
  setiap tabel sejak awal punya user_id + RLS per pengguna.
- Rekap dihitung setelah 00.00 Asia/Jakarta; kartu Rekap Kemarin
  tampil saat pertama membuka aplikasi dan notifikasi dijadwalkan
  pukul 06.00 (bisa diubah di pengaturan), bukan tengah malam.
- Batas jajan dihitung di domain dari uang bebas dibagi sisa hari
  sampai tanggal pemasukan berikutnya
  (`profiles.tanggal_pemasukan_berikutnya`, migrasi 000002);
  tanggal kosong/tidak valid/sudah lewat memakai fallback 30 hari
  dan domain mengembalikan sumber hitungan supaya UI memberi label
  jujur. Override manual Zennn menang atas hitungan otomatis.
- Mode tampilan (`profiles.mode_tampilan`: gelap/terang/sistem,
  bawaan gelap) dipilih di Lainnya. Token warna kedua mode satu
  keluarga indigo-ivory-emas; sebelum auth terhubung pilihan
  tersimpan lokal di perangkat.

## Model data (garis besar)

- `wallets` — dompet (Tunai, DANA, OVO, custom), milik pengguna.
- `categories` — kategori bawaan dan custom, per jenis transaksi.
- `transactions` — jenis (masuk/keluar/jajan), nominal integer
  rupiah, dompet, kategori, keterangan, waktu kejadian, waktu catat.
- `transfers` — pindah antar dompet; bukan transaksi masuk/keluar.
- `savings_allocations` — setor/tarik alokasi tabungan per dompet.
- `daily_recaps` — hasil tutup hari per tanggal Asia/Jakarta,
  dihitung ulang bila ada transaksi backdate (ditandai diperbarui).

Semua tabel di atas memakai user_id dan RLS per pengguna sejak
migrasi pertama (pribadi dulu, skema siap publik).

Aturan turunan, jangan disimpan dobel tanpa alasan: saldo dompet,
total tabungan, dan uang bebas dihitung dari catatan di atas.
Nominal uang selalu integer rupiah; tidak ada float untuk uang.

## Struktur folder (selaras aturan clean code di AGENTS.md)

Pengelompokan per fitur/domain, arah dependensi satu arah:
route/halaman → fitur → layanan domain → akses data.

```
src/
  app/                  # route Next.js saja: halaman tipis yang
                        # merender fitur, tanpa aturan bisnis
  features/
    transaksi/          # CRUD masuk/keluar/jajan, form catat kilat
    dompet/             # dompet + transfer antar dompet
    tabungan/           # alokasi terkunci, setor/tarik
    rekap/              # rekap harian/mingguan/bulanan, kalender
    kategori/
    pengaturan/         # mode tampilan, batas jajan, notifikasi
  domain/               # aturan keuangan murni, bisa diuji tanpa UI:
                        # saldo, uang bebas, tutup hari Asia/Jakarta
  data/                 # akses Supabase: query dan pemetaan baris,
                        # tanpa aturan bisnis
  shared/               # dipakai 2+ fitur, tidak mengimpor fitur:
                        # format rupiah, komponen UI dasar, token tema
supabase/
  migrations/           # migrasi berurutan + penanda baseline
```

- Fitur hanya diimpor lewat `index.ts` publiknya; file internal fitur
  lain tidak diimpor langsung.
- `domain/` tidak mengimpor React, Next.js, atau Supabase. Kalau
  aturan keuangan butuh data, data diteruskan sebagai argumen.
- Folder kosong tidak dibuat "untuk nanti"; folder lahir bersama
  kode pertamanya.

## Migrasi

- Setiap migrasi wajib: RLS aktif untuk tabel baru di migrasi yang
  sama, policy per pengguna, dan penanda baseline untuk versi
  migrasi itu. Test guard kelengkapan migrasi tidak boleh
  dilonggarkan. Pelajaran 16-12-2026 di Arutha: migrasi RLS tanpa
  penanda baseline membuat CI Backend merah walau production aman —
  checklist migrasi ada di AGENTS.md dan SECURITY.md.
- Migrasi berjalan otomatis saat startup mengikuti pola perbaikan
  Arutha, dan kegagalannya harus terlihat di log, bukan diam.

## Impor awal

Impor spreadsheet keuangan sekarang (Transaksi, Tabungan, Transfer
Dompet) sebagai data awal, lalu verifikasi: total per dompet,
tabungan Rp1.000.000, uang bebas Rp700.000 pada snapshot awal.
Saldo DANA/OVO yang belum dinyatakan Zennn tidak diimpor sebagai
kepastian Rp0.
