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

Satu pengguna dulu: Zennn. Keputusan terbuka: apakah sejak awal
disiapkan multi-pengguna publik, atau pribadi saja. Rekomendasi V:
skema data multi-pengguna sejak awal (user_id + RLS), fitur publik
tidak dibuka sampai diputuskan.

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
- Auth: login yang sama di web dan Android, data tersinkron.

## Rekap harian (fitur unggulan)

- Batas hari: Asia/Jakarta. Lewat 00:00, hari kemarin ditutup dan
  rekapnya tampil sebagai kartu "Rekap Kemarin" di Beranda.
- Isi: total masuk, total keluar, total jajan, saldo awal vs akhir
  hari, rincian per kategori, rincian per dompet, pengeluaran
  terbesar, perbandingan dengan kemarin dan rata-rata 7 hari.
- Notifikasi tidak jam 00:00. Usulan: 06.00 pagi atau saat pertama
  membuka aplikasi. Keputusan terbuka (jam berapa).
- Transaksi backdate tetap boleh; rekap hari itu dihitung ulang dan
  ditandai "diperbarui".
- Streak mencatat harian ala Arutha, tanpa hukuman kalau bolong.
  XP dimensi HARTA dari konsistensi, bukan dari nominal.

## Fase dua (setelah MVP terbukti dipakai)

Urut prioritas usulan: catat kilat 2 ketukan + kalkulator nominal +
template favorit; batas aman jajan harian (dihitung dari uang bebas,
atau target tetap — keputusan terbuka); anggaran per kategori;
target tabungan banyak kantong; transaksi berulang dan pengingat
tagihan; utang/piutang sederhana; lampiran foto struk; PIN/biometrik;
widget Android; offline-first; tag lintas kategori; split bill.

## Di luar cakupan awal

Sinkron otomatis bank/e-wallet (tidak ada API pribadi resmi DANA/OVO
untuk ini), OCR struk, catat lewat chat bahasa natural, dompet
bersama, investasi, multi-mata-uang, zakat. Laravel/Rust ditunda
untuk proyek lain (keputusan 16-12-2026).

## Keputusan yang masih terbuka

Belum diputuskan Zennn; dokumen ini tidak menganggapnya final:

1. Pribadi saja, atau sejak awal siap publik/multi-pengguna?
   (Rekomendasi V di bagian Pengguna, belum jadi keputusan.)
2. Jam notifikasi rekap harian: usulan 06.00 pagi atau saat pertama
   membuka aplikasi, bukan 00:00.
3. Batas jajan harian: target tetap yang diisi Zennn, atau dihitung
   otomatis dari uang bebas (batas aman).

## Kriteria MVP selesai

- Data spreadsheet terimpor dan totalnya sama persis (tabungan +
  uang bebas = total, per dompet cocok).
- Catat transaksi dari HP selesai di bawah 10 detik untuk kasus umum.
- Rekap kemarin muncul benar setelah pergantian hari Asia/Jakarta,
  termasuk setelah transaksi backdate.
- Web dan Android menampilkan angka yang sama untuk akun yang sama.
- RLS aktif di semua tabel dan terverifikasi (lihat SECURITY.md).
