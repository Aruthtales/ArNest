"use client";

import type { JenisTransaksi, TemplateCatat } from "@/domain/tipe";
import { buatId } from "@/data/keadaan-awal";
import {
  catatDariTemplate,
  hapusTransaksi,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import { tampilkanToast } from "@/shared/komponen/formulir";

export const LABEL_JENIS_TEMPLATE: Record<JenisTransaksi, string> = {
  masuk: "Pemasukan",
  keluar: "Pengeluaran",
  jajan: "Jajan",
};

const IKON_JENIS: Record<JenisTransaksi, NamaIkon> = {
  masuk: "masuk",
  keluar: "keluar",
  jajan: "jajan",
};

const KELAS_JENIS: Record<JenisTransaksi, string> = {
  masuk: "text-masuk",
  keluar: "text-keluar",
  jajan: "text-jajan",
};

// Chip template sekali ketuk: langsung tercatat hari ini, toast
// memberi Urungkan yang menghapus tepat catatan itu.
export function ChipTemplate({
  template,
  onTercatat,
}: {
  template: TemplateCatat;
  onTercatat?: () => void;
}) {
  const { keadaan, terapkan } = useArNest();
  const kategori = template.kategoriId
    ? keadaan.kategori.find((item) => item.id === template.kategoriId)
    : undefined;
  const dompet = keadaan.dompet.find((item) => item.id === template.dompetId);
  const judul =
    template.keterangan ||
    kategori?.nama ||
    LABEL_JENIS_TEMPLATE[template.jenis];

  function pakai() {
    const idTransaksi = buatId();
    try {
      terapkan((sekarang) =>
        catatDariTemplate(sekarang, template.id, new Date(), idTransaksi),
      );
    } catch (kesalahan) {
      tampilkanToast(
        kesalahan instanceof Error ? kesalahan.message : "Gagal mencatat.",
      );
      return;
    }
    tampilkanToast(`${judul} tercatat`, {
      label: "Urungkan",
      onAksi: () =>
        terapkan((sekarang) => hapusTransaksi(sekarang, idTransaksi)),
    });
    onTercatat?.();
  }

  return (
    <button
      type="button"
      onClick={pakai}
      aria-label={`Catat kilat ${judul} ${tampilRupiah(template.nominal)}`}
      className="flex min-h-11 items-center gap-2.5 rounded-full border border-garis bg-kanvas/30 py-1.5 pl-2 pr-4 text-left transition active:scale-[0.97] active:bg-emas/15"
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-kanvas/50 ${KELAS_JENIS[template.jenis]}`}
      >
        <Ikon nama={IKON_JENIS[template.jenis]} className="h-4 w-4" />
      </span>
      <span className="min-w-0">
        <span className="block max-w-36 truncate text-sm font-medium leading-tight">
          {judul}
        </span>
        <span className="block text-xs leading-tight text-redup">
          {tampilRupiah(template.nominal)}
          {dompet ? ` · ${dompet.nama}` : ""}
        </span>
      </span>
    </button>
  );
}

// Baris chip template untuk form catat; kosong = tidak tampil.
export function BarisTemplateCepat({
  onTercatat,
}: {
  onTercatat?: () => void;
}) {
  const { keadaan } = useArNest();
  if (keadaan.template.length === 0) return null;
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-redup">
        <Ikon nama="kilat" className="h-3.5 w-3.5 text-emas" />
        Catat kilat
      </p>
      <div className="flex flex-wrap gap-2">
        {keadaan.template.map((template) => (
          <ChipTemplate
            key={template.id}
            template={template}
            onTercatat={onTercatat}
          />
        ))}
      </div>
    </div>
  );
}
