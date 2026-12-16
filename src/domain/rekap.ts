import type { Transaksi } from "./tipe";

// Batas hari bisnis selalu Asia/Jakarta, tidak mengandalkan zona
// waktu perangkat (lihat docs/ARCHITECTURE.md).
export const ZONA_WAKTU_BISNIS = "Asia/Jakarta";

const formatTanggalJakarta = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_WAKTU_BISNIS,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Mengembalikan tanggal kalender Asia/Jakarta sebagai "YYYY-MM-DD".
export function tanggalJakarta(waktu: Date): string {
  return formatTanggalJakarta.format(waktu);
}

export function tanggalKemarinJakarta(sekarang: Date): string {
  const kemarin = new Date(sekarang.getTime() - 24 * 60 * 60 * 1000);
  return tanggalJakarta(kemarin);
}

// Geser tanggal "YYYY-MM-DD" sebanyak hari (boleh negatif), murni
// kalender tanpa zona waktu.
export function geserTanggal(tanggal: string, hari: number): string {
  const [tahun, bulan, tgl] = tanggal.split("-").map(Number);
  const hasil = new Date(Date.UTC(tahun, bulan - 1, tgl + hari));
  return hasil.toISOString().slice(0, 10);
}

export interface RekapHarian {
  tanggal: string;
  totalMasuk: number;
  totalKeluar: number;
  totalJajan: number;
  pengeluaranTerbesar: Transaksi | null;
}

// Transfer antar dompet sengaja bukan bagian dari rekap: ia bukan
// pemasukan/pengeluaran (prinsip produk nomor 3 di docs/PRD.md).
// Transaksi backdated otomatis masuk rekap tanggalnya sendiri,
// jadi rekap hari itu ikut berubah.
export function hitungRekapHarian(
  transaksi: Transaksi[],
  tanggal: string,
): RekapHarian {
  let totalMasuk = 0;
  let totalKeluar = 0;
  let totalJajan = 0;
  let pengeluaranTerbesar: Transaksi | null = null;
  for (const item of transaksi) {
    if (tanggalJakarta(item.terjadiPada) !== tanggal) continue;
    if (item.jenis === "masuk") {
      totalMasuk += item.nominal;
      continue;
    }
    if (item.jenis === "jajan") {
      totalJajan += item.nominal;
    } else {
      totalKeluar += item.nominal;
    }
    if (
      pengeluaranTerbesar === null ||
      item.nominal > pengeluaranTerbesar.nominal
    ) {
      pengeluaranTerbesar = item;
    }
  }
  return { tanggal, totalMasuk, totalKeluar, totalJajan, pengeluaranTerbesar };
}

export interface RekapRentang {
  totalMasuk: number;
  totalKeluar: number;
  totalJajan: number;
  jumlahTransaksi: number;
}

// Rekap inklusif dari tanggalMulai sampai tanggalSelesai
// ("YYYY-MM-DD", perbandingan string aman untuk format ini).
export function hitungRekapRentang(
  transaksi: Transaksi[],
  tanggalMulai: string,
  tanggalSelesai: string,
): RekapRentang {
  const hasil: RekapRentang = {
    totalMasuk: 0,
    totalKeluar: 0,
    totalJajan: 0,
    jumlahTransaksi: 0,
  };
  for (const item of transaksi) {
    const tanggal = tanggalJakarta(item.terjadiPada);
    if (tanggal < tanggalMulai || tanggal > tanggalSelesai) continue;
    hasil.jumlahTransaksi += 1;
    if (item.jenis === "masuk") hasil.totalMasuk += item.nominal;
    else if (item.jenis === "jajan") hasil.totalJajan += item.nominal;
    else hasil.totalKeluar += item.nominal;
  }
  return hasil;
}

export interface PengeluaranKategori {
  kategoriId: string | null;
  total: number;
  persen: number;
}

// Pengeluaran (keluar + jajan) per kategori pada rentang tanggal,
// urut terbesar. Persen dari total pengeluaran rentang itu.
export function hitungPengeluaranPerKategori(
  transaksi: Transaksi[],
  tanggalMulai: string,
  tanggalSelesai: string,
): PengeluaranKategori[] {
  const perKategori = new Map<string | null, number>();
  let totalSemua = 0;
  for (const item of transaksi) {
    if (item.jenis === "masuk") continue;
    const tanggal = tanggalJakarta(item.terjadiPada);
    if (tanggal < tanggalMulai || tanggal > tanggalSelesai) continue;
    perKategori.set(
      item.kategoriId,
      (perKategori.get(item.kategoriId) ?? 0) + item.nominal,
    );
    totalSemua += item.nominal;
  }
  return [...perKategori.entries()]
    .map(([kategoriId, total]) => ({
      kategoriId,
      total,
      persen: totalSemua === 0 ? 0 : Math.round((total / totalSemua) * 100),
    }))
    .sort((a, b) => b.total - a.total);
}

// Total pengeluaran per hari untuk n hari terakhir termasuk hari
// ini (Jakarta), urut lama ke baru — bahan grafik batang.
export function deretPengeluaranHarian(
  transaksi: Transaksi[],
  sekarang: Date,
  jumlahHari: number,
): { tanggal: string; total: number }[] {
  const hariIni = tanggalJakarta(sekarang);
  const deret: { tanggal: string; total: number }[] = [];
  for (let i = jumlahHari - 1; i >= 0; i -= 1) {
    const tanggal = geserTanggal(hariIni, -i);
    const rekap = hitungRekapHarian(transaksi, tanggal);
    deret.push({ tanggal, total: rekap.totalKeluar + rekap.totalJajan });
  }
  return deret;
}

// Total pengeluaran tiap tanggal dalam satu bulan ("YYYY-MM"),
// bahan kalender heatmap.
export function pengeluaranPerTanggalBulan(
  transaksi: Transaksi[],
  bulan: string,
): Map<string, number> {
  const hasil = new Map<string, number>();
  for (const item of transaksi) {
    if (item.jenis === "masuk") continue;
    const tanggal = tanggalJakarta(item.terjadiPada);
    if (!tanggal.startsWith(bulan)) continue;
    hasil.set(tanggal, (hasil.get(tanggal) ?? 0) + item.nominal);
  }
  return hasil;
}
