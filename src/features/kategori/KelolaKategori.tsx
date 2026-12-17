"use client";

import { useState } from "react";
import type { JenisTransaksi, Kategori } from "@/domain/tipe";
import {
  hapusKategori,
  pulihkanKategori,
  tambahKategori,
  ubahKategori,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { AvatarIkon, Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import {
  Bidang,
  DialogKonfirmasi,
  LembarFormulir,
  PesanGalat,
  PilihanSegmen,
  TombolHalus,
  TombolIkon,
  TombolUtama,
  kelasInput,
  tampilkanToast,
} from "@/shared/komponen/formulir";

const LABEL_JENIS: Record<JenisTransaksi, string> = {
  masuk: "Pemasukan",
  keluar: "Pengeluaran",
  jajan: "Jajan",
};

const IKON_JENIS: Record<JenisTransaksi, NamaIkon> = {
  masuk: "masuk",
  keluar: "keluar",
  jajan: "jajan",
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
  const [akanDihapus, setAkanDihapus] = useState<Kategori | null>(null);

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
      tampilkanToast(
        sedangDiubah ? "Kategori diperbarui" : "Kategori ditambah",
      );
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu
      judul="Kelola kategori"
      keterangan="Warna pastel satu keluarga, tidak tabrakan"
      ikon="label"
      aksi={
        <TombolHalus onClick={() => bukaForm()}>
          <Ikon nama="tambah" className="h-4 w-4" />
          Tambah
        </TombolHalus>
      }
    >
      {(["masuk", "keluar", "jajan"] as JenisTransaksi[]).map(
        (jenisGrup, indeksGrup) => (
          <div key={jenisGrup} className={indeksGrup > 0 ? "pt-5" : ""}>
            <h3 className="pb-1 text-xs font-semibold uppercase tracking-[0.12em] text-redup">
              {LABEL_JENIS[jenisGrup]}
            </h3>
            <ul className="divide-y divide-garis/60">
              {keadaan.kategori
                .filter((kategori) => kategori.jenis === jenisGrup)
                .map((kategori) => (
                  <li
                    key={kategori.id}
                    className="flex items-center gap-3.5 py-2.5"
                  >
                    <AvatarIkon
                      nama={IKON_JENIS[kategori.jenis]}
                      warna={kategori.warna}
                      className="h-10 w-10"
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {kategori.nama}
                    </span>
                    <TombolIkon
                      label={`Ubah kategori ${kategori.nama}`}
                      onClick={() => bukaForm(kategori)}
                    >
                      <Ikon nama="pensil" className="h-5 w-5" />
                    </TombolIkon>
                    <TombolIkon
                      label={`Hapus kategori ${kategori.nama}`}
                      bahaya
                      onClick={() => setAkanDihapus(kategori)}
                    >
                      <Ikon nama="sampah" className="h-5 w-5" />
                    </TombolIkon>
                  </li>
                ))}
            </ul>
          </div>
        ),
      )}

      {formTerbuka ? (
        <LembarFormulir
          judul={sedangDiubah ? "Ubah kategori" : "Tambah kategori"}
          onTutup={() => setFormTerbuka(false)}
        >
          <form
            className="space-y-5"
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
                autoFocus
              />
            </Bidang>
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-redup">
                Jenis
              </p>
              <PilihanSegmen
                label="Jenis kategori"
                nilai={jenis}
                onPilih={setJenis}
                pilihan={(["masuk", "keluar", "jajan"] as JenisTransaksi[]).map(
                  (nilai) => ({
                    nilai,
                    label: LABEL_JENIS[nilai],
                    ikon: <Ikon nama={IKON_JENIS[nilai]} className="h-4 w-4" />,
                  }),
                )}
              />
            </div>
            <Bidang label="Warna">
              <div className="flex flex-wrap gap-2.5">
                {PILIHAN_WARNA.map((pilihan) => (
                  <button
                    key={pilihan}
                    type="button"
                    aria-label={`Warna ${pilihan}`}
                    aria-pressed={warna === pilihan}
                    onClick={() => setWarna(pilihan)}
                    className={`h-11 w-11 rounded-full transition ${
                      warna === pilihan
                        ? "ring-2 ring-emas ring-offset-2 ring-offset-kanvas"
                        : ""
                    }`}
                    style={{ backgroundColor: pilihan }}
                  />
                ))}
              </div>
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">Simpan kategori</TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}

      {akanDihapus ? (
        <DialogKonfirmasi
          judul={`Hapus kategori ${akanDihapus.nama}?`}
          keterangan="Transaksi yang memakai kategori ini tetap ada, hanya menjadi tanpa kategori."
          onBatal={() => setAkanDihapus(null)}
          onYa={() => {
            const terhapus = akanDihapus;
            const idTransaksiTerdampak = keadaan.transaksi
              .filter((item) => item.kategoriId === terhapus.id)
              .map((item) => item.id);
            const idTemplateTerdampak = keadaan.template
              .filter((item) => item.kategoriId === terhapus.id)
              .map((item) => item.id);
            terapkan((sekarang) => hapusKategori(sekarang, terhapus.id));
            setAkanDihapus(null);
            tampilkanToast("Kategori dihapus", {
              label: "Urungkan",
              onAksi: () =>
                terapkan((sekarang) =>
                  pulihkanKategori(
                    sekarang,
                    terhapus,
                    idTransaksiTerdampak,
                    idTemplateTerdampak,
                  ),
                ),
            });
          }}
        />
      ) : null}
    </Kartu>
  );
}
