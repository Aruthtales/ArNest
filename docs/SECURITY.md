# ArNest — Security

Data keuangan pribadi itu sensitif. Baseline keamanan backend Zennn
berlaku penuh: OWASP Top 10:2025, NIST CSF 2.0 / SP 800-53 /
SP 800-115, OWASP WSTG. Ringkasnya di bawah; versi lengkap baseline
tetap acuan.

## Aturan keras

- RLS aktif di **semua** tabel sejak tabel dibuat, policy per
  pengguna (`user_id = auth.uid()`). Keputusan 16-12-2026: ArNest
  pribadi dulu (hanya Zennn, tanpa fitur publik), tetapi skema
  siap publik — user_id + RLS per pengguna sejak awal, bukan
  ditambahkan belakangan. Pelajaran Arutha 16-12-2026:
  satu tabel tanpa RLS cukup untuk peringatan kritis Supabase bahwa
  data bisa diakses publik. Tidak ada tabel "nanti saja RLS-nya".
- Auth dan otorisasi dicek server-side di setiap operasi terlindungi.
  Validasi client hanya untuk kenyamanan, bukan keamanan.
- Login hanya Google; tidak ada email/password dan tidak ada tabel
  password yang dijaga. Jalur utama GIS: ID token diverifikasi
  server Supabase (`signInWithIdToken`) dengan nonce SHA-256,
  fallback redirect PKCE. Client hanya memegang URL +
  anon/publishable key + Client ID Google (publik, bukan rahasia); `service_role` tidak
  pernah masuk client atau repo. Data lokal offline-first tidak
  menggantikan RLS: setiap baris yang tersinkron tetap tunduk
  policy `user_id = auth.uid()` di server.
- Tidak ada secret di kode, log, atau respons. API key dan token
  dimasukkan Zennn lewat dashboard/secure entry, tidak pernah lewat
  chat biasa.
- Tidak ada analytics pihak ketiga. Data keuangan tidak keluar ke
  layanan lain.
- Ekspor data milik pengguna tersedia kapan saja; hapus akun berarti
  hapus data.
- Error ke pengguna tidak membocorkan detail internal.

## Checklist setiap migrasi / tabel baru

1. RLS diaktifkan di migrasi yang sama dengan pembuatan tabel.
2. Policy select/insert/update/delete per pengguna ditulis eksplisit.
3. Penanda baseline untuk versi migrasi ini ditambahkan, supaya
   test kelengkapan migrasi tetap hijau. Test guard itu tidak boleh
   dilonggarkan, diskip, atau dihapus untuk menghijaukan CI.
4. Setelah deploy: cek Supabase Advisors, pastikan tidak ada
   peringatan tabel publik.
5. Uji akses silang: pengguna A tidak bisa membaca/mengubah data
   pengguna B lewat API langsung (IDOR), bukan cuma lewat UI.

## Checklist rilis

- Dependensi diperbarui, terutama rilis keamanan Next.js.
- CI hijau penuh sebelum merge ke main.
- Tidak ada pengujian intrusif ke production tanpa izin dan scope
  tertulis; uji keamanan di lingkungan dev/staging.
- PIN/biometrik aplikasi (fase dua) adalah lapisan kedua, bukan
  pengganti auth dan RLS.
