// Tipe inti keuangan. Nominal selalu integer rupiah (lihat PRD.md).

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
  // Alokasi tabungan terkunci di dalam dompet ini.
  tabungan: number;
}
