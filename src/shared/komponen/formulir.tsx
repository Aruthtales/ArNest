"use client";

import type { ReactNode } from "react";

// Potongan formulir bersama: gaya satu keluarga indigo-ivory-emas,
// target sentuh nyaman di ponsel, label selalu terlihat.

export const kelasInput =
  "w-full rounded-xl border border-garis bg-kanvas/40 px-3 py-2.5 text-base text-teks outline-none focus:border-emas";

export function Bidang({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-teks/70">
        {label}
      </span>
      {children}
    </label>
  );
}

export function TombolUtama({
  children,
  onClick,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="w-full rounded-full bg-emas px-4 py-3 font-semibold text-kanvas"
    >
      {children}
    </button>
  );
}

export function TombolHalus({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-garis px-3 py-1.5 text-sm text-teks/80"
    >
      {children}
    </button>
  );
}

export function PesanGalat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p role="alert" className="rounded-xl border border-garis px-3 py-2 text-sm">
      {pesan}
    </p>
  );
}

// Lembar formulir melayang di atas navigasi bawah, ala bottom sheet
// ponsel. Tutup lewat tombol Batal atau ketuk latar.
export function LembarFormulir({
  judul,
  onTutup,
  children,
}: {
  judul: string;
  onTutup: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center"
      onClick={onTutup}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        className="kartu-kaca max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 pb-8 sm:rounded-3xl"
        onClick={(peristiwa) => peristiwa.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{judul}</h2>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="rounded-full border border-garis px-3 py-1 text-sm"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Parse isian nominal dari input teks: hanya digit, integer rupiah.
export function parseNominal(teks: string): number {
  const digit = teks.replace(/[^\d]/g, "");
  return digit ? Number(digit) : 0;
}
