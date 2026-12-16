// Keputusan 16-12-2026: batas jajan dihitung otomatis dari uang
// bebas dibagi sisa hari sampai pemasukan berikutnya; override
// manual Zennn menang atas hasil hitungan otomatis.

export interface BatasJajan {
  nominal: number;
  sumber: "otomatis" | "manual";
}

export function hitungBatasJajan(input: {
  uangBebas: number;
  sisaHari: number;
  overrideManual: number | null;
}): BatasJajan {
  if (input.overrideManual !== null) {
    return { nominal: input.overrideManual, sumber: "manual" };
  }
  const sisaHari = Math.max(1, Math.floor(input.sisaHari));
  const nominal = Math.max(0, Math.floor(input.uangBebas / sisaHari));
  return { nominal, sumber: "otomatis" };
}
