"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Ikon } from "./Ikon";

// Potongan formulir bersama: gaya satu keluarga indigo-ivory-emas,
// target sentuh ≥44px di ponsel, label selalu terlihat.

export const kelasInput =
  "min-h-11 w-full rounded-2xl border border-garis bg-kanvas/40 px-3.5 py-2.5 text-base text-teks outline-none transition placeholder:text-redup focus:border-emas focus:ring-2 focus:ring-emas/25";

export function Bidang({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold tracking-wide text-redup">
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
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emas px-5 py-3 font-semibold text-kanvas shadow-[0_14px_30px_-14px_var(--arnest-bayangan)] transition active:scale-[0.99]"
    >
      {children}
    </button>
  );
}

export function TombolKedua({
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
      className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-garis bg-kanvas/30 px-5 py-3 font-semibold transition active:scale-[0.99]"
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
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-garis bg-kanvas/30 px-4 py-2 text-sm font-medium text-teks/85 transition active:scale-[0.98]"
    >
      {children}
    </button>
  );
}

// Tombol ikon kecil untuk aksi baris (ubah/hapus): target 44px.
export function TombolIkon({
  label,
  bahaya = false,
  onClick,
  children,
}: {
  label: string;
  bahaya?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
        bahaya
          ? "text-bahaya hover:bg-bahaya/10 active:bg-bahaya/20"
          : "text-redup hover:bg-teks/5 active:bg-teks/10"
      }`}
    >
      {children}
    </button>
  );
}

export function PesanGalat({ pesan }: { pesan: string | null }) {
  if (!pesan) return null;
  return (
    <p
      role="alert"
      className="rounded-2xl border border-bahaya/40 bg-bahaya/10 px-4 py-3 text-sm"
    >
      {pesan}
    </p>
  );
}

// Pilihan tersegmentasi bersama (jenis transaksi, periode, mode):
// wadah kaca, pilihan aktif emas, ikon opsional.
export function PilihanSegmen<T extends string>({
  label,
  pilihan,
  nilai,
  onPilih,
}: {
  label: string;
  pilihan: { nilai: T; label: string; ikon?: ReactNode }[];
  nilai: T;
  onPilih: (nilai: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-1 rounded-full border border-garis bg-kanvas/35 p-1"
      style={{ gridTemplateColumns: `repeat(${pilihan.length}, 1fr)` }}
    >
      {pilihan.map((item) => {
        const aktif = nilai === item.nilai;
        return (
          <button
            key={item.nilai}
            type="button"
            role="radio"
            aria-checked={aktif}
            onClick={() => onPilih(item.nilai)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-sm transition ${
              aktif
                ? "bg-emas font-semibold text-kanvas shadow-[0_10px_24px_-12px_var(--arnest-bayangan)]"
                : "text-redup"
            }`}
          >
            {item.ikon}
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// Lembar formulir melayang ala bottom sheet ponsel: pegangan di
// atas, latar blur, tutup lewat tombol atau ketuk latar.
export function LembarFormulir({
  judul,
  onTutup,
  children,
}: {
  judul: string;
  onTutup: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const tangani = (peristiwa: KeyboardEvent) => {
      if (peristiwa.key === "Escape") onTutup();
    };
    window.addEventListener("keydown", tangani);
    return () => window.removeEventListener("keydown", tangani);
  }, [onTutup]);

  // Portal ke body: kartu kaca memakai backdrop-filter yang menjadi
  // containing block bagi keturunan fixed, jadi lembar yang dirender
  // di dalam kartu akan terjebak di kotak kartu itu.
  return createPortal(
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onTutup}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={judul}
        className="kartu-kaca lembar-pekat lembar-masuk flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-[2rem] sm:rounded-[2rem]"
        onClick={(peristiwa) => peristiwa.stopPropagation()}
      >
        <div className="shrink-0 px-6 pt-3 sm:pt-6">
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-teks/20 sm:hidden"
          />
          <div className="flex items-center justify-between gap-3 pb-4">
            <h2 className="text-xl font-bold tracking-tight">{judul}</h2>
            <TombolIkon label="Tutup" onClick={onTutup}>
              <Ikon nama="tutup" />
            </TombolIkon>
          </div>
        </div>
        {/* Isi digulir di sini (.isi-lembar), bukan di wadah luar:
            overflow:hidden .kartu-kaca mengalahkan utility
            overflow-y-auto sehingga sheet lama tidak bisa
            digulir sama sekali di HP. */}
        <div className="isi-lembar min-h-0 px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Dialog konfirmasi pengganti window.confirm: sekeluarga visual
