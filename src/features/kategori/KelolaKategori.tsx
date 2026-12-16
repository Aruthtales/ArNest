"use client";

import { useState } from "react";
import type { JenisTransaksi, Kategori } from "@/domain/tipe";
import {
  hapusKategori,
  tambahKategori,
  ubahKategori,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { Kartu } from "@/shared/komponen/Kartu";
import {
  Bidang,
  LembarFormulir,
  PesanGalat,
  TombolHalus,
  TombolUtama,
  kelasInput,
} from "@/shared/komponen/formulir";

const LABEL_JENIS: Record<JenisTransaksi, string> = {
  masuk: "Pemasukan",
  keluar: "Pengeluaran",
  jajan: "Jajan",
};

// Warna kategori pilihan: pastel muted satu keluarga indigo-ivory-
// emas supaya tidak saling tabrakan di mode mana pun.
const PILIHAN_WARNA = [
  "#7fa374",
  "#c08a68",
  "#7d97bd",
  "#9a82b8",
  "#bc7f98",
  "#b89b5e",
  "#7aa5a0",
  "#a8a29a",
];

export function KelolaKategori() {
  const { keadaan, terapkan } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [sedangDiubah, setSedangDiubah] = useState<Kategori | null>(null);
  const [nama, setNama] = useState("");
  const [jenis, setJenis] = useState<JenisTransaksi>("jajan");
  const [warna, setWarna] = useState(PILIHAN_WARNA[0]);
  const [galat, setGalat] = useState<string | null>(null);

  function bukaForm(kategori?: Kategori) {
    setSedangDiubah(kategori ?? null);
    setNama(kategori?.nama ?? "");
    setJenis(kategori?.jenis ?? "jajan");
    setWarna(kategori?.warna ?? PILIHAN_WARNA[0]);
    setGalat(null);
    setFormTerbuka(true);
  }

  function simpan() {
    try {
      terapkan((sekarang) =>
        sedangDiubah
          ? ubahKategori(sekarang, sedangDiubah.id, { nama, jenis, warna })
          : tambahKategori(sekarang, { nama, jenis, warna }),
      );
      setFormTerbuka(false);
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu judul="Kelola kategori">
      {(["masuk", "keluar", "jajan"] as JenisTransaksi[]).map((jenisGrup) => (
        <div key={jenisGrup} className="pb-3">
          <h3 className="pb-1 text-xs font-medium text-teks/60">
            {LABEL_JENIS[jenisGrup]}
          </h3>
          <ul className="divide-y divide-garis">
            {keadaan.kategori
              .filter((kategori) => kategori.jenis === jenisGrup)
              .map((kategori) => (
                <li
                  key={kategori.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: kategori.warna }}
                    />
                    {kategori.nama}
                  </span>
                  <span className="flex gap-2">
                    <TombolHalus onClick={() => bukaForm(kategori)}>
                      Ubah
                    </TombolHalus>
                    <TombolHalus
                      onClick={() => {
                        if (
                          window.confirm(
                            `Hapus kategori ${kategori.nama}? Transaksinya tetap ada tanpa kategori.`,
                          )
                        ) {
                          terapkan((sekarang) =>
                            hapusKategori(sekarang, kategori.id),
                          );
                        }
                      }}
                    >
                      Hapus
                    </TombolHalus>
                  </span>
                </li>
              ))}
          </ul>
        </div>
      ))}
      <TombolHalus onClick={() => bukaForm()}>+ Tambah kategori</TombolHalus>

      {formTerbuka ? (
        <LembarFormulir
          judul={sedangDiubah ? "Ubah kategori" : "Tambah kategori"}
          onTutup={() => setFormTerbuka(false)}
        >
          <form
            className="space-y-4"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
            <Bidang label="Nama kategori">
              <input
                className={kelasInput}
                value={nama}
                onChange={(peristiwa) => setNama(peristiwa.target.value)}
                placeholder="mis. Jajan"
              />
            </Bidang>
            <Bidang label="Jenis">
              <select
                className={kelasInput}
                value={jenis}
                onChange={(peristiwa) =>
                  setJenis(peristiwa.target.value as JenisTransaksi)
                }
              >
                <option value="masuk">Pemasukan</option>
                <option value="keluar">Pengeluaran</option>
                <option value="jajan">Jajan</option>
              </select>
            </Bidang>
            <Bidang label="Warna">
              <div className="flex flex-wrap gap-2">
                {PILIHAN_WARNA.map((pilihan) => (
                  <button
                    key={pilihan}
                    type="button"
                    aria-label={`Warna ${pilihan}`}
                    aria-pressed={warna === pilihan}
                    onClick={() => setWarna(pilihan)}
                    className={`h-9 w-9 rounded-full ${
                      warna === pilihan ? "ring-2 ring-emas ring-offset-2 ring-offset-kanvas" : ""
                    }`}
                    style={{ backgroundColor: pilihan }}
                  />
                ))}
              </div>
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">Simpan</TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}
    </Kartu>
  );
}
