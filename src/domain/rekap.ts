import type { Transaksi } from "./tipe";

// Batas hari bisnis selalu Asia/Jakarta, tidak mengandalkan zona
// waktu perangkat (lihat ARCHITECTURE.md).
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

export interface RekapHarian {
  tanggal: string;
  totalMasuk: number;
  totalKeluar: number;
  totalJajan: number;
  pengeluaranTerbesar: Transaksi | null;
}

// Transfer antar dompet sengaja bukan bagian dari rekap: ia bukan
// pemasukan/pengeluaran (prinsip produk nomor 3 di PRD.md).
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
