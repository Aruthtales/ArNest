import { tanggalJakarta } from "./rekap";

// Keputusan 16-12-2026: batas jajan dihitung otomatis dari uang
// bebas dibagi sisa hari sampai tanggal pemasukan berikutnya
// (pengaturan di profiles). Tanggal kosong, tidak valid, atau
// sudah lewat memakai fallback 30 hari — dan sumbernya ikut
// dikembalikan supaya UI memberi label yang jujur, bukan
// menyamarkan asumsi sebagai kepastian. Override manual Zennn
// menang atas hitungan otomatis.

export const HARI_FALLBACK_BATAS_JAJAN = 30;

export type SumberBatasJajan =
  | "manual"
  | "otomatis-tanggal-pemasukan"
  | "otomatis-fallback-30-hari";

export interface BatasJajan {
  nominal: number;
  sumber: SumberBatasJajan;
  // Sisa hari yang dipakai hitungan otomatis; null bila manual.
  sisaHari: number | null;
}

const MILIDETIK_PER_HARI = 24 * 60 * 60 * 1000;

// Selisih hari kalender dari hari ini (Asia/Jakarta) ke tanggal
// tujuan "YYYY-MM-DD". Mengembalikan null bila tanggal tidak
// valid atau sudah lewat; tanggal hari ini berarti sisa 1 hari
// (uang bebas harus cukup untuk hari ini).
export function hitungSisaHariSampaiPemasukan(
  tanggalPemasukanBerikutnya: string | null,
  sekarang: Date,
): number | null {
  if (tanggalPemasukanBerikutnya === null) return null;
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    tanggalPemasukanBerikutnya,
  );
  if (!cocok) return null;
  const [, tahun, bulan, hari] = cocok;
  const tujuanUtc = Date.UTC(Number(tahun), Number(bulan) - 1, Number(hari));
  // Tanggal mustahil (mis. 2026-02-31) bergeser saat dibuat;
  // tolak supaya tidak diam-diam jadi tanggal lain.
  const tujuan = new Date(tujuanUtc);
  if (
    tujuan.getUTCFullYear() !== Number(tahun) ||
    tujuan.getUTCMonth() !== Number(bulan) - 1 ||
    tujuan.getUTCDate() !== Number(hari)
  ) {
    return null;
  }
  const [tahunIni, bulanIni, hariIni] = tanggalJakarta(sekarang)
    .split("-")
    .map(Number);
  const hariIniUtc = Date.UTC(tahunIni, bulanIni - 1, hariIni);
  const selisihHari = Math.round(
    (tujuanUtc - hariIniUtc) / MILIDETIK_PER_HARI,
  );
  if (selisihHari < 0) return null;
  return Math.max(1, selisihHari);
}

export function hitungBatasJajan(input: {
  uangBebas: number;
  tanggalPemasukanBerikutnya: string | null;
  overrideManual: number | null;
  sekarang: Date;
}): BatasJajan {
  if (input.overrideManual !== null) {
    return {
      nominal: Math.max(0, Math.floor(input.overrideManual)),
      sumber: "manual",
      sisaHari: null,
    };
  }
  const sisaDariTanggal = hitungSisaHariSampaiPemasukan(
    input.tanggalPemasukanBerikutnya,
    input.sekarang,
  );
  const sisaHari = sisaDariTanggal ?? HARI_FALLBACK_BATAS_JAJAN;
  const nominal = Math.max(0, Math.floor(input.uangBebas / sisaHari));
  return {
    nominal,
    sumber:
      sisaDariTanggal === null
        ? "otomatis-fallback-30-hari"
        : "otomatis-tanggal-pemasukan",
    sisaHari,
  };
}

// Label jujur untuk UI: pembaca harus tahu angka ini dari mana.
export function labelSumberBatasJajan(batas: BatasJajan): string {
  switch (batas.sumber) {
    case "manual":
      return "Diatur manual";
    case "otomatis-tanggal-pemasukan":
      return `Otomatis — uang bebas dibagi ${batas.sisaHari} hari sampai pemasukan berikutnya`;
    case "otomatis-fallback-30-hari":
      return "Otomatis — tanggal pemasukan belum diisi, memakai 30 hari";
  }
}
