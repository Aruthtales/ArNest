"use client";

import { useMemo, useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import type { JenisTransaksi, Transaksi } from "@/domain/tipe";
import {
  hapusTransaksi,
  pulihkanTransaksi,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon, Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import { Kartu, KeadaanKosong } from "@/shared/komponen/Kartu";
import {
  DialogKonfirmasi,
  TombolHalus,
  TombolIkon,
  kelasInput,
  tampilkanToast,
} from "@/shared/komponen/formulir";
import { FormTransaksi } from "./FormTransaksi";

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

const KELAS_JENIS: Record<JenisTransaksi, string> = {
  masuk: "text-masuk",
  keluar: "text-keluar",
  jajan: "text-jajan",
};

function labelHari(tanggal: string): string {
  const hariIni = tanggalJakarta(new Date());
  if (tanggal === hariIni) return "Hari ini";
  const kemarin = new Date(Date.now() - 24 * 60 * 60 * 1000);
  if (tanggal === tanggalJakarta(kemarin)) return "Kemarin";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${tanggal}T12:00:00+07:00`));
}

// Daftar transaksi dikelompokkan per hari (Asia/Jakarta) dengan
// total harian di kepala kelompok, avatar ikon kategori, nominal
// berwarna semantik, ketuk baris untuk ubah. Cari + saring di atas.
export function DaftarTransaksi() {
  const { keadaan, terapkan } = useArNest();
  const [cari, setCari] = useState("");
  const [filterJenis, setFilterJenis] = useState<string>("");
  const [filterKategori, setFilterKategori] = useState<string>("");
  const [filterDompet, setFilterDompet] = useState<string>("");
  const [sedangDiubah, setSedangDiubah] = useState<Transaksi | null>(null);
  const [akanDihapus, setAkanDihapus] = useState<Transaksi | null>(null);

  const namaDompet = useMemo(
    () => new Map(keadaan.dompet.map((item) => [item.id, item.nama])),
    [keadaan.dompet],
  );
  const kategoriById = useMemo(
    () => new Map(keadaan.kategori.map((item) => [item.id, item])),
    [keadaan.kategori],
  );

  const kelompok = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    const tersaring = keadaan.transaksi
      .filter((item) => !filterJenis || item.jenis === filterJenis)
      .filter((item) => !filterKategori || item.kategoriId === filterKategori)
      .filter((item) => !filterDompet || item.dompetId === filterDompet)
      .filter(
        (item) =>
          !kata ||
          item.keterangan.toLowerCase().includes(kata) ||
          (item.kategoriId
            ? (kategoriById.get(item.kategoriId)?.nama ?? "")
            : ""
          )
            .toLowerCase()
            .includes(kata),
      )
      .sort((a, b) => b.terjadiPada.getTime() - a.terjadiPada.getTime());
    const perHari = new Map<string, Transaksi[]>();
    for (const item of tersaring) {
      const tanggal = tanggalJakarta(item.terjadiPada);
      perHari.set(tanggal, [...(perHari.get(tanggal) ?? []), item]);
    }
    return [...perHari.entries()];
  }, [keadaan.transaksi, cari, filterJenis, filterKategori, filterDompet, kategoriById]);

  const adaSaringan = Boolean(cari || filterJenis || filterKategori || filterDompet);

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-redup">
            <Ikon nama="cari" className="h-5 w-5" />
          </span>
          <input
            className={`${kelasInput} min-h-12 rounded-full pl-11`}
            placeholder="Cari keterangan atau kategori…"
            value={cari}
            onChange={(peristiwa) => setCari(peristiwa.target.value)}
            aria-label="Cari transaksi"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["", "Semua"],
              ["masuk", "Masuk"],
              ["keluar", "Keluar"],
              ["jajan", "Jajan"],
            ] as [string, string][]
          ).map(([nilai, label]) => (
            <button
              key={nilai || "semua"}
              type="button"
              aria-pressed={filterJenis === nilai}
              onClick={() => setFilterJenis(nilai)}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm transition active:scale-95 ${
                filterJenis === nilai
                  ? "border-emas bg-emas/15 font-semibold text-emas"
                  : "border-garis text-redup"
              }`}
            >
              {label}
            </button>
          ))}
          <select
            className="min-h-11 rounded-full border border-garis bg-kanvas/40 px-3.5 py-2 text-sm outline-none focus:border-emas"
            value={filterKategori}
            onChange={(peristiwa) => setFilterKategori(peristiwa.target.value)}
            aria-label="Filter kategori"
          >
            <option value="">Semua kategori</option>
            {keadaan.kategori.map((kategori) => (
              <option key={kategori.id} value={kategori.id}>
                {kategori.nama}
              </option>
            ))}
          </select>
          <select
            className="min-h-11 rounded-full border border-garis bg-kanvas/40 px-3.5 py-2 text-sm outline-none focus:border-emas"
            value={filterDompet}
            onChange={(peristiwa) => setFilterDompet(peristiwa.target.value)}
            aria-label="Filter dompet"
          >
            <option value="">Semua dompet</option>
            {keadaan.dompet.map((dompet) => (
              <option key={dompet.id} value={dompet.id}>
                {dompet.nama}
              </option>
            ))}
          </select>
          {adaSaringan ? (
            <TombolHalus
              onClick={() => {
                setCari("");
                setFilterJenis("");
                setFilterKategori("");
                setFilterDompet("");
              }}
            >
              Bersihkan
            </TombolHalus>
          ) : null}
        </div>
      </div>

      {kelompok.length === 0 ? (
        <Kartu>
          <KeadaanKosong
            judul={
              keadaan.transaksi.length === 0
                ? "Belum ada transaksi"
                : "Tidak ada yang cocok"
            }
            keterangan={
              keadaan.transaksi.length === 0
                ? "Sarangmu masih kosong. Ketuk tombol tambah untuk mencatat pemasukan, pengeluaran, atau jajan pertamamu."
                : "Tidak ada transaksi yang cocok dengan saringan ini. Coba longgarkan saringannya."
            }
          />
        </Kartu>
      ) : (
        kelompok.map(([tanggal, daftar]) => {
          const neto = daftar.reduce(
            (jumlah, item) =>
              jumlah + (item.jenis === "masuk" ? item.nominal : -item.nominal),
            0,
          );
          return (
            <section key={tanggal} aria-label={labelHari(tanggal)}>
              <div className="flex items-baseline justify-between px-2 pb-2">
                <h2 className="text-sm font-semibold">{labelHari(tanggal)}</h2>
                <p
                  className={`text-sm font-semibold ${
                    neto >= 0 ? "text-masuk" : "text-keluar"
                  }`}
                >
                  {neto >= 0 ? "+" : "−"}
                  {tampilRupiah(Math.abs(neto))}
                </p>
              </div>
              <Kartu className="!p-2 sm:!p-3">
                <ul className="divide-y divide-garis/60">
                  {daftar.map((item) => {
                    const kategori = item.kategoriId
                      ? kategoriById.get(item.kategoriId)
                      : undefined;
                    return (
                      <li key={item.id} className="flex items-center">
                        <button
                          type="button"
                          onClick={() => setSedangDiubah(item)}
                          className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3.5 rounded-3xl px-3 py-2.5 text-left transition active:bg-teks/5"
                          aria-label={`Ubah transaksi ${item.keterangan || kategori?.nama || LABEL_JENIS[item.jenis]}`}
                        >
                          <AvatarIkon
                            nama={IKON_JENIS[item.jenis]}
                            warna={kategori?.warna}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              {item.keterangan ||
                                kategori?.nama ||
                                LABEL_JENIS[item.jenis]}
                            </span>
                            <span className="block truncate pt-0.5 text-xs text-redup">
                              {LABEL_JENIS[item.jenis]}
                              {kategori ? ` · ${kategori.nama}` : ""} ·{" "}
                              {namaDompet.get(item.dompetId) ?? "Dompet"}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 font-bold tracking-tight ${KELAS_JENIS[item.jenis]}`}
                          >
                            {item.jenis === "masuk" ? "+" : "−"}
                            {tampilRupiah(item.nominal)}
                          </span>
                        </button>
                        <TombolIkon
                          label="Hapus transaksi"
                          bahaya
                          onClick={() => setAkanDihapus(item)}
                        >
                          <Ikon nama="sampah" className="h-5 w-5" />
                        </TombolIkon>
                      </li>
                    );
                  })}
                </ul>
              </Kartu>
            </section>
          );
        })
      )}

      {sedangDiubah ? (
        <FormTransaksi
          transaksiAwal={sedangDiubah}
          onTutup={() => setSedangDiubah(null)}
        />
      ) : null}

      {akanDihapus ? (
        <DialogKonfirmasi
          judul="Hapus transaksi ini?"
          keterangan={`${akanDihapus.keterangan || LABEL_JENIS[akanDihapus.jenis]} · ${tampilRupiah(akanDihapus.nominal)} akan dihapus dari catatan.`}
          onBatal={() => setAkanDihapus(null)}
          onYa={() => {
            const terhapus = akanDihapus;
            terapkan((sekarang) => hapusTransaksi(sekarang, terhapus.id));
            setAkanDihapus(null);
            tampilkanToast("Transaksi dihapus", {
              label: "Urungkan",
              onAksi: () =>
                terapkan((sekarang) =>
                  pulihkanTransaksi(sekarang, terhapus),
                ),
            });
          }}
        />
      ) : null}
    </div>
  );
}
