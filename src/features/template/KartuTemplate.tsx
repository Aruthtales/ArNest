"use client";

import { useState } from "react";
import type { TemplateCatat } from "@/domain/tipe";
import { hapusTemplate, pulihkanTemplate } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Ikon } from "@/shared/komponen/Ikon";
import { Kartu, KeadaanKosong } from "@/shared/komponen/Kartu";
import {
  DialogKonfirmasi,
  TombolHalus,
  TombolIkon,
  tampilkanToast,
} from "@/shared/komponen/formulir";
import { FormTemplate } from "./FormTemplate";
import { ChipTemplate, LABEL_JENIS_TEMPLATE } from "./TemplateCepat";

// Kartu catat kilat di Beranda: template sekali ketuk langsung
// tercatat. Kosong pada awalnya — ajakan membuat, tanpa contoh
// yang mengarang kebiasaan pengguna.
export function KartuTemplate() {
  const { keadaan, terapkan } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [akanDihapus, setAkanDihapus] = useState<TemplateCatat | null>(null);

  return (
    <Kartu
      judul="Catat kilat"
      keterangan="Sekali ketuk langsung tercatat"
      ikon="kilat"
      aksi={
        <TombolHalus onClick={() => setFormTerbuka(true)}>
          <Ikon nama="tambah" className="h-4 w-4" />
          Template
        </TombolHalus>
      }
    >
      {keadaan.template.length === 0 ? (
        <KeadaanKosong
          judul="Belum ada template"
          keterangan="Simpan catatan yang sering berulang — misalnya jajan harian — lalu catat sekali ketuk dari sini."
        />
      ) : (
        <ul className="space-y-1">
          {keadaan.template.map((template) => (
            <li key={template.id} className="flex items-center gap-1">
              <ChipTemplate template={template} />
              <span className="flex-1" />
              <TombolIkon
                label={`Hapus template ${template.keterangan || LABEL_JENIS_TEMPLATE[template.jenis]}`}
                bahaya
                onClick={() => setAkanDihapus(template)}
              >
                <Ikon nama="sampah" className="h-5 w-5" />
              </TombolIkon>
            </li>
          ))}
        </ul>
      )}

      {formTerbuka ? (
        <FormTemplate onTutup={() => setFormTerbuka(false)} />
      ) : null}

      {akanDihapus ? (
        <DialogKonfirmasi
          judul="Hapus template ini?"
          keterangan={`${akanDihapus.keterangan || LABEL_JENIS_TEMPLATE[akanDihapus.jenis]} · ${tampilRupiah(akanDihapus.nominal)} akan dihapus dari catat kilat.`}
          onBatal={() => setAkanDihapus(null)}
          onYa={() => {
            const terhapus = akanDihapus;
            terapkan((sekarang) => hapusTemplate(sekarang, terhapus.id));
            setAkanDihapus(null);
            tampilkanToast("Template dihapus", {
              label: "Urungkan",
              onAksi: () =>
                terapkan((sekarang) =>
                  pulihkanTemplate(sekarang, terhapus),
                ),
            });
          }}
        />
      ) : null}
    </Kartu>
  );
}
