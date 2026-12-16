"use client";

import { useSyncExternalStore } from "react";
import {
  PERISTIWA_MODE,
  bacaMode,
  terapkanMode,
  type ModeTampilan,
} from "@/shared/mode-tampilan";

export type { ModeTampilan };

const PILIHAN_MODE: { nilai: ModeTampilan; label: string }[] = [
  { nilai: "gelap", label: "Gelap" },
  { nilai: "terang", label: "Terang" },
  { nilai: "sistem", label: "Sistem" },
];

// Mode dibaca sebagai store eksternal dari atribut data-mode;
// memilih mode memberi cap waktu supaya pilihan ikut tersinkron ke
// profiles.mode_tampilan saat login (last-write-wins). Token warna
// kedua mode satu keluarga indigo-ivory-emas supaya tidak tabrakan
// (docs/DESIGN.md).
function langgananMode(beriTahu: () => void): () => void {
  window.addEventListener(PERISTIWA_MODE, beriTahu);
  window.addEventListener("storage", beriTahu);
  return () => {
    window.removeEventListener(PERISTIWA_MODE, beriTahu);
    window.removeEventListener("storage", beriTahu);
  };
}

function pilihMode(pilihan: ModeTampilan) {
  terapkanMode(pilihan, new Date().toISOString());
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
        perangkat ini dan ikut tersinkron bila sudah masuk akun.
      </p>
    </div>
  );
}
