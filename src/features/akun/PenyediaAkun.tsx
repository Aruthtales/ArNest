"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  PERISTIWA_ANTREAN,
  ambilAntrean,
  buangDariAntrean,
  sudahKlaimUntuk,
  tambahKeAntrean,
  tandaiSudahKlaim,
} from "@/data/antrean-sinkron";
import { entriProfil } from "@/data/pemetaan-sinkron";
import { siapkanIdUuid } from "@/data/sinkronisasi";
import { jalankanSinkron, type KlienSinkron } from "@/data/sinkron-supabase";
import { isSupabaseTerkonfigurasi, supabase } from "@/data/supabase";
import { useArNest } from "@/features/keadaan";
import {
  PERISTIWA_MODE,
  bacaCapMode,
  bacaMode,
  terapkanMode,
} from "@/shared/mode-tampilan";

// Akun + sinkronisasi offline-first. Login Google hanya sekali di
// awal (butuh internet); sesudahnya sesi tersimpan di perangkat dan
// aplikasi terbuka tanpa login ulang saat offline. Belum login pun
// aplikasi bisa dipakai penuh — data lokal tidak dikunci di
// belakang login, dan ikut terunggah (klaim) saat pertama masuk.
// Tanpa env Supabase, statusnya jujur "tanpa-env" dan tidak ada
// tombol login yang berpura-pura berfungsi.

export type StatusSinkron =
  | "tanpa-env"
  | "belum-login"
  | "offline"
  | "menyinkron"
  | "tersinkron"
  | "gagal";

export interface PenggunaArNest {
  id: string;
  email: string;
  nama: string;
}

interface KonteksAkun {
  pengguna: PenggunaArNest | null;
  status: StatusSinkron;
  jumlahAntrean: number;
  terakhirSinkron: string | null;
  pesanGalat: string | null;
  masukGoogle: () => Promise<void>;
  masukDenganTokenGoogle: (idToken: string, nonce: string) => Promise<void>;
  keluar: () => Promise<void>;
  sinkronSekarang: (paksa?: boolean) => void;
}

const Konteks = createContext<KonteksAkun | null>(null);
const KUNCI_CACHE_PENGGUNA = "arnest-pengguna-cache-v1";

function bacaCachePengguna(): PenggunaArNest | null {
  try {
    const teks = localStorage.getItem(KUNCI_CACHE_PENGGUNA);
    return teks ? (JSON.parse(teks) as PenggunaArNest) : null;
  } catch {
    return null;
  }
}

// Jumlah antrean + cache pengguna dibaca sebagai store eksternal
// (pola yang sama dengan PenyediaArNest): server 0/null, klien
// membaca localStorage tanpa setState di effect.
function langgananAntrean(beriTahu: () => void): () => void {
  window.addEventListener(PERISTIWA_ANTREAN, beriTahu);
  return () => window.removeEventListener(PERISTIWA_ANTREAN, beriTahu);
}

let cachePenggunaKlien: PenggunaArNest | null | undefined;
function ambilCachePenggunaKlien(): PenggunaArNest | null {
  if (cachePenggunaKlien === undefined) {
    cachePenggunaKlien = bacaCachePengguna();
  }
  return cachePenggunaKlien;
}

function simpanCachePengguna(pengguna: PenggunaArNest | null): void {
  cachePenggunaKlien = pengguna;
  try {
    if (pengguna) {
      localStorage.setItem(KUNCI_CACHE_PENGGUNA, JSON.stringify(pengguna));
    } else {
      localStorage.removeItem(KUNCI_CACHE_PENGGUNA);
    }
  } catch {
    // Cache hanya untuk tampilan offline; sesi asli di Supabase.
  }
}

