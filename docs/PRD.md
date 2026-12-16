# ArNest — Product Requirements Document

Status: draft fondasi, 16 Desember 2026. Belum dibangun.
Repo: Aruthtales/ArNest (branch main). Nama: ArNest, dari "nest egg"
(tabungan masa depan), pola Ar- keluarga Aruthtales.

## Masalah

Keuangan pribadi Zennn saat ini dicatat di spreadsheet: saldo awal
Rp1.700.000 tunai, Rp1.000.000 dipisahkan sebagai tabungan,
Rp700.000 uang bebas, dompet Tunai/DANA/OVO. Spreadsheet bekerja,
tapi mencatat dari HP lambat, tidak ada rekap harian otomatis, dan
tidak ada pengingat batas jajan. ArNest adalah kelanjutannya sebagai
aplikasi web + Android, bukan mulai dari nol: data spreadsheet
diimpor.

## Pengguna

Pribadi dulu, skema siap publik (keputusan 16-12-2026): pemakaian
hanya Zennn, tanpa fitur publik, landing, atau moderasi. Sejak awal
setiap tabel memakai user_id + RLS per pengguna, jadi kelak bisa
dibuka multi-pengguna tanpa membongkar skema.

## Prinsip produk

1. Catat dalam hitungan detik. Kalau mencatat terasa berat, aplikasi
   gagal, sebagus apa pun grafiknya.
2. Tabungan adalah alokasi terkunci di dalam dompet, bukan dompet
   terpisah. Uang bebas = total − tabungan, selalu terlihat.
3. Transfer antar dompet bukan pemasukan/pengeluaran. Total uang
   tidak berubah karena top-up.
4. Rekap harian adalah fitur unggulan, bukan laporan sampingan.
5. Angka tidak pernah dikarang. Saldo yang belum diketahui tampil
   sebagai belum diisi, bukan Rp0 yang terlihat pasti.

## Fitur MVP

- CRUD transaksi: pemasukan, pengeluaran, jajan (jenis terpisah),
  dengan tanggal/jam, kategori, keterangan, nominal (rupiah, integer),
  dompet, catatan.
- Dompet: Tunai, DANA, OVO bawaan; bisa tambah dompet sendiri.
  Saldo per dompet selalu live.
- Transfer antar dompet.
- Tabungan: setor/tarik alokasi terkunci per dompet, saldo tabungan
  dan uang bebas di Beranda.
- Kategori bawaan + kategori custom (ikon, warna pastel ala Arutha).
- Beranda: total uang, tabungan vs uang bebas, saldo per dompet,
  pemasukan/pengeluaran/jajan bulan ini, grafik per kategori.
- Rekap harian (di bawah), mingguan, bulanan; kalender pengeluaran.
- Cari dan filter transaksi (tanggal, kategori, dompet, kata kunci).
- Ekspor CSV/Excel dan impor dari spreadsheet keuangan sekarang.
- Auth: login Google saja (Supabase Auth, tanpa email/password),
  sama di web dan Android. Aplikasi tetap bisa dipakai penuh tanpa
  login dan tanpa internet (offline-first di bawah); login hanya
  menambah sinkronisasi + cadangan.

## Rekap harian (fitur unggulan)

- Batas hari: Asia/Jakarta. Lewat 00:00, hari kemarin ditutup dan
  rekapnya tampil sebagai kartu "Rekap Kemarin" di Beranda.
- Isi: total masuk, total keluar, total jajan, saldo awal vs akhir
  hari, rincian per kategori, rincian per dompet, pengeluaran
  terbesar, perbandingan dengan kemarin dan rata-rata 7 hari.
- Notifikasi tidak jam 00:00 (keputusan 16-12-2026): kartu Rekap
  Kemarin tampil saat pertama membuka aplikasi, notifikasi pukul
  06.00 dan jamnya bisa diubah di pengaturan.
- Transaksi backdate tetap boleh; rekap hari itu dihitung ulang dan
  ditandai "diperbarui".
