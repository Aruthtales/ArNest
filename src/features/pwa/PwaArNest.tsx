"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Ikon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import { TombolHalus, tampilkanToast } from "@/shared/komponen/formulir";

// PWA ArNest: registrasi service worker (offline penuh setelah
// kunjungan pertama), pemberitahuan versi baru yang terkendali,
// dan kartu pasang aplikasi yang sopan di Lainnya.

interface PeristiwaPasang extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let peristiwaPasangTertunda: PeristiwaPasang | null = null;
const pendengarPasang = new Set<() => void>();

function beriTahuPasang() {
  for (const pendengar of pendengarPasang) pendengar();
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (peristiwa) => {
    peristiwa.preventDefault();
    peristiwaPasangTertunda = peristiwa as PeristiwaPasang;
    beriTahuPasang();
  });
  window.addEventListener("appinstalled", () => {
    peristiwaPasangTertunda = null;
    beriTahuPasang();
  });
}

function langgananPasang(beriTahu: () => void): () => void {
  pendengarPasang.add(beriTahu);
  return () => {
    pendengarPasang.delete(beriTahu);
  };
}

function isSudahTerpasang(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

// Registrasi service worker + banner versi baru. Hanya produksi:
// di dev, cache service worker hanya mengganggu.
export function PwaArNest() {
  const [registrasi, setRegistrasi] =
    useState<ServiceWorkerRegistration | null>(null);
  const [adaVersiBaru, setAdaVersiBaru] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    let dibatalkan = false;

    const padaControllerBerubah = () => {
      window.location.reload();
    };

    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        if (dibatalkan) return;
        setRegistrasi(reg);
        if (reg.waiting && navigator.serviceWorker.controller) {
          setAdaVersiBaru(true);
        }
        reg.addEventListener("updatefound", () => {
          const pekerjaBaru = reg.installing;
          if (!pekerjaBaru) return;
          pekerjaBaru.addEventListener("statechange", () => {
            if (
              pekerjaBaru.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              setAdaVersiBaru(true);
            }
          });
        });
      })
      .catch(() => {
        // Gagal mendaftar tidak mengunci aplikasi; web tetap jalan.
      });

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      padaControllerBerubah,
    );
    return () => {
      dibatalkan = true;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        padaControllerBerubah,
      );
    };
  }, []);

  if (!adaVersiBaru) return null;
  return (
    <div
      role="status"
      className="toast-masuk fixed bottom-28 left-0 right-0 z-50 mx-auto flex w-max max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-garis bg-kanvas/90 py-2 pl-5 pr-2 text-sm font-medium shadow-[0_18px_40px_-18px_var(--arnest-bayangan)] backdrop-blur"
    >
      <span className="min-w-0 truncate">Versi baru ArNest tersedia</span>
      <button
        type="button"
        onClick={() => {
          registrasi?.waiting?.postMessage("SKIP_WAITING");
          setAdaVersiBaru(false);
        }}
        className="min-h-11 shrink-0 rounded-full bg-emas/15 px-4 py-2 font-semibold text-emas transition active:scale-[0.97]"
      >
        Muat ulang
      </button>
      <button
        type="button"
        aria-label="Tutup pemberitahuan versi baru"
        onClick={() => setAdaVersiBaru(false)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-redup transition active:scale-95"
      >
        <Ikon nama="tutup" className="h-4 w-4" />
      </button>
    </div>
  );
}

// Kartu pasang aplikasi di Lainnya: tombol pasang bila browser
// menawarkan, petunjuk manual bila tidak, dan status jujur bila
// sudah terpasang. Tidak ada banner yang mengganggu.
export function KartuPasangAplikasi() {
  const bisaPasang = useSyncExternalStore(
    langgananPasang,
    () => peristiwaPasangTertunda !== null,
    () => false,
  );
  const terpasang = useSyncExternalStore(
    langgananPasang,
    () => isSudahTerpasang(),
    () => false,
  );

  async function pasang() {
    if (!peristiwaPasangTertunda) return;
    await peristiwaPasangTertunda.prompt();
    const pilihan = await peristiwaPasangTertunda.userChoice;
    if (pilihan.outcome === "accepted") {
      peristiwaPasangTertunda = null;
      beriTahuPasang();
      tampilkanToast("ArNest terpasang di perangkat ini");
    }
  }

  return (
    <Kartu
      judul="Pasang aplikasi"
      keterangan="Layar utama + offline penuh"
      ikon="unduh"
    >
      {terpasang ? (
        <p className="flex items-center gap-2 text-sm text-redup">
          <span className="text-emas">
            <Ikon nama="centang" className="h-4 w-4" />
          </span>
          ArNest sudah terpasang di perangkat ini dan bisa dibuka
          tanpa internet.
        </p>
      ) : bisaPasang ? (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-redup">
            Pasang ArNest di layar utama supaya terbuka seperti
            aplikasi dan tetap berfungsi penuh tanpa internet.
          </p>
          <TombolHalus onClick={() => void pasang()}>
            <Ikon nama="unduh" className="h-4 w-4" />
            Pasang ArNest
          </TombolHalus>
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-redup">
          ArNest bisa dipasang dari menu browser: Chrome memakai
          &ldquo;Pasang aplikasi&rdquo; / &ldquo;Tambahkan ke layar
          utama&rdquo;, Safari memakai tombol Bagikan lalu
          &ldquo;Tambahkan ke Layar Utama&rdquo;. Setelah kunjungan
          pertama, aplikasi tetap terbuka dan berfungsi tanpa
          internet.
        </p>
      )}
    </Kartu>
  );
}
