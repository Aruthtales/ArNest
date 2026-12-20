// Tipe inti keuangan. Nominal selalu integer rupiah (lihat docs/PRD.md).
// Bentuknya mengikuti skema Supabase (wallets/categories/
// transactions/transfers/savings_allocations/profiles) supaya
// repository lokal dan repository Supabase nanti bertukar tempat
// tanpa mengubah UI/domain.

export type JenisTransaksi = "masuk" | "keluar" | "jajan";

// Cap sinkronisasi offline-first: diperbaruiPada (ISO) adalah dasar
// last-write-wins antar perangkat; penghapusan dicatat sebagai
// tombstone di KeadaanArNest.penghapusan supaya baris yang sudah
// dihapus tidak hidup lagi saat sinkron (migrasi 000003).
export interface TercapSinkron {
  diperbaruiPada?: string;
}

export interface Transaksi extends TercapSinkron {
  id: string;
  jenis: JenisTransaksi;
  nominal: number;
  dompetId: string;
  kategoriId: string | null;
  keterangan: string;
  terjadiPada: Date;
}

export interface TransferDompet extends TercapSinkron {
  id: string;
  dompetAsalId: string;
  dompetTujuanId: string;
  nominal: number;
  // Keterangan opsional (mis. "Isi DANA"); kosong bila tidak diisi.
  keterangan: string;
  terjadiPada: Date;
}

// Template catat kilat: sekali ketuk langsung tercatat sebagai
// transaksi hari ini dengan nilai-nilai ini.
export interface TemplateCatat extends TercapSinkron {
  id: string;
  jenis: JenisTransaksi;
  nominal: number;
  dompetId: string;
  kategoriId: string | null;
  keterangan: string;
}

export interface Dompet extends TercapSinkron {
  id: string;
  nama: string;
  // null berarti saldo awal belum diisi Zennn; jangan tampilkan Rp0
  // seolah pasti (prinsip produk nomor 5 di docs/PRD.md).
  saldoAwal: number | null;
  // Hitungan pecahan uang fisik terakhir (dompet tunai), tersinkron
  // sebagai kolom JSONB wallets.hitungan_fisik (migrasi 000005).
  // Null/belum ada berarti belum pernah dihitung.
  hitunganFisik?: import("./hitung-fisik").HitunganFisik | null;
}

export interface Kategori extends TercapSinkron {
  id: string;
  nama: string;
  jenis: JenisTransaksi;
  warna: string;
}

// Setor/tarik alokasi tabungan terkunci di dalam satu dompet.
// Total terkunci dihitung dari catatan ini, tidak disimpan dobel.
export interface AlokasiTabungan extends TercapSinkron {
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

export type TabelSinkron =
  | "wallets"
  | "categories"
  | "transactions"
  | "transfers"
  | "savings_allocations"
  | "templates"
  | "profiles";

// Tombstone penghapusan lokal: id baris yang dihapus + kapan,
// disimpan sampai terkirim ke Supabase (deleted_at) dan sesudahnya
// sebagai penjaga agar salinan lama dari perangkat lain yang
// menarik data tidak menghidupkannya lagi.
export interface CatatanPenghapusan {
  tabel: Exclude<TabelSinkron, "profiles">;
  id: string;
  dihapusPada: string;
}

export interface KeadaanArNest {
  dompet: Dompet[];
  kategori: Kategori[];
  transaksi: Transaksi[];
  transfer: TransferDompet[];
  alokasiTabungan: AlokasiTabungan[];
  template: TemplateCatat[];
  pengaturan: Pengaturan;
  // Cap last-write-wins untuk pengaturan (profiles di Supabase).
  pengaturanDiperbaruiPada?: string;
  penghapusan: CatatanPenghapusan[];
  onboardingSelesai: boolean;
}
