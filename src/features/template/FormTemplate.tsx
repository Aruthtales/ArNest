"use client";

import { useState } from "react";
import type { JenisTransaksi } from "@/domain/tipe";
import { pilihanTerakhir, tambahTemplate } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import {
  Bidang,
  LembarFormulir,
  PesanGalat,
  PilihanSegmen,
  TombolUtama,
  formatIsianNominal,
  kelasInput,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";
import { LABEL_JENIS_TEMPLATE } from "./TemplateCepat";

const PILIHAN_JENIS: { nilai: JenisTransaksi; label: string; ikon: NamaIkon }[] =
  [
    { nilai: "masuk", label: "Masuk", ikon: "masuk" },
    { nilai: "keluar", label: "Keluar", ikon: "keluar" },
    { nilai: "jajan", label: "Jajan", ikon: "jajan" },
  ];

// Buat template catat kilat. Mulai kosong: tidak ada template
// contoh yang mengarang kebiasaan Zennn.
export function FormTemplate({ onTutup }: { onTutup: () => void }) {
  const { keadaan, terapkan } = useArNest();
  const [jenis, setJenis] = useState<JenisTransaksi>("jajan");
  const [nominal, setNominal] = useState("");
  const terakhirAwal = pilihanTerakhir(keadaan, "jajan");
  const [dompetId, setDompetId] = useState(
    terakhirAwal?.dompetId ?? keadaan.dompet[0]?.id ?? "",
  );
  const [kategoriId, setKategoriId] = useState<string>(
    terakhirAwal?.kategoriId ?? "",
  );
  const [keterangan, setKeterangan] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const kategoriSesuai = keadaan.kategori.filter(
    (item) => item.jenis === jenis,
  );

  function gantiJenis(nilai: JenisTransaksi) {
    setJenis(nilai);
    const terakhir = pilihanTerakhir(keadaan, nilai);
    setKategoriId(terakhir?.kategoriId ?? "");
    if (terakhir) setDompetId(terakhir.dompetId);
  }

  function simpan() {
    try {
      terapkan((sekarang) =>
        tambahTemplate(sekarang, {
          jenis,
          nominal: parseNominal(nominal),
          dompetId,
          kategoriId: kategoriId || null,
          keterangan: keterangan.trim(),
        }),
      );
      tampilkanToast("Template tersimpan");
      onTutup();
    } catch (kesalahan) {
      setGalat(
        kesalahan instanceof Error ? kesalahan.message : "Gagal menyimpan.",
      );
    }
  }

  return (
    <LembarFormulir judul="Template catat kilat" onTutup={onTutup}>
      <form
        className="space-y-5"
        onSubmit={(peristiwa) => {
          peristiwa.preventDefault();
          simpan();
        }}
      >
        <PilihanSegmen
          label="Jenis template"
          nilai={jenis}
          onPilih={gantiJenis}
          pilihan={PILIHAN_JENIS.map((pilihan) => ({
            nilai: pilihan.nilai,
            label: pilihan.label,
            ikon: <Ikon nama={pilihan.ikon} className="h-4 w-4" />,
          }))}
        />
        <Bidang label="Nominal (Rp)">
          <input
            className={`${kelasInput} text-center text-2xl font-bold`}
            inputMode="numeric"
            placeholder="mis. 10.000"
            value={nominal}
            onChange={(peristiwa) =>
              setNominal(formatIsianNominal(peristiwa.target.value))
            }
            autoFocus
          />
        </Bidang>
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-redup">
            Kategori
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={kategoriId === ""}
              onClick={() => setKategoriId("")}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm transition ${
                kategoriId === ""
                  ? "border-emas bg-emas/15 font-semibold text-emas"
                  : "border-garis text-redup"
              }`}
            >
              Tanpa kategori
            </button>
            {kategoriSesuai.map((kategori) => {
              const aktif = kategoriId === kategori.id;
              return (
                <button
                  key={kategori.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setKategoriId(kategori.id)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
                    aktif
                      ? "border-emas bg-emas/15 font-semibold text-emas"
                      : "border-garis"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: kategori.warna }}
                  />
                  {kategori.nama}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold tracking-wide text-redup">
            Dompet
          </p>
          <div className="flex flex-wrap gap-2">
            {keadaan.dompet.map((dompet) => {
              const aktif = dompetId === dompet.id;
              return (
                <button
                  key={dompet.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setDompetId(dompet.id)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
                    aktif
                      ? "border-emas bg-emas/15 font-semibold text-emas"
                      : "border-garis"
                  }`}
                >
                  <Ikon nama="dompet" className="h-4 w-4" />
                  {dompet.nama}
                </button>
              );
            })}
          </div>
        </div>
        <Bidang label="Keterangan">
          <input
            className={kelasInput}
            placeholder={`mis. ${LABEL_JENIS_TEMPLATE[jenis].toLowerCase()} rutin`}
            value={keterangan}
            onChange={(peristiwa) => setKeterangan(peristiwa.target.value)}
          />
        </Bidang>
        <PesanGalat pesan={galat} />
        <TombolUtama type="submit">
          <Ikon nama="kilat" className="h-5 w-5" />
          Simpan template
        </TombolUtama>
      </form>
    </LembarFormulir>
  );
}
