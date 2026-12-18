# ArNest

Aplikasi keuangan pribadi web + Android: catat pemasukan, pengeluaran,
dan jajan dalam hitungan detik, dengan dompet Tunai/DANA/OVO, tabungan
sebagai alokasi terkunci, dan rekap harian otomatis setelah pergantian
hari. Nama ArNest dari "nest egg" (tabungan masa depan), keluarga
Aruthtales, tema mengikuti Arutha.

**Status: CRUD MVP offline-first + login Google & sinkronisasi
(16 Desember 2026), redesign total + paket harian (17 Desember
2026).** Paket harian: keterangan pada transfer antar dompet,
tombol Urungkan setelah hapus, template catat kilat sekali ketuk
+ ingatan kategori/dompet terakhir per jenis, dan PWA yang bisa
dipasang di layar utama serta terbuka penuh offline setelah
kunjungan pertama (manifest + service worker; respons
Supabase/Google tidak pernah di-cache). Dompet, kategori, transaksi, transfer antar
dompet, dan tabungan terkunci sudah bisa ditambah/diubah/dihapus;
Beranda dan Rekap hidup dari data nyata (grafik 7 hari, kategori
berpersentase, kalender heatmap); ekspor dan impor CSV transaksi
tersedia. **Aplikasi wajib bisa dipakai penuh tanpa internet**: data
lokal di perangkat adalah sumber utama, Supabase hanya lapisan
sinkronisasi + cadangan saat online. Login hanya Google (Supabase
Auth, tanpa email/password), sekali di awal; sesudahnya sesi
tersimpan dan aplikasi terbuka tanpa login ulang saat offline.
Belum login pun aplikasi bisa dipakai penuh — data lokal yang sudah
ada ikut terunggah (klaim) saat pertama masuk, tanpa duplikasi.
Perubahan saat offline masuk antrean persisten dan terkirim saat
online; konflik antar perangkat diputuskan last-write-wins,
penghapusan memakai tombstone. Pengaturan (mode tampilan, tanggal
pemasukan, override jajan, jam notifikasi) ikut tersinkron ke
`profiles`. File storage belum ditambahkan (menunggu foto struk).
Onboarding menawarkan angka awal Zennn sebagai isian yang bisa
diubah, hanya masuk setelah tindakan eksplisit; DANA/OVO tetap
"belum diisi" sampai diisi sendiri. File CI ada di
`.github/workflows/ci.yml` secara lokal tetapi belum ter-push karena
integrasi GitHub tidak punya izin workflows.

Tanpa env Supabase aplikasi tetap build dan jalan lokal-first persis
seperti sebelumnya, dengan label jujur belum terhubung — tombol login
baru aktif setelah langkah Supabase di bawah selesai.

## Dokumen fondasi

Dokumen fondasi tinggal di folder `docs/` supaya root repo bersih.
Dua pengecualian tetap di root: `README.md` (konvensi GitHub
menampilkannya di halaman repo) dan `AGENTS.md` (konvensi agent
tooling membacanya dari root).

- [docs/PRD.md](docs/PRD.md) — masalah, prinsip produk, fitur MVP,
  rekap harian, keputusan final 16-12-2026.
- [docs/DESIGN.md](docs/DESIGN.md) — token visual Arutha, aturan
  tampilan angka, layar dan navigasi.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — stack, bentuk
  sistem, model data, struktur folder, migrasi, sinkronisasi.
- [docs/SECURITY.md](docs/SECURITY.md) — baseline keamanan dan
  checklist migrasi (RLS, penanda baseline).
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

## Supabase + login Google (diisi Zennn sendiri di dashboard)

Nilai asli (URL, anon/publishable key, Client Secret Google) hanya
diisi Zennn lewat dashboard/secure entry, tidak pernah lewat chat
atau di-commit. `service_role` tidak boleh masuk client/repo.

1. **Buat proyek Supabase** baru khusus ArNest (jangan gabung proyek
   Arutha). Catat Project URL dan anon/publishable key dari
   Project Settings → API.
