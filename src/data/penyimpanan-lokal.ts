import type { KeadaanArNest } from "@/domain/tipe";
import { buatKeadaanAwal } from "./keadaan-awal";

// Penyimpanan persisten lokal-first di perangkat ini. Data TIDAK
// tersinkron ke mana pun sampai proyek Supabase Zennn terhubung;
// UI memberi label jujur soal itu. Tanggal disimpan sebagai string
// ISO dan dihidupkan kembali menjadi Date saat dibaca.

const KUNCI = "arnest-keadaan-v1";

interface KeadaanTersimpan {
  versi: 1;
  keadaan: unknown;
}

function hidupkanTanggal<T extends { terjadiPada: string }>(daftar: T[]) {
  return daftar.map((item) => ({
    ...item,
    terjadiPada: new Date(item.terjadiPada),
  }));
}

export function serialisasiKeadaan(keadaan: KeadaanArNest): string {
  const tersimpan: KeadaanTersimpan = { versi: 1, keadaan };
  return JSON.stringify(tersimpan);
}

export function deserialisasiKeadaan(teks: string): KeadaanArNest | null {
  try {
    const parsed = JSON.parse(teks) as KeadaanTersimpan;
    if (parsed.versi !== 1 || typeof parsed.keadaan !== "object" || !parsed.keadaan) {
      return null;
    }
    const mentah = parsed.keadaan as KeadaanArNest & {
      transaksi: { terjadiPada: string }[];
      transfer: { terjadiPada: string }[];
      alokasiTabungan: { terjadiPada: string }[];
    };
    if (
      !Array.isArray(mentah.dompet) ||
      !Array.isArray(mentah.kategori) ||
      !Array.isArray(mentah.transaksi) ||
      !Array.isArray(mentah.transfer) ||
      !Array.isArray(mentah.alokasiTabungan) ||
      typeof mentah.pengaturan !== "object"
    ) {
      return null;
    }
    return {
      ...mentah,
      // Simpanan lama (sebelum sinkronisasi) belum punya tombstone.
      penghapusan: Array.isArray(mentah.penghapusan)
        ? mentah.penghapusan
        : [],
      // Simpanan lama belum punya template catat kilat.
      template: Array.isArray(mentah.template) ? mentah.template : [],
      transaksi: hidupkanTanggal(mentah.transaksi) as unknown as KeadaanArNest["transaksi"],
      // Transfer lama belum punya keterangan.
      transfer: hidupkanTanggal(
        mentah.transfer.map((item) => ({
          ...item,
          keterangan:
            typeof item.keterangan === "string" ? item.keterangan : "",
        })) as unknown as { terjadiPada: string }[],
      ) as unknown as KeadaanArNest["transfer"],
      alokasiTabungan: hidupkanTanggal(
        mentah.alokasiTabungan,
      ) as unknown as KeadaanArNest["alokasiTabungan"],
    };
  } catch {
    return null;
  }
}

export function muatKeadaanLokal(): KeadaanArNest {
  try {
    const teks = localStorage.getItem(KUNCI);
    if (teks) {
      const keadaan = deserialisasiKeadaan(teks);
      if (keadaan) return keadaan;
    }
  } catch {
    // Penyimpanan ditolak browser: jalan dengan keadaan awal sesi ini.
  }
  return buatKeadaanAwal();
}

export function simpanKeadaanLokal(keadaan: KeadaanArNest): void {
  try {
    const teks = serialisasiKeadaan(keadaan);
    localStorage.setItem(KUNCI, teks);
    // Cermin ke Preferences native (SharedPreferences Android):
    // localStorage WebView bisa hilang bila data aplikasi
    // dibersihkan; cermin ini dipulihkan saat localStorage kosong.
    void import("@capacitor/preferences")
      .then(({ Preferences }) => Preferences.set({ key: KUNCI, value: teks }))
      .catch(() => undefined);
  } catch {
    // Penuh/ditolak: data tetap hidup di memori sesi ini; ekspor CSV
    // di Lainnya adalah jalan cadangannya.
  }
}

// Pulihkan keadaan dari cermin Preferences native bila localStorage
// kosong (mis. data WebView dibersihkan). Mengembalikan null di web
// atau bila tidak ada cermin.
export async function pulihkanDariPreferences(): Promise<KeadaanArNest | null> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return null;
    const { Preferences } = await import("@capacitor/preferences");
    const { value } = await Preferences.get({ key: KUNCI });
    return value ? deserialisasiKeadaan(value) : null;
  } catch {
    return null;
  }
}
