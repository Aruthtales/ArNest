# ArNest — Agent Rules

Aturan kerja untuk agent (V dan lainnya) di repo Aruthtales/ArNest.

## Urutan kerja

1. Baca docs/PRD.md, docs/DESIGN.md, docs/ARCHITECTURE.md,
   docs/SECURITY.md sebelum
   mengubah apa pun. Dokumen fondasi dimatangkan dulu sebelum kode.
2. Preview/draft dulu. Tidak push, merge, rilis, atau mengubah yang
   terlihat publik tanpa go-ahead eksplisit Zennn untuk item itu.
   Delegasi eksplisit ("langsung kerjakan", "langsung push ke main")
   mencakup tepat scope yang disebut.
3. Perubahan terkecil yang benar. Ikuti pola Arutha yang sudah
   terbukti sebelum memperkenalkan pola baru.
4. Verifikasi hasil, bukan niat: typecheck, lint, build, test, dan
   CI hijau sebelum menyatakan selesai. Bedakan yang terverifikasi
   dari yang belum.

## Aturan produk yang tidak boleh dilanggar diam-diam

- Tabungan adalah alokasi di dalam dompet; uang bebas = total −
  tabungan. Transfer antar dompet bukan pemasukan/pengeluaran.
- Nominal uang integer rupiah. Batas hari rekap Asia/Jakarta.
- Angka yang belum diketahui tidak dikarang: saldo DANA/OVO hanya
  diisi dari pernyataan Zennn.
- Keputusan final 16-12-2026: pribadi dulu tapi skema siap publik
  (user_id + RLS per pengguna di setiap tabel, tanpa fitur publik);
  rekap dihitung setelah 00.00 Asia/Jakarta, kartu saat pertama
  membuka aplikasi, notifikasi 06.00 bisa diubah; batas jajan
  otomatis dari uang bebas dibagi sisa hari sampai tanggal
  pemasukan berikutnya (kosong/lewat = fallback 30 hari berlabel
  jujur), override manual Zennn yang dipakai; mode tampilan
  Gelap/Terang/Sistem, glass shining, dan palet satu keluarga
  indigo-ivory-emas — warna tidak boleh saling tabrakan.
- Offline-first wajib (16-12-2026 malam): aplikasi bisa dipakai
  penuh tanpa internet dan tanpa login; data lokal sumber utama,
  Supabase hanya sinkronisasi + cadangan saat online. Login Google
  saja (Supabase Auth, tanpa email/password); file storage ditunda
  sampai foto struk. Dokumen fondasi tinggal di `docs/`; hanya
  README.md (konvensi GitHub) dan AGENTS.md (konvensi agent
  tooling) yang tetap di root.
- Versi APK tidak naik dan release Android tidak terbit tanpa
  instruksi eksplisit; perbaikan diuji di web dulu, APK tidak
  dikirim lewat chat.

## Clean code (wajib, bisa dicek)

Aturan ini konkret supaya bisa diverifikasi di review, bukan sekadar
"kode rapi". Struktur folder yang dirujuk ada di docs/ARCHITECTURE.md.

### Penamaan dan fungsi

- Nama variabel, fungsi, dan file menjelaskan maksudnya tanpa perlu
  komentar tambahan. Fungsi memakai pola kata kerja + objek
  (`hitungUangBebas`, `simpanTransaksi`), boolean diawali
  `is/has/should` atau padanan Indonesianya yang jelas.
- Satu fungsi satu tanggung jawab. Fungsi yang mencampur validasi,
  aturan bisnis, dan query database harus dipecah.
- Nilai ajaib (magic number/string) yang dipakai di dua tempat atau
  maknanya tidak jelas menjadi konstanta bernama di satu tempat.

### Struktur dan batas modul

- Kode dikelompokkan per fitur/domain (`features/transaksi/`,
  `features/dompet/`, `features/tabungan/`, `features/rekap/`), bukan
  per jenis file yang menumpuk semua komponen jadi satu folder raksasa.
- Arah dependensi satu arah: route/halaman → fitur → layanan domain →
  akses data. Lapisan bawah tidak mengimpor lapisan atas.
- Fitur lain hanya diimpor lewat pintu masuk publik fitur itu
  (`index.ts`), tidak mengintip file internalnya. `shared/` tidak
  mengimpor dari fitur mana pun; kode masuk `shared/` hanya bila
  dipakai dua fitur atau lebih dan tidak tahu apa-apa soal fitur.
- Komponen UI tidak berisi aturan bisnis atau query. Aturan keuangan
  (uang bebas, saldo, rekap) hidup di layanan domain yang bisa diuji
  tanpa UI.
- File yang mencampur banyak tanggung jawab dipecah. Patokan kasar:
  file di atas ±300 baris adalah sinyal untuk memeriksa, bukan vonis —
  file yang kohesif boleh tetap utuh.

### Duplikasi dan kode mati

- Logika yang sama tidak ditulis dua kali; ekstrak ke satu tempat
  dengan nama yang jelas. Wrapper satu baris yang hanya meneruskan
  panggilan tidak dibuat.
- Kode mati hanya dibuang bila terbukti: tidak ada referensi di repo
  (termasuk konfigurasi, CI, dan string), bukan dipakai lewat konvensi
  framework (file-based routing Next.js, migrasi, seed), bukan API
  publik, dan alat/compiler setuju. Ragu = dipertahankan dan dilaporkan.
- Kode hasil generate tidak diedit tangan; ubah sumbernya lalu
  generate ulang dengan perintah proyek.

### Refactor

- Refactor tidak mengubah perilaku: respons API, nama route, skema
  database, validasi, otorisasi, dan penanganan error adalah kontrak.
  Perbaikan bug dan fitur baru tidak dicampur ke commit refactor.
- Pindah/rename file dulu tanpa mengubah isi, perbarui import, baru
  ekstrak atau pecah di langkah terpisah. Urutan panggilan dan
  propagasi error dipertahankan.
- Konvensi yang sudah ada di proyek menang atas selera pribadi.
  Struktur paling sederhana yang cukup; tidak menambah lapisan
  (controller-service-repository, Clean Architecture, interface)
  yang belum dibutuhkan proyek sekecil ini.
- Komentar menjelaskan **kenapa**, bukan **apa** yang sudah jelas dari
  kode. Komentar usang diperbarui atau dihapus bersama kodenya.

### Verifikasi sebelum push

- Jalankan yang tersedia, termurah dulu: typecheck → lint → build →
  test. Laporkan status apa adanya (lulus / gagal / tidak dijalankan
  beserta alasan); tidak mengklaim hijau untuk cek yang tidak jalan.
- Test yang gagal setelah refactor berarti kodenya yang diperbaiki,
  bukan test-nya yang dilonggarkan, diskip, atau dihapus. Ini berlaku
  khusus untuk test guard migrasi (lihat docs/SECURITY.md).
- Linter/formatter hanya dijalankan pada file yang disentuh, tidak
  auto-fix seluruh repo.

## Keamanan

Baseline keamanan backend Zennn berlaku otomatis (OWASP Top
10:2025, NIST CSF 2.0 / SP 800-53 / SP 800-115, WSTG). Setiap
migrasi mengikuti checklist di docs/SECURITY.md, termasuk RLS di tabel
baru dan penanda baseline versi. Secret dimasukkan Zennn lewat
dashboard/secure entry, tidak pernah lewat chat, kode, atau log.

## GitHub

Kontribusi tampil sebagai Zenixu, bukan identitas bot. Komentar dan
approval GitHub menunggu approval tap Zennn. Jangan approve PR yang
belum selesai atau acceptance criteria issue-nya belum terpenuhi.
