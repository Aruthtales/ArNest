import type { Dompet } from "./tipe";
import { isNominalValid } from "./uang";

// Isi e-wallet cepat: satu alur "DANA nambah, kurangi dari
// Tunai/bank mana" yang tersimpan sebagai transfer biasa dengan
// keterangan otomatis. Bukan transaksi ganda: total uang tidak
// berubah, hanya berpindah dompet.

export interface InputIsiEWallet {
  dompetTujuanId: string;
  dompetSumberId: string;
  nominal: number;
}

export interface RencanaIsiEWallet {
  dompetAsalId: string;
  dompetTujuanId: string;
  nominal: number;
  keterangan: string;
  // Peringatan jujur bila saldo sumber yang diketahui tidak cukup.
  // Null bila cukup atau saldo sumber belum diisi (tidak diketahui,
  // jadi tidak dikarang). Peringatan tidak memblokir: Zennn yang
  // tahu uang fisiknya; aplikasi hanya tidak diam saja.
  peringatan: string | null;
}

export function rencanakanIsiEWallet(
  input: InputIsiEWallet,
  daftarDompet: Dompet[],
  saldoPerDompet: Map<string, number | null>,
): RencanaIsiEWallet {
  const tujuan = daftarDompet.find((item) => item.id === input.dompetTujuanId);
  const sumber = daftarDompet.find((item) => item.id === input.dompetSumberId);
  if (!tujuan) throw new Error("Pilih e-wallet tujuan dulu.");
  if (!sumber) throw new Error("Pilih sumber dananya dulu.");
  if (tujuan.id === sumber.id) {
    throw new Error("Sumber dan tujuan tidak boleh dompet yang sama.");
  }
  if (!isNominalValid(input.nominal)) {
    throw new Error("Nominal harus lebih dari Rp0.");
  }
  const saldoSumber = saldoPerDompet.get(sumber.id) ?? null;
  const peringatan =
    saldoSumber !== null && saldoSumber < input.nominal
      ? `Saldo ${sumber.nama} tercatat ${saldoSumber.toLocaleString("id-ID")} — kurang dari nominal isi. Tetap bisa disimpan kalau catatanmu memang belum lengkap.`
      : null;
  return {
    dompetAsalId: sumber.id,
    dompetTujuanId: tujuan.id,
    nominal: input.nominal,
    keterangan: `Isi ${tujuan.nama}`,
    peringatan,
  };
}

// Tujuan bawaan: e-wallet pertama yang bukan Tunai (DANA/OVO),
// sumber bawaan Tunai bila ada. Pengguna tetap bisa mengganti.
export function pilihanBawaanIsiEWallet(daftarDompet: Dompet[]): {
  tujuanId: string;
  sumberId: string;
} {
  const tunai = daftarDompet.find(
    (item) => item.nama.trim().toLowerCase() === "tunai",
  );
  const tujuan =
    daftarDompet.find((item) => item.id !== tunai?.id) ?? daftarDompet[0];
  const sumber =
    tunai && tunai.id !== tujuan?.id
      ? tunai
      : daftarDompet.find((item) => item.id !== tujuan?.id);
  return { tujuanId: tujuan?.id ?? "", sumberId: sumber?.id ?? "" };
}
