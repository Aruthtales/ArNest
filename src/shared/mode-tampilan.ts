// Mode tampilan hidup di atribut data-mode pada <html> (diterapkan
// skrip di layout sebelum cat pertama) + localStorage, dengan cap
// waktu perubahan untuk sinkronisasi profiles.mode_tampilan
// (last-write-wins). Dipakai fitur pengaturan (memilih) dan fitur
// akun (menerapkan mode yang menang dari server).

export type ModeTampilan = "gelap" | "terang" | "sistem";

export const KUNCI_MODE = "arnest-mode-tampilan";
const KUNCI_CAP_MODE = "arnest-mode-diperbarui-pada";
export const PERISTIWA_MODE = "arnest-mode-berubah";

export function isModeTampilan(nilai: unknown): nilai is ModeTampilan {
  return nilai === "gelap" || nilai === "terang" || nilai === "sistem";
}

export function bacaMode(): ModeTampilan {
  if (typeof document === "undefined") return "gelap";
  const dariDokumen = document.documentElement.dataset.mode;
  return isModeTampilan(dariDokumen) ? dariDokumen : "gelap";
}

export function bacaCapMode(): string | null {
  try {
    return localStorage.getItem(KUNCI_CAP_MODE);
  } catch {
    return null;
  }
}

export function terapkanMode(mode: ModeTampilan, capWaktu: string): void {
  document.documentElement.dataset.mode = mode;
  try {
    localStorage.setItem(KUNCI_MODE, mode);
    localStorage.setItem(KUNCI_CAP_MODE, capWaktu);
  } catch {
    // Penyimpanan lokal bisa ditolak browser; mode tetap berlaku
    // untuk sesi ini.
  }
  window.dispatchEvent(new Event(PERISTIWA_MODE));
}
