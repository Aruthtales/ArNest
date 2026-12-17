"use client";

import { useSyncExternalStore } from "react";
import {
  PERISTIWA_MODE,
  bacaMode,
  terapkanMode,
  type ModeTampilan,
} from "@/shared/mode-tampilan";
import { Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import { PilihanSegmen } from "@/shared/komponen/formulir";

export type { ModeTampilan };

const PILIHAN_MODE: { nilai: ModeTampilan; label: string; ikon: NamaIkon }[] =
  [
    { nilai: "gelap", label: "Gelap", ikon: "bulan" },
    { nilai: "terang", label: "Terang", ikon: "matahari" },
    { nilai: "sistem", label: "Sistem", ikon: "sistem" },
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
      <PilihanSegmen
        label="Mode tampilan"
        nilai={mode}
        onPilih={pilihMode}
        pilihan={PILIHAN_MODE.map((pilihan) => ({
          nilai: pilihan.nilai,
          label: pilihan.label,
          ikon: <Ikon nama={pilihan.ikon} className="h-4 w-4" />,
        }))}
      />
      <p className="pt-3 text-xs leading-relaxed text-redup">
        Gelap adalah tema bawaan Arutha. Pilihan tersimpan di perangkat
        ini dan ikut tersinkron bila sudah masuk akun.
      </p>
    </div>
  );
}
