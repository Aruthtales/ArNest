import type { KeadaanArNest } from "@/domain/tipe";
import { KATEGORI_BAWAAN } from "@/domain/kategori-bawaan";

// Keadaan pertama kali aplikasi dibuka: dompet bawaan dan kategori
// bawaan ada, tetapi saldo awal semuanya belum diisi (null), bukan
// Rp0. Angka Zennn hanya masuk lewat onboarding eksplisit.
export function buatKeadaanAwal(): KeadaanArNest {
  return {
    dompet: [
      { id: "dompet-tunai", nama: "Tunai", saldoAwal: null },
      { id: "dompet-dana", nama: "DANA", saldoAwal: null },
      { id: "dompet-ovo", nama: "OVO", saldoAwal: null },
    ],
    kategori: KATEGORI_BAWAAN.map((kategori, indeks) => ({
      id: `kategori-bawaan-${indeks + 1}`,
      nama: kategori.nama,
      jenis: kategori.jenis,
      warna: kategori.warna,
    })),
    transaksi: [],
    transfer: [],
    alokasiTabungan: [],
    template: [],
    pengaturan: {
      jamNotifikasiRekap: "06:00",
      tanggalPemasukanBerikutnya: null,
      batasJajanOverride: null,
    },
    penghapusan: [],
    onboardingSelesai: false,
  };
}

export function buatId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
