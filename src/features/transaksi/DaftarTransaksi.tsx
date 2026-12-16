"use client";

import { useMemo, useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import type { JenisTransaksi, Transaksi } from "@/domain/tipe";
import { hapusTransaksi } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";
import { TombolHalus, kelasInput } from "@/shared/komponen/formulir";
import { FormTransaksi } from "./FormTransaksi";

const LABEL_JENIS: Record<JenisTransaksi, string> = {
  masuk: "Pemasukan",
  keluar: "Pengeluaran",
  jajan: "Jajan",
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

// Daftar transaksi dikelompokkan per hari (Asia/Jakarta), dengan
// cari + filter jenis/kategori/dompet, ubah, dan hapus.
export function DaftarTransaksi() {
  const { keadaan, terapkan } = useArNest();
  const [cari, setCari] = useState("");
  const [filterJenis, setFilterJenis] = useState<string>("");
  const [filterKategori, setFilterKategori] = useState<string>("");
  const [filterDompet, setFilterDompet] = useState<string>("");
  const [sedangDiubah, setSedangDiubah] = useState<Transaksi | null>(null);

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

  return (
    <div className="space-y-4">
      <Kartu judul="Cari & saring">
        <div className="space-y-3">
          <input
            className={kelasInput}
            placeholder="Cari keterangan atau kategori…"
            value={cari}
            onChange={(peristiwa) => setCari(peristiwa.target.value)}
            aria-label="Cari transaksi"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              className={kelasInput}
              value={filterJenis}
              onChange={(peristiwa) => setFilterJenis(peristiwa.target.value)}
              aria-label="Filter jenis"
            >
              <option value="">Semua jenis</option>
              <option value="masuk">Pemasukan</option>
              <option value="keluar">Pengeluaran</option>
              <option value="jajan">Jajan</option>
            </select>
            <select
              className={kelasInput}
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
              className={kelasInput}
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
          </div>
        </div>
      </Kartu>

      {kelompok.length === 0 ? (
        <Kartu>
          <p className="text-sm text-teks/70">
            {keadaan.transaksi.length === 0
              ? "Belum ada transaksi tercatat. Ketuk tombol catat di atas untuk mulai."
              : "Tidak ada transaksi yang cocok dengan saringan ini."}
          </p>
        </Kartu>
      ) : (
        kelompok.map(([tanggal, daftar]) => (
          <Kartu key={tanggal} judul={labelHari(tanggal)}>
            <ul className="divide-y divide-garis">
              {daftar.map((item) => {
                const kategori = item.kategoriId
                  ? kategoriById.get(item.kategoriId)
                  : undefined;
                return (
                  <li key={item.id} className="py-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-2">
                          <span
                            aria-hidden
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor: kategori?.warna ?? "#c6a463",
                            }}
                          />
                          <span className="truncate">
                            {item.keterangan ||
                              kategori?.nama ||
                              LABEL_JENIS[item.jenis]}
                          </span>
                        </p>
                        <p className="pt-0.5 text-xs text-teks/60">
                          {LABEL_JENIS[item.jenis]}
                          {kategori ? ` · ${kategori.nama}` : ""} ·{" "}
                          {namaDompet.get(item.dompetId) ?? "Dompet"}
                        </p>
                      </div>
                      <p
                        className={`shrink-0 font-semibold ${
                          item.jenis === "masuk" ? "text-emas" : ""
                        }`}
                      >
                        {item.jenis === "masuk" ? "+" : "−"}
                        {tampilRupiah(item.nominal)}
                      </p>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <TombolHalus onClick={() => setSedangDiubah(item)}>
                        Ubah
                      </TombolHalus>
                      <TombolHalus
                        onClick={() => {
                          if (window.confirm("Hapus transaksi ini?")) {
                            terapkan((sekarang) =>
                              hapusTransaksi(sekarang, item.id),
                            );
                          }
                        }}
                      >
                        Hapus
                      </TombolHalus>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Kartu>
        ))
      )}

      {sedangDiubah ? (
        <FormTransaksi
          transaksiAwal={sedangDiubah}
          onTutup={() => setSedangDiubah(null)}
        />
      ) : null}
    </div>
  );
}
