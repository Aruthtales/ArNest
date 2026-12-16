// Tipe inti keuangan. Nominal selalu integer rupiah (lihat PRD.md).
// Bentuknya mengikuti skema Supabase (wallets/categories/
// transactions/transfers/savings_allocations/profiles) supaya
// repository lokal dan repository Supabase nanti bertukar tempat
// tanpa mengubah UI/domain.

export type JenisTransaksi = "masuk" | "keluar" | "jajan";

export interface Transaksi {
  id: string;
  jenis: JenisTransaksi;
  nominal: number;
  dompetId: string;
  kategoriId: string | null;
  keterangan: string;
  terjadiPada: Date;
}

export interface TransferDompet {
  id: string;
  dompetAsalId: string;
  dompetTujuanId: string;
  nominal: number;
  terjadiPada: Date;
}

export interface Dompet {
  id: string;
  nama: string;
  // null berarti saldo awal belum diisi Zennn; jangan tampilkan Rp0
  // seolah pasti (prinsip produk nomor 5 di PRD.md).
  saldoAwal: number | null;
}

export interface Kategori {
  id: string;
  nama: string;
  jenis: JenisTransaksi;
  warna: string;
}

// Setor/tarik alokasi tabungan terkunci di dalam satu dompet.
// Total terkunci dihitung dari catatan ini, tidak disimpan dobel.
export interface AlokasiTabungan {
  id: string;
  dompetId: string;
  arah: "setor" | "tarik";
  nominal: number;
  terjadiPada: Date;
}

export interface Pengaturan {
  jamNotifikasiRekap: string;
  tanggalPemasukanBerikutnya: string | null;
  batasJajanOverride: number | null;
}

export interface KeadaanArNest {
  dompet: Dompet[];
  kategori: Kategori[];
  transaksi: Transaksi[];
  transfer: TransferDompet[];
  alokasiTabungan: AlokasiTabungan[];
  pengaturan: Pengaturan;
  onboardingSelesai: boolean;
}