- Streak mencatat harian ala Arutha, tanpa hukuman kalau bolong.
  XP dimensi HARTA dari konsistensi, bukan dari nominal.

## Fase dua (setelah MVP terbukti dipakai)

Urut prioritas usulan: catat kilat 2 ketukan + kalkulator nominal +
template favorit; batas jajan harian (keputusan 16-12-2026: dihitung
otomatis dari uang bebas dibagi sisa hari sampai tanggal pemasukan
berikutnya dari pengaturan; tanggal kosong/lewat memakai fallback
30 hari dengan label jujur di UI; bisa ditimpa manual dan angka
manual yang dipakai); anggaran per
kategori;
target tabungan banyak kantong; transaksi berulang dan pengingat
tagihan; utang/piutang sederhana; lampiran foto struk; PIN/biometrik;
widget Android; tag lintas kategori; split bill.

## Di luar cakupan awal

Sinkron otomatis bank/e-wallet (tidak ada API pribadi resmi DANA/OVO
untuk ini), OCR struk, catat lewat chat bahasa natural, dompet
bersama, investasi, multi-mata-uang, zakat. Laravel/Rust ditunda
untuk proyek lain (keputusan 16-12-2026).

## Keputusan final (16 Desember 2026)

Diputuskan Zennn dan sudah final:

1. Pribadi dulu, skema siap publik: pemakaian hanya Zennn, tanpa
   fitur publik/landing/moderasi; setiap tabel memakai user_id +
   RLS per pengguna sejak awal agar kelak bisa multi-pengguna tanpa
   membongkar skema.
2. Rekap harian dihitung setelah 00.00 Asia/Jakarta, tampil sebagai
   kartu "Rekap Kemarin" saat pertama membuka aplikasi; notifikasi
   pukul 06.00, bisa diubah di pengaturan, bukan tengah malam.
3. Batas jajan dihitung otomatis dari uang bebas dibagi sisa hari
   sampai tanggal pemasukan berikutnya (pengaturan di Lainnya,
   tersimpan di profiles). Tanggal kosong atau sudah lewat memakai
   fallback 30 hari dan UI memberi label jujur bahwa itu fallback,
   bukan menyamarkan asumsi. Zennn bisa menimpa manual dan angka
   manual yang dipakai.
4. Mode tampilan Gelap/Terang/Sistem bisa dipilih di Lainnya
   (bawaan Gelap, tema Arutha); efek glass shining dengan kilau
   ivory tipis; palet satu keluarga indigo-ivory-emas redup di
   kedua mode supaya warna tidak saling tabrakan.
5. Offline-first wajib (16-12-2026 malam): aplikasi bisa dipakai
   penuh tanpa internet. Data lokal di perangkat adalah sumber
   utama saat dipakai; Supabase hanya lapisan sinkronisasi +
   cadangan saat online. Login Google saja, sekali di awal (butuh
   internet), sesi tersimpan sehingga aplikasi terbuka tanpa login
   ulang saat offline. Belum login tidak mengunci aplikasi; data
   lokal yang sudah ada ikut terunggah (klaim) saat pertama masuk
   tanpa duplikasi. Perubahan offline masuk antrean persisten;
   konflik antar perangkat last-write-wins berdasarkan updated_at;
   penghapusan memakai tombstone (deleted_at). Pengaturan ikut
   tersinkron ke profiles. File storage ditunda sampai foto struk.

## Kriteria MVP selesai

- Data spreadsheet terimpor dan totalnya sama persis (tabungan +
  uang bebas = total, per dompet cocok).
- Catat transaksi dari HP selesai di bawah 10 detik untuk kasus umum.
- Rekap kemarin muncul benar setelah pergantian hari Asia/Jakarta,
  termasuk setelah transaksi backdate.
- Web dan Android menampilkan angka yang sama untuk akun yang sama.
- RLS aktif di semua tabel dan terverifikasi (lihat SECURITY.md).
- Catat transaksi, lihat rekap, dan ubah pengaturan tetap bisa
  saat offline; antrean terkirim sendiri saat online kembali.
