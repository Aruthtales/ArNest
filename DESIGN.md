# ArNest — Design

Tema mengikuti Arutha. ArNest diposisikan sebagai rumahnya dimensi
HARTA dari Lima Dimensi Arutha (JIWA, RAGA, HARTA, ILMU, KARMA).

## Token visual (dari Arutha)

- Canvas: indigo `#14122a`
- Panel: matte glass (transparan, blur halus, tanpa glow berlebihan)
- Aksen: muted gold `#c6a463`
- Teks: ivory
- Warna kategori: pastel muted, konsisten dengan warna dimensi Arutha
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
   (fase dua; dihitung otomatis dari uang bebas, bisa ditimpa
   manual dan angka manual yang tampil).
2. **Transaksi** — daftar dikelompokkan per hari, cari/filter,
   tombol tambah melayang. Form tambah: nominal besar di atas,
   jenis (masuk/keluar/jajan), kategori, dompet, keterangan.
3. **Rekap** — harian/mingguan/bulanan, kalender pengeluaran,
   grafik per kategori.
4. **Tabungan** — alokasi terkunci per dompet, setor/tarik,
   target kantong (fase dua).
5. **Lainnya** — kategori, anggaran, tagihan, ekspor/impor,
   pengaturan (termasuk jam notifikasi rekap dan override manual
   batas jajan), PIN (fase dua).

## Responsif

- HP dulu: padat, banyak informasi terlihat tanpa scroll panjang,
  seperti arah Codex Arutha di HP.
- Desktop: panel melebar, bukan sekadar HP yang direntangkan.
- Terang/gelap: tema dasar gelap indigo; mode terang hanya kalau
  token Arutha mendukungnya tanpa mengorbankan identitas.
- Sentuhan khas secukupnya: insight harian singkat gaya Soul Arbiter
  di kartu rekap (satu-dua kalimat, dari data asli), badge streak.
  Jangan sampai terasa seperti game yang menutupi fungsi keuangan.
