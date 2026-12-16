"use client";

import { useSyncExternalStore } from "react";

export type ModeTampilan = "gelap" | "terang" | "sistem";

const PILIHAN_MODE: { nilai: ModeTampilan; label: string }[] = [
  { nilai: "gelap", label: "Gelap" },
  { nilai: "terang", label: "Terang" },
  { nilai: "sistem", label: "Sistem" },
];

const KUNCI_SIMPANAN = "arnest-mode-tampilan";
const PERISTIWA_MODE = "arnest-mode-berubah";

// Mode hidup di atribut data-mode pada <html> (diterapkan skrip di
// layout sebelum cat pertama); komponen ini membacanya sebagai
// store eksternal. Pilihan tersimpan lokal sampai auth Supabase
// terhubung, sesudah itu profiles.mode_tampilan sumbernya
// (migrasi 000002). Token warna kedua mode satu keluarga
// indigo-ivory-emas supaya tidak tabrakan (DESIGN.md).
function bacaMode(): ModeTampilan {
  const dariDokumen = document.documentElement.dataset.mode;
  return dariDokumen === "terang" || dariDokumen === "sistem"
    ? dariDokumen
    : "gelap";
}

function langgananMode(beriTahu: () => void): () => void {
  window.addEventListener(PERISTIWA_MODE, beriTahu);
  window.addEventListener("storage", beriTahu);
  return () => {
    window.removeEventListener(PERISTIWA_MODE, beriTahu);
    window.removeEventListener("storage", beriTahu);
  };
}

function pilihMode(pilihan: ModeTampilan) {
  document.documentElement.dataset.mode = pilihan;
  try {
    localStorage.setItem(KUNCI_SIMPANAN, pilihan);
  } catch {
    // Penyimpanan lokal bisa ditolak browser; mode tetap berlaku
    // untuk sesi ini.
  }
  window.dispatchEvent(new Event(PERISTIWA_MODE));
}

export function PengaturanMode() {
  const mode = useSyncExternalStore(
    langgananMode,
    bacaMode,
    () => "gelap" as ModeTampilan,
  );

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="Mode tampilan"
        className="grid grid-cols-3 gap-1 rounded-full border border-garis p-1"
      >
        {PILIHAN_MODE.map((pilihan) => {
          const aktif = mode === pilihan.nilai;
          return (
            <button
              key={pilihan.nilai}
              type="button"
              role="radio"
              aria-checked={aktif}
              onClick={() => pilihMode(pilihan.nilai)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                aktif ? "bg-emas font-semibold text-kanvas" : "text-teks/70"
              }`}
            >
              {pilihan.label}
            </button>
          );
        })}
      </div>
      <p className="pt-2 text-xs text-teks/60">
        Gelap adalah tema bawaan Arutha. Pilihan tersimpan di
        perangkat ini sampai akun terhubung.
      </p>
    </div>
  );
}
