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
- Data: offline-first (keputusan 16-12-2026 malam). Data lokal di
  perangkat adalah sumber utama saat dipakai — aplikasi bisa dipakai
  penuh tanpa internet dan tanpa login. Supabase Postgres adalah
  lapisan sinkronisasi + cadangan saat online; web dan Android
  bertemu di data akun yang sama.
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
  keluarga indigo-ivory-emas; pilihan tersimpan lokal dengan cap
  waktu dan tersinkron ke profiles bila sudah masuk akun.
- Auth: login Google saja, tanpa email/password. Jalur utama GIS
  (Google Identity Services) langsung dari domain ArNest: ID token
  + nonce diverifikasi Supabase (`signInWithIdToken`), jadi layar
  pilih akun Google menampilkan nama aplikasi, bukan domain
  callback supabase.co. Client ID publik dari env
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; kosong/GIS gagal = fallback
  redirect Supabase Auth (PKCE, callback `/auth/callback`). Sesi persisten di
  perangkat; login hanya sekali di awal. Tanpa env Supabase
  aplikasi jalan lokal-first dengan label jujur belum terhubung.

## Sinkronisasi offline-first

- Setiap perubahan CRUD diberi cap `diperbaruiPada` dan masuk
  antrean persisten (outbox) di perangkat; terkirim saat online dan
  sudah login, tanpa menunggu tindakan pengguna.
- Klaim pertama: id lokal non-UUID (dompet/kategori bawaan) ditulis
  ulang menjadi UUID deterministik yang sama di perangkat mana pun,
  lalu seluruh data lokal masuk antrean — data sebelum login tidak
  hilang dan tidak dobel.
- Push menghormati urutan foreign key (dompet/kategori dulu), pull
  menarik baris milik pengguna lalu menggabungkan per baris:
  last-write-wins berdasarkan `updated_at` (migrasi 000003).
- Penghapusan adalah tombstone (`deleted_at`), bukan hapus baris,
  supaya salinan lama perangkat lain tidak menghidupkannya lagi.
- `profiles` ikut tersinkron: mode tampilan, tanggal pemasukan,
  override jajan, jam notifikasi. `daily_recaps` tidak disinkronkan
  (turunan, dihitung lokal). File storage belum ada.
- Mesinnya murni dan teruji di `src/data/sinkronisasi.ts` +
  `pemetaan-sinkron.ts`; IO di `antrean-sinkron.ts` +
  `sinkron-supabase.ts`; UI akun/status di `features/akun/`.
- Urungkan hapus memulihkan catatan dengan id yang sama; cap
  perubahan membatalkan tombstone dan mengantrekan upsert ulang,
  jadi pemulihan tidak menduplikasi dan tidak dihapus lagi oleh
  salinan server.
- Skema server yang belum dimigrasi tidak merusak sinkronisasi:
  entri yang butuh kolom/tabel baru (migrasi 000004) dikirim tanpa
  kolom baru bila bisa, sisanya tertunda di antrean dengan pesan
  jujur sampai migrasi dijalankan.
- PWA: manifest (`src/app/manifest.ts`) + service worker
  (`public/sw.js`) meng-cache app shell dan aset statis
  (navigasi network-first jatuh ke cache, aset cache-first);
  hanya GET same-origin — respons Supabase/Google/auth tidak
  pernah di-cache. Versi baru menunggu persetujuan pengguna
  (pemberitahuan "Muat ulang"), cache lama dibuang saat aktivasi.
  Prompt pasang sopan di Lainnya, tanpa banner mengganggu.

## Model data (garis besar)

- `wallets` — dompet (Tunai, DANA, OVO, custom), milik pengguna.
- `categories` — kategori bawaan dan custom, per jenis transaksi.
- `transactions` — jenis (masuk/keluar/jajan), nominal integer
  rupiah, dompet, kategori, keterangan, waktu kejadian, waktu catat.
- `transfers` — pindah antar dompet; bukan transaksi masuk/keluar;
  keterangan opsional (migrasi 000004, mis. "Isi DANA"), ikut CSV
  dan sinkronisasi.
- `templates` — template catat kilat (jenis, nominal, dompet,
  kategori, keterangan), sekali ketuk menjadi transaksi hari ini;
  tersinkron seperti entitas lain (migrasi 000004, RLS per
  pengguna). Form catat juga mengingat kategori + dompet terakhir
  per jenis dari transaksi paling baru.
- `savings_allocations` — setor/tarik alokasi tabungan per dompet.
- `daily_recaps` — hasil tutup hari per tanggal Asia/Jakarta,
  dihitung ulang bila ada transaksi backdate (ditandai diperbarui).

Semua tabel di atas memakai user_id dan RLS per pengguna sejak
migrasi pertama (pribadi dulu, skema siap publik).

Aturan turunan, jangan disimpan dobel tanpa alasan: saldo dompet,
total tabungan, dan uang bebas dihitung dari catatan di atas.
Nominal uang selalu integer rupiah; tidak ada float untuk uang.

## Struktur folder (selaras aturan clean code di ../AGENTS.md)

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
    akun/               # login Google, status sinkronisasi
    template/           # template catat kilat sekali ketuk
    pwa/                # service worker, pasang aplikasi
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
  checklist migrasi ada di ../AGENTS.md dan SECURITY.md.
- Migrasi berjalan otomatis saat startup mengikuti pola perbaikan
  Arutha, dan kegagalannya harus terlihat di log, bukan diam.

## Impor awal

Impor spreadsheet keuangan sekarang (Transaksi, Tabungan, Transfer
Dompet) sebagai data awal, lalu verifikasi: total per dompet,
tabungan Rp1.000.000, uang bebas Rp700.000 pada snapshot awal.
Saldo DANA/OVO yang belum dinyatakan Zennn tidak diimpor sebagai
kepastian Rp0.
