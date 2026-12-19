"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon, type NamaIkon } from "./Ikon";

const TAB: { href: string; label: string; ikon: NamaIkon }[] = [
  { href: "/", label: "Beranda", ikon: "beranda" },
  { href: "/transaksi", label: "Transaksi", ikon: "transaksi" },
  { href: "/rekap", label: "Rekap", ikon: "rekap" },
  { href: "/tabungan", label: "Tabungan", ikon: "tabungan" },
  { href: "/lainnya", label: "Lainnya", ikon: "lainnya" },
];

// Navigasi bawah melayang berbentuk pil kaca: ikon + label,
// tab aktif berpil emas lembut. Di desktop tetap terpusat dengan
// lebar masuk akal, bukan membentang selebar layar.
export function NavigasiBawah() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <ul className="kartu-kaca kaca-melayang mx-auto grid max-w-xl grid-cols-5 gap-1 rounded-full p-1.5">
        {TAB.map((tab) => {
          const aktif = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={aktif ? "page" : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-full px-1 py-1.5 text-[11px] leading-none transition active:scale-95 ${
                  aktif
                    ? "bg-gradient-to-b from-emas to-emas/85 font-bold text-kanvas shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_14px_28px_-12px_var(--arnest-bayangan)]"
                    : "text-redup opacity-70"
                }`}
              >
                <Ikon
                  nama={tab.ikon}
                  className={aktif ? "h-6 w-6" : "h-[22px] w-[22px]"}
                />
                {tab.label}
                {aktif ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 h-1 w-1 rounded-full bg-kanvas/70"
                  />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

// Tombol tambah melayang (FAB) di atas navigasi: jalan tercepat
// mencatat, pola umum aplikasi keuangan ponsel.
export function TombolTambahMelayang({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="fixed bottom-28 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-emas to-emas/85 text-kanvas shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_18px_36px_-14px_var(--arnest-bayangan)] transition active:scale-95 sm:right-[max(1.5rem,calc(50%-36rem))]"
    >
      <Ikon nama="tambah" className="h-7 w-7" />
    </button>
  );
}
