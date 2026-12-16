"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TAB = [
  { href: "/", label: "Beranda" },
  { href: "/transaksi", label: "Transaksi" },
  { href: "/rekap", label: "Rekap" },
  { href: "/tabungan", label: "Tabungan" },
  { href: "/lainnya", label: "Lainnya" },
] as const;

export function NavigasiBawah() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-white/10 bg-kanvas/90 backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {TAB.map((tab) => {
          const aktif = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={aktif ? "page" : undefined}
                className={`block px-1 py-3 text-center text-xs ${
                  aktif ? "font-semibold text-emas" : "text-ivory/70"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
