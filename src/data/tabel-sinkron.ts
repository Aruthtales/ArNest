import type {
  AlokasiTabungan,
  Dompet,
  Kategori,
  KeadaanArNest,
  TemplateCatat,
  TabelSinkron,
  Transaksi,
  TransferDompet,
} from "@/domain/tipe";

// Definisi bersama lapisan sinkronisasi: bentuk antrean (outbox)
// dan daftar tabel entitas. Dipisah supaya sinkronisasi.ts (cap
// perubahan + klaim) dan pemetaan-sinkron.ts (baris Supabase +
// penggabungan) tidak saling mengimpor melingkar.

export type ModeTampilanSinkron = "gelap" | "terang" | "sistem";

export interface EntriAntrean {
  tabel: TabelSinkron;
  // Id baris; untuk profiles berisi "pengaturan" sampai user_id
  // diketahui saat pengiriman.
  id: string;
  aksi: "upsert" | "hapus";
  diperbaruiPada: string;
  // Baris siap kirim tanpa user_id (ditambahkan saat push, karena
  // antrean bisa terbentuk sebelum login). Untuk aksi hapus muatan
  // adalah salinan terakhir barisnya + deleted_at, supaya tombstone
  // tetap bisa di-upsert walau barisnya belum pernah terkirim.
  muatan: Record<string, unknown>;
}

// Urutan kirim menghormati foreign key: dompet & kategori dulu.
export const URUTAN_TABEL: TabelSinkron[] = [
  "wallets",
  "categories",
  "transactions",
  "transfers",
  "savings_allocations",
  "templates",
  "profiles",
];

export type EntitasSinkron =
  | Dompet
  | Kategori
  | Transaksi
  | TransferDompet
  | AlokasiTabungan
  | TemplateCatat;

export const DAFTAR_TABEL_ENTITAS: {
  tabel: Exclude<TabelSinkron, "profiles">;
  ambil: (keadaan: KeadaanArNest) => EntitasSinkron[];
  pasang: (
    keadaan: KeadaanArNest,
    daftar: EntitasSinkron[],
  ) => KeadaanArNest;
}[] = [
  {
    tabel: "wallets",
    ambil: (k) => k.dompet,
    pasang: (k, d) => ({ ...k, dompet: d as Dompet[] }),
  },
  {
    tabel: "categories",
    ambil: (k) => k.kategori,
    pasang: (k, d) => ({ ...k, kategori: d as Kategori[] }),
  },
  {
    tabel: "transactions",
    ambil: (k) => k.transaksi,
    pasang: (k, d) => ({ ...k, transaksi: d as Transaksi[] }),
  },
  {
    tabel: "transfers",
    ambil: (k) => k.transfer,
    pasang: (k, d) => ({ ...k, transfer: d as TransferDompet[] }),
  },
  {
    tabel: "templates",
    ambil: (k) => k.template,
    pasang: (k, d) => ({ ...k, template: d as TemplateCatat[] }),
  },
  {
    tabel: "savings_allocations",
    ambil: (k) => k.alokasiTabungan,
    pasang: (k, d) => ({ ...k, alokasiTabungan: d as AlokasiTabungan[] }),
  },
];
