"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { KeadaanArNest } from "@/domain/tipe";
import { buatKeadaanAwal } from "@/data/keadaan-awal";
import {
  muatKeadaanLokal,
  simpanKeadaanLokal,
} from "@/data/penyimpanan-lokal";

// Satu sumber keadaan untuk semua layar. Selama Supabase belum
// terhubung, keadaan hidup lokal-first di perangkat ini dan
// persisten lewat localStorage; label jujurnya tampil di UI.
// Aksi CRUD menerima fungsi repository murni (keadaan -> keadaan)
// dan melempar pesan validasi apa adanya untuk ditampilkan form.
// Store eksternal supaya keadaan tersimpan terbaca tanpa setState
// di effect dan tanpa ketidakcocokan hidrasi: server memakai
// keadaan awal (siap=false), klien membaca simpanan lokal.
interface KonteksArNest {
  keadaan: KeadaanArNest;
  siap: boolean;
  terapkan: (operasi: (keadaan: KeadaanArNest) => KeadaanArNest) => void;
}

const Konteks = createContext<KonteksArNest | null>(null);

const KEADAAN_SERVER: KeadaanArNest = buatKeadaanAwal();
let keadaanKlien: KeadaanArNest | null = null;
const pendengar = new Set<() => void>();

function ambilKeadaanKlien(): KeadaanArNest {
  if (keadaanKlien === null) {
    keadaanKlien = muatKeadaanLokal();
  }
  return keadaanKlien;
}

function langganan(beriTahu: () => void): () => void {
  pendengar.add(beriTahu);
  return () => {
    pendengar.delete(beriTahu);
  };
}

export function PenyediaArNest({ children }: { children: ReactNode }) {
  const keadaan = useSyncExternalStore(
    langganan,
    ambilKeadaanKlien,
    () => KEADAAN_SERVER,
  );
  const siap = useSyncExternalStore(
    langganan,
    () => true,
    () => false,
  );

  const terapkan = useCallback(
    (operasi: (keadaan: KeadaanArNest) => KeadaanArNest) => {
      const berikutnya = operasi(ambilKeadaanKlien());
      keadaanKlien = berikutnya;
      simpanKeadaanLokal(berikutnya);
      for (const beriTahu of pendengar) beriTahu();
    },
    [],
  );

  const nilai = useMemo(
    () => ({ keadaan, siap, terapkan }),
    [keadaan, siap, terapkan],
  );

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useArNest(): KonteksArNest {
  const konteks = useContext(Konteks);
  if (!konteks) {
    throw new Error("useArNest harus dipakai di dalam PenyediaArNest.");
  }
  return konteks;
}