export function PenyediaAkun({ children }: { children: ReactNode }) {
  const { ambilKeadaan, gantiDariSinkron } = useArNest();
  const [penggunaSesi, setPengguna] = useState<PenggunaArNest | null>(null);
  const penggunaCache = useSyncExternalStore(
    langgananAntrean,
    ambilCachePenggunaKlien,
    () => null,
  );
  const pengguna = penggunaSesi ?? penggunaCache;
  const [status, setStatus] = useState<StatusSinkron>(
    isSupabaseTerkonfigurasi ? "belum-login" : "tanpa-env",
  );
  const jumlahAntrean = useSyncExternalStore(
    langgananAntrean,
    () => ambilAntrean().length,
    () => 0,
  );
  const [terakhirSinkron, setTerakhirSinkron] = useState<string | null>(null);
  const [pesanGalat, setPesanGalat] = useState<string | null>(null);
  const sedangSinkron = useRef(false);
  const penggunaRef = useRef<PenggunaArNest | null>(null);
  const modeDariServerRef = useRef<string | null>(null);
  // Tanda antrean yang terakhir selesai disinkronkan dengan entri
  // tertunda (skema server belum dimigrasi): pemicu otomatis tidak
  // mengulang antrean yang sama persis supaya tidak berputar;
  // tombol manual dan perubahan baru tetap mencoba lagi.
  const tandaTertundaRef = useRef<string | null>(null);

  const sinkronSekarang = useCallback((paksa = false) => {
    const penggunaAktif = penggunaRef.current;
    if (!supabase || !penggunaAktif || sedangSinkron.current) return;
    const tandaAntrean = ambilAntrean()
      .map((e) => `${e.tabel}:${e.id}:${e.diperbaruiPada}`)
      .join("|");
    if (!paksa && tandaAntrean && tandaAntrean === tandaTertundaRef.current) {
      return;
    }
    if (!navigator.onLine) {
      setStatus("offline");
      return;
    }
    sedangSinkron.current = true;
    setStatus("menyinkron");
    void (async () => {
      try {
        // Klaim pertama: id lokal ditulis ulang jadi UUID stabil
        // dan data NYATA lokal masuk antrean, tanpa duplikasi.
        // Bawaan kosong perangkat baru tidak diklaim (lihat
        // entriKlaim) dan jalankanSinkron menarik data server dulu
        // sebelum menulis, jadi data akun tidak tertimpa.
        const klaimPertama = !sudahKlaimUntuk(penggunaAktif.id);
        if (klaimPertama) {
          gantiDariSinkron(siapkanIdUuid(ambilKeadaan()));
        }
        const hasil = await jalankanSinkron(
          supabase as unknown as KlienSinkron,
          penggunaAktif.id,
          ambilKeadaan(),
          ambilAntrean(),
          bacaMode(),
          bacaCapMode(),
          klaimPertama
            ? { klaimPertamaPada: new Date().toISOString() }
            : {},
        );
        buangDariAntrean(hasil.terkirim);
        if (hasil.entriUlang.length > 0) tambahKeAntrean(hasil.entriUlang);
        gantiDariSinkron(hasil.keadaan);
        if (hasil.modeDariServer) {
          modeDariServerRef.current =
            hasil.keadaan.pengaturanDiperbaruiPada ?? null;
          terapkanMode(
            hasil.modeDariServer,
            hasil.keadaan.pengaturanDiperbaruiPada ??
              new Date().toISOString(),
          );
        }
        tandaiSudahKlaim(penggunaAktif.id);
        setTerakhirSinkron(new Date().toISOString());
        if (hasil.tertunda.length > 0) {
          tandaTertundaRef.current = ambilAntrean()
            .map((e) => `${e.tabel}:${e.id}:${e.diperbaruiPada}`)
            .join("|");
          setPesanGalat(
            "Sebagian perubahan menunggu pembaruan database (migrasi 000004) dan tetap aman di antrean perangkat ini.",
          );
          setStatus("gagal");
        } else {
          tandaTertundaRef.current = null;
          setPesanGalat(null);
          setStatus(ambilAntrean().length > 0 ? "offline" : "tersinkron");
        }
      } catch (galat) {
        // Gagal sinkron tidak mengunci aplikasi: data lokal tetap
        // utuh, antrean tetap tersimpan untuk percobaan berikutnya.
        setPesanGalat(
          galat instanceof Error ? galat.message : "Sinkronisasi gagal.",
        );
        setStatus(navigator.onLine ? "gagal" : "offline");
      } finally {
        sedangSinkron.current = false;
      }
    })();
  }, [ambilKeadaan, gantiDariSinkron]);

  useEffect(() => {
    const padaAntrean = () => {
      sinkronSekarang();
    };
    const padaOnline = () => sinkronSekarang();
    const padaOffline = () => {
      if (penggunaRef.current) setStatus("offline");
    };
    const padaMode = () => {
      // Mode yang baru diterapkan dari server tidak perlu dikirim
      // balik; pilihan pengguna sendiri masuk antrean profiles.
      if (bacaCapMode() === modeDariServerRef.current) return;
      tambahKeAntrean([
        entriProfil(ambilKeadaan(), bacaMode(), new Date().toISOString()),
      ]);
    };
    window.addEventListener(PERISTIWA_ANTREAN, padaAntrean);
    window.addEventListener(PERISTIWA_MODE, padaMode);
    window.addEventListener("online", padaOnline);
    window.addEventListener("offline", padaOffline);
    return () => {
      window.removeEventListener(PERISTIWA_ANTREAN, padaAntrean);
      window.removeEventListener(PERISTIWA_MODE, padaMode);
      window.removeEventListener("online", padaOnline);
      window.removeEventListener("offline", padaOffline);
    };
  }, [ambilKeadaan, sinkronSekarang]);

  useEffect(() => {
    if (!supabase) return;
    const cache = ambilCachePenggunaKlien();
    if (cache) {
      // Tampilan memakai cache (store eksternal); sesi asli
      // menyusul dari getSession/onAuthStateChange di bawah.
      penggunaRef.current = cache;
    }
    const terapkanSesi = (
      sesi: {
        user: {
          id: string;
          email?: string;
          user_metadata?: Record<string, unknown>;
        };
      } | null,
    ) => {
      if (sesi) {
        const namaMeta = sesi.user.user_metadata?.full_name;
        const penggunaBaru: PenggunaArNest = {
          id: sesi.user.id,
          email: sesi.user.email ?? "",
          nama: typeof namaMeta === "string" ? namaMeta : "",
        };
        penggunaRef.current = penggunaBaru;
        setPengguna(penggunaBaru);
        simpanCachePengguna(penggunaBaru);
        sinkronSekarang();
      } else if (navigator.onLine) {
        // Online tapi tidak ada sesi: memang belum/ tidak lagi
        // login. Offline sesi tidak disentuh supaya aplikasi tetap
        // terbuka sebagai pengguna yang sama.
        penggunaRef.current = null;
        setPengguna(null);
        simpanCachePengguna(null);
        setStatus("belum-login");
      }
    };
    void supabase.auth.getSession().then(({ data }) => {
      terapkanSesi(data.session);
    });
    const { data: langganan } = supabase.auth.onAuthStateChange(
      (_peristiwa, sesi) => terapkanSesi(sesi),
    );
    return () => langganan.subscription.unsubscribe();
  }, [sinkronSekarang]);

  const masukGoogle = useCallback(async () => {
    if (!supabase) return;
    setPesanGalat(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setPesanGalat(`Gagal memulai login Google: ${error.message}`);
  }, []);

  // Jalur utama: ID token dari GIS (picker langsung dari domain
  // ArNest) diverifikasi Supabase; sesi hasil sama persis dengan
  // alur redirect, jadi klaim + sinkron berjalan seperti biasa
  // lewat onAuthStateChange.
  const masukDenganTokenGoogle = useCallback(
    async (idToken: string, nonce: string) => {
      if (!supabase) return;
      setPesanGalat(null);
      const { error } = await supabase.auth.signInWithIdToken({
        provider: "google",
        token: idToken,
        nonce,
      });
      if (error) {
        setPesanGalat(
          `Login Google gagal: ${error.message}. Coba lagi, atau muat ulang halaman untuk memakai jalur cadangan.`,
        );
      }
    },
    [],
  );

  const keluar = useCallback(async () => {
    // Keluar tidak menghapus data lokal: aplikasi tetap bisa dipakai
    // offline, antrean menunggu login berikutnya.
    if (supabase) await supabase.auth.signOut();
    penggunaRef.current = null;
    setPengguna(null);
    simpanCachePengguna(null);
    setStatus(isSupabaseTerkonfigurasi ? "belum-login" : "tanpa-env");
  }, []);

  const nilai = useMemo(
    () => ({
      pengguna,
      status,
      jumlahAntrean,
      terakhirSinkron,
      pesanGalat,
      masukGoogle,
      masukDenganTokenGoogle,
      keluar,
      sinkronSekarang,
    }),
    [
      pengguna,
      status,
      jumlahAntrean,
      terakhirSinkron,
      pesanGalat,
      masukGoogle,
      masukDenganTokenGoogle,
      keluar,
      sinkronSekarang,
    ],
  );

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}

export function useAkun(): KonteksAkun {
  const konteks = useContext(Konteks);
  if (!konteks) {
    throw new Error("useAkun harus dipakai di dalam PenyediaAkun.");
  }
  return konteks;
}