2. **Jalankan migrasi** `supabase/migrations/000001` sampai `000004`
   berurutan (SQL Editor: tempel isi file satu per satu, atau
   Supabase CLI `supabase db push`). Migrasi 000004 menambah
   `transfers.keterangan` dan tabel `templates` (RLS per pengguna);
   sebelum migrasi itu dijalankan aplikasi tetap jalan dan data
   utama tetap tersinkron — keterangan transfer dan template
   tertunda aman di antrean perangkat sampai migrasi selesai.
   Lalu cek Advisors: tidak boleh ada peringatan tabel publik
   (RLS aktif di semua tabel).
3. **Buat OAuth client Google** di Google Cloud Console → APIs &
   Services → Credentials → Create OAuth client ID → Web
   application. Authorized redirect URI isi callback Supabase:
   `https://<project-ref>.supabase.co/auth/v1/callback`
   (project-ref dari Project URL langkah 1; Supabase juga
   menampilkannya di Authentication → Providers → Google).
   Salin Client ID + Client Secret.
4. **Aktifkan provider Google** di Supabase → Authentication →
   Providers → Google: tempel Client ID + Client Secret, simpan.
   Email/password tidak perlu diaktifkan.
5. **Daftarkan redirect URL aplikasi** di Supabase → Authentication
   → URL Configuration:
   - Site URL: `https://arnest.aruthtales.my.id`
   - Redirect URLs:
     - `https://arnest.aruthtales.my.id/auth/callback`
     - `https://arnest-nine.vercel.app/auth/callback`
     - `http://localhost:3000/auth/callback`
6. **Isi env**:
   - Vercel → proyek `arnest` → Settings → Environment Variables
     (Production): `NEXT_PUBLIC_SUPABASE_URL`,
     `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan
     `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (Client ID langkah 3; publik,
     bukan rahasia — dipakai login GIS langsung dari domain
     ArNest supaya layar Google tidak menampilkan supabase.co;
     kosong berarti fallback redirect Supabase), lalu redeploy.
     Pastikan domain aplikasi terdaftar sebagai Authorized
     JavaScript origin di OAuth client Google.
   - Lokal: salin `.env.example` menjadi `.env.local` dan isi dua
     variabel yang sama.
7. Buka aplikasi → Lainnya → **Lanjutkan dengan Google**. Sinkron
   pertama mengklaim data lokal yang sudah ada ke akun; statusnya
   terlihat di kartu Akun & sinkronisasi.

## Android (Capacitor)

Folder `android/` sudah di-generate (appId `id.aruthtales.arnest`,
versi 1.0-uji / versionCode 1). APK membungkus ekspor statis penuh
(`pnpm build:native` -> `out/`) sehingga aplikasi terbuka dan
berfungsi tanpa internet dari bundle lokal, bukan WebView menunjuk
server. Data lokal tetap sumber utama; sinkron Supabase berjalan
saat online setelah login Google native (Credential Manager lewat
`@capgo/capacitor-social-login`, ID token diverifikasi Supabase).
Notifikasi lokal rekap kemarin dijadwalkan jam pengaturan (bawaan
06.00). Keadaan lokal dicerminkan ke Preferences native sebagai
cadangan bila localStorage WebView dibersihkan.

Bangun lokal (butuh JDK 21 + Android SDK 37):

```bash
pnpm install
pnpm build:native   # .env.local berisi NEXT_PUBLIC_* publik
npx cap sync android
cd android && ./gradlew assembleDebug
```

Login Google native butuh klien OAuth **Android** di Google Cloud
(package `id.aruthtales.arnest` + SHA-1 keystore penandatangan)
selain klien Web yang sudah ada sebagai `webClientId`.

Signing rilis: secret GitHub Actions `ANDROID_KEYSTORE_BASE64`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`,
`ANDROID_KEY_PASSWORD` (dimasukkan pemilik repo sendiri; lihat
`.github/workflows/android-apk.yml`). Tanpa secret itu workflow
menghasilkan APK debug-signed untuk uji. Ganti tanda tangan =
SHA-1 berubah dan aplikasi lama harus di-uninstall dulu sebelum
pasang yang baru (data lokal ikut hilang; data tersinkron kembali
setelah login).

Versi APK tidak naik dan release tidak terbit tanpa instruksi
eksplisit Zennn (lihat AGENTS.md).
