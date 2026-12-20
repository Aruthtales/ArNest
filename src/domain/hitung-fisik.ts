// Penghitung pecahan uang fisik (permintaan Zennn 20-12-2026):
// uang tunai di tangan terdiri dari pecahan apa saja, supaya
// "makin terlihat". Logika murni: daftar pecahan, total hitungan,
// dan saldo awal yang menyamakan saldo tercatat dengan fisik.
// Warna hanya aksen chip yang dikenal dari pecahan rupiah,
// bukan gambar uang asli.

export interface PecahanUang {
  nominal: number;
  label: string;
  // Warna aksen chip (hex), dipilih redup agar tidak tabrakan
  // dengan palet indigo-ivory-emas.
  warna: string;
  koin: boolean;
}

export const PECAHAN_UANG: PecahanUang[] = [
  { nominal: 100_000, label: "100rb", warna: "#b3544d", koin: false },
  { nominal: 50_000, label: "50rb", warna: "#4d6fa5", koin: false },
  { nominal: 20_000, label: "20rb", warna: "#4d7a52", koin: false },
  { nominal: 10_000, label: "10rb", warna: "#6d5a8f", koin: false },
  { nominal: 5_000, label: "5rb", warna: "#8a6a4a", koin: false },
  { nominal: 2_000, label: "2rb", warna: "#6f7280", koin: false },
  { nominal: 1_000, label: "1rb", warna: "#7a9a5b", koin: false },
  { nominal: 500, label: "500", warna: "#9a8a5b", koin: true },
  { nominal: 200, label: "200", warna: "#8f8a7a", koin: true },
  { nominal: 100, label: "100", warna: "#7a7f8f", koin: true },
];

const NOMINAL_SAH = new Set(PECAHAN_UANG.map((p) => p.nominal));

// Hitungan tersimpan: jumlah lembar/koin per nominal pecahan
// (kunci string nominal, hanya yang > 0) + kapan dihitung.
export interface HitunganFisik {
  pecahan: Record<string, number>;
  dihitungPada: string;
}

export function bersihkanPecahan(
  pecahan: Record<string, number>,
): Record<string, number> {
  const hasil: Record<string, number> = {};
  for (const [kunci, jumlah] of Object.entries(pecahan)) {
    const nominal = Number(kunci);
    if (!NOMINAL_SAH.has(nominal)) continue;
    if (!Number.isInteger(jumlah) || jumlah <= 0) continue;
    hasil[String(nominal)] = jumlah;
  }
  return hasil;
}

export function hitungTotalFisik(
  pecahan: Record<string, number>,
): number {
  let total = 0;
  for (const [kunci, jumlah] of Object.entries(bersihkanPecahan(pecahan))) {
    total += Number(kunci) * jumlah;
  }
  return total;
}

export function jumlahLembar(pecahan: Record<string, number>): number {
  return Object.values(bersihkanPecahan(pecahan)).reduce(
    (total, jumlah) => total + jumlah,
    0,
  );
}

// Saldo awal baru agar saldo akhir dompet persis total fisik:
// saldoAwalBaru = totalFisik − bersih catatan (transaksi+transfer).
// Null bila hasilnya negatif (catatan keluar melebihi fisik yang
// dihitung) — pemanggil menampilkan pesan jujur, tidak memaksa.
export function saldoAwalUntukFisik(
  totalFisik: number,
  bersihCatatan: number,
): number | null {
  const hasil = totalFisik - bersihCatatan;
  return hasil >= 0 ? hasil : null;
}
