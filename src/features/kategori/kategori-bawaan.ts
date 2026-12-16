import type { JenisTransaksi } from "@/domain/tipe";

// Kategori bawaan yang di-seed saat onboarding; Zennn bisa menambah
// kategori custom (PRD.md). Warna pastel muted ala Arutha.
export interface KategoriBawaan {
  nama: string;
  jenis: JenisTransaksi;
  warna: string;
}

export const KATEGORI_BAWAAN: KategoriBawaan[] = [
  { nama: "Uang saku", jenis: "masuk", warna: "#a8c3a0" },
  { nama: "Penghasilan", jenis: "masuk", warna: "#a8c3a0" },
  { nama: "Makan", jenis: "keluar", warna: "#d9b8a3" },
  { nama: "Transport", jenis: "keluar", warna: "#a3b8d9" },
  { nama: "Kebutuhan", jenis: "keluar", warna: "#c3a8d9" },
  { nama: "Jajan", jenis: "jajan", warna: "#d9a3b8" },
  { nama: "Kopi & nongkrong", jenis: "jajan", warna: "#d9c9a3" },
];
