# ArNest — Design

Tema mengikuti Arutha. ArNest diposisikan sebagai rumahnya dimensi
HARTA dari Lima Dimensi Arutha (JIWA, RAGA, HARTA, ILMU, KARMA).

## Token visual (dari Arutha)

- Canvas: indigo `#14122a` (mode gelap, bawaan)
- Panel: kaca cair (bahasa Liquid Glass Apple, orisinal) — tembus
  cahaya dengan blur+saturasi latar, highlight specular tepi atas,
  tepi kaca tipis, bayangan lembut; elemen melayang (navbar, FAB,
  toast, sheet) lebih jernih. Tanpa glow neon, tanpa aset Apple.
  Isi bottom sheet digulir lewat .isi-lembar (overflow .kartu-kaca
  mengalahkan utility Tailwind — jangan kembalikan scroll ke wadah
  luar sheet)
- Aksen: muted gold `#c6a463` (gelap) / `#8a6d35` (terang, demi kontras)
- Teks: ivory di mode gelap, indigo tua di mode terang
- Mode terang: kanvas ivory hangat `#f6f1e5` dengan indigo dan emas
  yang sama; mode Sistem mengikuti perangkat
- Warna tidak boleh saling tabrakan: satu keluarga
  indigo-ivory-emas redup di kedua mode; warna kategori pastel
  muted yang cukup dalam untuk terbaca di gelap maupun terang,
  konsisten dengan warna dimensi Arutha
- Latar: starfield canvas halus, tidak mengganggu keterbacaan angka
- Tipografi dan radius mengikuti Arutha; angka memakai tabular figures
  supaya kolom nominal rata

## Aturan tampilan angka

- Rupiah selalu format Indonesia: `Rp1.700.000`, tanpa desimal.
- Tabungan dan uang bebas selalu tampil berpasangan; jangan pernah
  menampilkan total saja seolah semuanya bebas dipakai.
- Saldo dompet yang belum diisi tampil "belum diisi", bukan Rp0.
- Pemasukan, pengeluaran, dan jajan dibedakan warna dan label;
  jajan bukan sekadar pengeluaran biasa.
- Animasi tidak boleh menyembunyikan konten. Kalau animasi gagal,
  konten tetap terlihat.

## Layar (bottom nav 5 tab)

1. **Beranda** — total, tabungan vs uang bebas, saldo per dompet,
   kartu Rekap Kemarin (tampil saat pertama membuka aplikasi;
   notifikasi pukul 06.00, bisa diubah), batas jajan hari ini
   dengan label sumbernya (manual / otomatis sampai tanggal
   pemasukan / fallback 30 hari karena tanggal belum diisi).
2. **Transaksi** — daftar dikelompokkan per hari, cari/filter,
   tombol tambah melayang. Form tambah: nominal besar di atas,
   jenis (masuk/keluar/jajan), kategori, dompet, keterangan.
3. **Rekap** — harian/mingguan/bulanan, kalender pengeluaran,
   grafik per kategori.
4. **Tabungan** — alokasi terkunci per dompet, setor/tarik,
   target kantong (fase dua).
5. **Lainnya** — mode tampilan (Gelap/Terang/Sistem), kategori,
   anggaran, tagihan, ekspor/impor, pengaturan (jam notifikasi
   rekap, tanggal pemasukan berikutnya, override manual batas
   jajan), PIN (fase dua).

## Responsif

- HP dulu: padat, banyak informasi terlihat tanpa scroll panjang,
  seperti arah Codex Arutha di HP.
- Desktop: panel melebar, bukan sekadar HP yang direntangkan.
- Terang/gelap: mode tampilan Gelap (bawaan) / Terang / Sistem di
  Lainnya. Kedua mode memakai keluarga warna yang sama supaya
  identitas Arutha tidak hilang dan warna tidak tabrakan.
- Sentuhan khas secukupnya: insight harian singkat gaya Soul Arbiter
  di kartu rekap (satu-dua kalimat, dari data asli), badge streak.
  Jangan sampai terasa seperti game yang menutupi fungsi keuangan.

## Sistem visual hasil redesign (17 Desember 2026)

Zennn menilai tampilan awal sangat buruk; seluruh layar dirapikan
dengan prinsip tata letak aplikasi keuangan open-source populer
(Cashew, Ivy Wallet, Actual Budget) — hanya prinsipnya, tanpa
menyalin aset, ikon, atau kode mereka:

- **Hero saldo** (Cashew/Ivy): satu angka total besar sebagai
  jangkar, bilah komposisi tabungan vs uang bebas, dua kartu
  pendukung terkunci/bebas. Angka tabular, hierarki tegas.
- **Aksi catat cepat + FAB** (Ivy/Cashew): tiga tombol jenis di
  Beranda dan tombol tambah melayang; form bottom sheet dengan
  nominal besar di atas, kategori dan dompet sebagai chip ketuk.
- **Daftar berkelompok tanggal** (Actual/Ivy): kepala kelompok
  dengan neto harian, avatar ikon kategori bertint warna,
  nominal berwarna semantik, ketuk baris untuk ubah.
- **Ringkasan arus** masuk/keluar/jajan sebagai ubin statistik;
  grafik batang 7 hari satu aksen emas dengan garis bantu;
  kategori berikon + bilah persentase; kalender heatmap berlegenda.
- **Navigasi pil melayang** ikon + label, tab aktif emas; desktop
  memakai grid dua kolom dengan lebar konten masuk akal, bukan
  kolom ponsel yang direntangkan.
- **Ikon garis** digambar sendiri (stroke seragam), tanpa emoji.
  Radius besar konsisten, spacing lega, target sentuh ≥44px.
- **Aksen semantik muted** satu keluarga: masuk sage, keluar
  terakota redup, jajan rose redup, bahaya terakota — harmonis
  dengan indigo-ivory-emas di mode gelap maupun terang, tidak
  neon dan tidak saling tabrakan.
- **Konfirmasi hapus/keluar** memakai modal kustom tema ArNest
  (Batal + Hapus jelas), tidak pernah dialog bawaan browser
  (`window.confirm`/`alert`) yang bisa terbatalkan otomatis.
- Toast ringkas setelah simpan/hapus; keadaan kosong berikon
  sarang dengan ajakan yang jelas.
- Paket harian (17 Desember 2026): toast hapus membawa tombol
  **Urungkan** (tinggal ±6,5 detik); kartu **Catat kilat** di
  Beranda dan baris template di form catat untuk sekali ketuk
  tercatat (mulai kosong, tanpa contoh karangan); form mengingat
  kategori + dompet terakhir per jenis; transfer menampilkan
  keterangan sebagai judul baris bila diisi; kartu **Pasang
  aplikasi** di Lainnya dan pemberitahuan versi baru PWA yang
  bisa ditutup.