// dengan aplikasi, tombol bahaya jelas, batal selalu aman.
export function DialogKonfirmasi({
  judul,
  keterangan,
  labelYa = "Ya, hapus",
  onBatal,
  onYa,
}: {
  judul: string;
  keterangan: string;
  labelYa?: string;
  onBatal: () => void;
  onYa: () => void;
}) {
  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onBatal}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={judul}
        className="kartu-kaca lembar-pekat lembar-masuk isi-lembar max-h-[92dvh] w-full max-w-sm rounded-t-[2rem] p-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:rounded-[2rem]"
        onClick={(peristiwa) => peristiwa.stopPropagation()}
      >
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bahaya/12 text-bahaya">
            <Ikon nama="sampah" className="h-6 w-6" />
          </span>
          <h2 className="pt-4 text-lg font-bold tracking-tight">{judul}</h2>
          <p className="pt-1 text-sm leading-relaxed text-redup">
            {keterangan}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-6">
          <TombolKedua onClick={onBatal}>Batal</TombolKedua>
          <button
            type="button"
            onClick={onYa}
            className="flex min-h-12 items-center justify-center rounded-full bg-bahaya px-5 py-3 font-semibold text-kanvas transition active:scale-[0.99]"
          >
            {labelYa}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Toast ringkas: form yang tersimpan memberi umpan balik, bukan
// diam-diam tertutup. Dipicu lewat peristiwa jendela supaya form
// mana pun bisa memanggilnya tanpa prop drilling. Toast boleh
// membawa satu aksi (mis. Urungkan setelah hapus); toast beraksi
// tinggal lebih lama supaya sempat diketuk.
const PERISTIWA_TOAST = "arnest-toast";

export interface AksiToast {
  label: string;
  onAksi: () => void;
}

interface IsiToast {
  pesan: string;
  aksi?: AksiToast;
}

export function tampilkanToast(pesan: string, aksi?: AksiToast) {
  window.dispatchEvent(
    new CustomEvent<IsiToast>(PERISTIWA_TOAST, { detail: { pesan, aksi } }),
  );
}

export function ToastArNest() {
  const [isi, setIsi] = useState<IsiToast | null>(null);

  useEffect(() => {
    let pewaktu: number | undefined;
    const tangani = (peristiwa: Event) => {
      const detail = (peristiwa as CustomEvent<IsiToast>).detail;
      setIsi(detail);
      window.clearTimeout(pewaktu);
      pewaktu = window.setTimeout(
        () => setIsi(null),
        detail.aksi ? 6500 : 2600,
      );
    };
    window.addEventListener(PERISTIWA_TOAST, tangani);
    return () => {
      window.removeEventListener(PERISTIWA_TOAST, tangani);
      window.clearTimeout(pewaktu);
    };
  }, []);

  if (!isi) return null;
  return (
    <div
      role="status"
      className="toast-masuk kaca-melayang fixed bottom-28 left-0 right-0 z-50 mx-auto flex w-max max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-garis py-2 pl-5 pr-2 text-sm font-medium"
    >
      <span className="text-emas">
        <Ikon nama="centang" className="h-4 w-4" />
      </span>
      <span className="min-w-0 truncate">{isi.pesan}</span>
      {isi.aksi ? (
        <button
          type="button"
          onClick={() => {
            isi.aksi?.onAksi();
            setIsi(null);
          }}
          className="min-h-11 shrink-0 rounded-full bg-emas/15 px-4 py-2 font-semibold text-emas transition active:scale-[0.97]"
        >
          {isi.aksi.label}
        </button>
      ) : (
        <span className="pr-3" />
      )}
    </div>
  );
}

// Parse isian nominal dari input teks: hanya digit, integer rupiah.
export function parseNominal(teks: string): number {
  const digit = teks.replace(/[^\d]/g, "");
  return digit ? Number(digit) : 0;
}

// Format isian nominal sambil mengetik: 15000 -> 15.000.
export function formatIsianNominal(teks: string): string {
  const digit = teks.replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
  return digit.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
