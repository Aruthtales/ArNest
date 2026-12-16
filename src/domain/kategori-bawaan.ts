import type { JenisTransaksi } from "@/domain/tipe";

// Kategori bawaan yang di-seed saat onboarding; Zennn bisa menambah
// kategori custom (docs/PRD.md). Warna pastel muted ala Arutha,
// cukup dalam untuk terbaca di mode gelap maupun terang dan
// satu keluarga dengan indigo-ivory-emas supaya tidak tabrakan.
export interface KategoriBawaan {
  nama: string;
  jenis: JenisTransaksi;
  warna: string;
}

export const KATEGORI_BAWAAN: KategoriBawaan[] = [
  { nama: "Uang saku", jenis: "masuk", warna: "#7fa374" },
  { nama: "Penghasilan", jenis: "masuk", warna: "#7fa374" },
  { nama: "Makan", jenis: "keluar", warna: "#c08a68" },
  { nama: "Transport", jenis: "keluar", warna: "#7d97bd" },
  { nama: "Kebutuhan", jenis: "keluar", warna: "#9a82b8" },
  { nama: "Jajan", jenis: "jajan", warna: "#bc7f98" },
  { nama: "Kopi & nongkrong", jenis: "jajan", warna: "#b89b5e" },
];
