"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { KeadaanArNest } from "@/domain/tipe";
import { tambahKeAntrean } from "@/data/antrean-sinkron";
import { buatKeadaanAwal } from "@/data/keadaan-awal";
import {
  muatKeadaanLokal,
  pulihkanDariPreferences,
  simpanKeadaanLokal,
} from "@/data/penyimpanan-lokal";
import { capPerubahan } from "@/data/sinkronisasi";
import { bacaMode } from "@/shared/mode-tampilan";

// Satu sumber keadaan untuk semua layar, lokal-first: keadaan hidup
// di perangkat ini dan persisten lewat localStorage, bisa dipakai
// penuh tanpa internet dan tanpa login. Setiap perubahan CRUD
// diberi cap waktu + masuk antrean sinkronisasi (outbox) supaya
// terkirim ke Supabase saat online dan sudah masuk akun; UI tidak
// perlu tahu soal itu. Aksi CRUD menerima fungsi repository murni
// (keadaan -> keadaan) dan melempar pesan validasi apa adanya.
// Store eksternal supaya keadaan tersimpan terbaca tanpa setState
// di effect dan tanpa ketidakcocokan hidrasi: server memakai
// keadaan awal (siap=false), klien membaca simpanan lokal.
interface KonteksArNest {
  keadaan: KeadaanArNest;
  siap: boolean;
  terapkan: (operasi: (keadaan: KeadaanArNest) => KeadaanArNest) => void;
  // Ganti keadaan dari hasil penggabungan sinkronisasi, tanpa
  // menghasilkan entri antrean baru (entri susulan urusan pemanggil).
  gantiDariSinkron: (keadaanBaru: KeadaanArNest) => void;
  ambilKeadaan: () => KeadaanArNest;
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

function pasangKeadaan(berikutnya: KeadaanArNest): void {
  keadaanKlien = berikutnya;
  simpanKeadaanLokal(berikutnya);
  for (const beriTahu of pendengar) beriTahu();
}

export function PenyediaArNest({ children }: { children: ReactNode }) {
  const keadaan = useSyncExternalStore(
    langganan,
    ambilKeadaanKlien,
    () => KEADAAN_SERVER,
  );
  useEffect(() => {
    // Android: bila localStorage WebView kosong tapi cermin
    // Preferences ada, pulihkan keadaan dari sana.
    if (ambilKeadaanKlien().onboardingSelesai) return;
    void pulihkanDariPreferences().then((pulih) => {
      if (pulih?.onboardingSelesai && !ambilKeadaanKlien().onboardingSelesai) {
        pasangKeadaan(pulih);
      }
    });
  }, []);
  const siap = useSyncExternalStore(
    langganan,
    () => true,
    () => false,
  );

  const terapkan = useCallback(
    (operasi: (keadaan: KeadaanArNest) => KeadaanArNest) => {
      const sebelum = ambilKeadaanKlien();
      const hasilOperasi = operasi(sebelum);
      const { keadaan: berikutnya, entri } = capPerubahan(
        sebelum,
        hasilOperasi,
        bacaMode(),
        new Date().toISOString(),
      );
      pasangKeadaan(berikutnya);
      tambahKeAntrean(entri);
    },
    [],
  );

  const gantiDariSinkron = useCallback((keadaanBaru: KeadaanArNest) => {
    pasangKeadaan(keadaanBaru);
  }, []);

  const nilai = useMemo(
    () => ({
      keadaan,
      siap,
      terapkan,
      gantiDariSinkron,
      ambilKeadaan: ambilKeadaanKlien,
    }),
    [keadaan, siap, terapkan, gantiDariSinkron],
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
