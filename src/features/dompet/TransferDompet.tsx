"use client";

import { useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import type { TransferDompet as Transfer } from "@/domain/tipe";
import {
  hapusTransfer,
  pulihkanTransfer,
  tambahTransfer,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon, Ikon } from "@/shared/komponen/Ikon";
import { Kartu, KeadaanKosong } from "@/shared/komponen/Kartu";
import {
  Bidang,
  DialogKonfirmasi,
  LembarFormulir,
  PesanGalat,
  TombolHalus,
  TombolIkon,
  TombolUtama,
  formatIsianNominal,
  kelasInput,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";

// Transfer antar dompet (mis. top up Tunai -> DANA). Bukan
// pemasukan/pengeluaran, jadi tidak masuk rekap/dashboard.
export function TransferDompet() {
  const { keadaan, terapkan } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [asalId, setAsalId] = useState(keadaan.dompet[0]?.id ?? "");
  const [tujuanId, setTujuanId] = useState(keadaan.dompet[1]?.id ?? "");
  const [nominal, setNominal] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [tanggal, setTanggal] = useState(tanggalJakarta(new Date()));
  const [galat, setGalat] = useState<string | null>(null);
  const [akanDihapus, setAkanDihapus] = useState<Transfer | null>(null);

  const namaDompet = new Map(keadaan.dompet.map((item) => [item.id, item.nama]));
  const daftar = [...keadaan.transfer].sort(
    (a, b) => b.terjadiPada.getTime() - a.terjadiPada.getTime(),
  );

  function simpan() {
    try {
      terapkan((sekarang) =>
        tambahTransfer(sekarang, {
          dompetAsalId: asalId,
          dompetTujuanId: tujuanId,
          nominal: parseNominal(nominal),
          keterangan: keterangan.trim(),
          terjadiPada: new Date(`${tanggal}T12:00:00+07:00`),
        }),
      );
      setFormTerbuka(false);
      setNominal("");
      setKeterangan("");
      setGalat(null);
      tampilkanToast("Transfer tercatat");
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu
      judul="Transfer antar dompet"
      keterangan="Top up bukan pengeluaran"
      ikon="transfer"
      aksi={
        <TombolHalus onClick={() => setFormTerbuka(true)}>
          <Ikon nama="tambah" className="h-4 w-4" />
          Transfer
        </TombolHalus>
      }
    >
      {daftar.length === 0 ? (
        <KeadaanKosong
          judul="Belum ada transfer"
          keterangan="Top up DANA/OVO dari Tunai dicatat di sini, bukan sebagai pengeluaran."
        />
      ) : (
        <ul className="divide-y divide-garis/60">
          {daftar.map((item) => (
            <li key={item.id} className="flex items-center gap-3.5 py-3">
              <AvatarIkon nama="transfer" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {item.keterangan ||
                    `${namaDompet.get(item.dompetAsalId) ?? "?"} → ${namaDompet.get(item.dompetTujuanId) ?? "?"}`}
                </p>
                <p className="truncate pt-0.5 text-xs text-redup">
                  {item.keterangan
                    ? `${namaDompet.get(item.dompetAsalId) ?? "?"} → ${namaDompet.get(item.dompetTujuanId) ?? "?"} · `
                    : ""}
                  {new Intl.DateTimeFormat("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Asia/Jakarta",
                  }).format(item.terjadiPada)}
                </p>
              </div>
              <p className="shrink-0 font-bold tracking-tight">
                {tampilRupiah(item.nominal)}
              </p>
              <TombolIkon
                label="Hapus transfer"
                bahaya
                onClick={() => setAkanDihapus(item)}
              >
                <Ikon nama="sampah" className="h-5 w-5" />
              </TombolIkon>
            </li>
          ))}
        </ul>
      )}

      {formTerbuka ? (
        <LembarFormulir
          judul="Transfer antar dompet"
          onTutup={() => setFormTerbuka(false)}
        >
          <form
            className="space-y-5"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <Bidang label="Dari dompet">
                <select
                  className={kelasInput}
                  value={asalId}
                  onChange={(peristiwa) => setAsalId(peristiwa.target.value)}
                >
                  {keadaan.dompet.map((dompet) => (
                    <option key={dompet.id} value={dompet.id}>
                      {dompet.nama}
                    </option>
                  ))}
                </select>
              </Bidang>
              <span className="flex h-11 items-center text-emas">
                <Ikon nama="panah-kanan" />
              </span>
              <Bidang label="Ke dompet">
                <select
                  className={kelasInput}
                  value={tujuanId}
                  onChange={(peristiwa) => setTujuanId(peristiwa.target.value)}
                >
                  {keadaan.dompet.map((dompet) => (
                    <option key={dompet.id} value={dompet.id}>
                      {dompet.nama}
                    </option>
                  ))}
                </select>
              </Bidang>
            </div>
            <Bidang label="Nominal (Rp)">
              <input
                className={`${kelasInput} text-center text-xl font-bold`}
                inputMode="numeric"
                value={nominal}
                onChange={(peristiwa) =>
                  setNominal(formatIsianNominal(peristiwa.target.value))
                }
                placeholder="mis. 50.000"
              />
            </Bidang>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Bidang label="Tanggal">
                <input
                  type="date"
                  className={kelasInput}
                  value={tanggal}
                  onChange={(peristiwa) => setTanggal(peristiwa.target.value)}
                />
              </Bidang>
              <Bidang label="Keterangan (opsional)">
                <input
                  className={kelasInput}
                  placeholder="mis. Isi DANA"
                  value={keterangan}
                  onChange={(peristiwa) =>
                    setKeterangan(peristiwa.target.value)
                  }
                />
              </Bidang>
            </div>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">Simpan transfer</TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}

      {akanDihapus ? (
        <DialogKonfirmasi
          judul="Hapus transfer ini?"
          keterangan={`${akanDihapus.keterangan ? `${akanDihapus.keterangan} · ` : ""}${namaDompet.get(akanDihapus.dompetAsalId) ?? "?"} → ${namaDompet.get(akanDihapus.dompetTujuanId) ?? "?"} · ${tampilRupiah(akanDihapus.nominal)} akan dihapus.`}
          onBatal={() => setAkanDihapus(null)}
          onYa={() => {
            const terhapus = akanDihapus;
            terapkan((sekarang) => hapusTransfer(sekarang, terhapus.id));
            setAkanDihapus(null);
            tampilkanToast("Transfer dihapus", {
              label: "Urungkan",
              onAksi: () =>
                terapkan((sekarang) =>
                  pulihkanTransfer(sekarang, terhapus),
                ),
            });
          }}
        />
      ) : null}
    </Kartu>
  );
}
