"use client";

import { useState } from "react";
import type { Dompet } from "@/domain/tipe";
import { hitungSaldoDompet } from "@/domain/uang";
import {
  hapusDompet,
  pulihkanDompet,
  tambahDompet,
  ubahDompet,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon, Ikon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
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

// Kelola dompet: tambah/ubah/hapus. Saldo awal boleh dikosongkan
// (belum diisi), berbeda dari Rp0 yang memang nol. Konfirmasi
// hapus memakai modal kustom, bukan dialog bawaan browser.
export function KelolaDompet() {
  const { keadaan, terapkan } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [sedangDiubah, setSedangDiubah] = useState<Dompet | null>(null);
  const [nama, setNama] = useState("");
  const [saldoAwal, setSaldoAwal] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [akanDihapus, setAkanDihapus] = useState<Dompet | null>(null);
  const [galatHapus, setGalatHapus] = useState<string | null>(null);

  function bukaForm(dompet?: Dompet) {
    setSedangDiubah(dompet ?? null);
    setNama(dompet?.nama ?? "");
    setSaldoAwal(
      dompet && dompet.saldoAwal !== null
        ? formatIsianNominal(String(dompet.saldoAwal))
        : "",
    );
    setGalat(null);
    setFormTerbuka(true);
  }

  function simpan() {
    const input = {
      nama,
      saldoAwal: saldoAwal.trim() === "" ? null : parseNominal(saldoAwal),
    };
    try {
      terapkan((sekarang) =>
        sedangDiubah
          ? ubahDompet(sekarang, sedangDiubah.id, input)
          : tambahDompet(sekarang, input),
      );
      setFormTerbuka(false);
      tampilkanToast(sedangDiubah ? "Dompet diperbarui" : "Dompet ditambah");
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu
      judul="Kelola dompet"
      keterangan="Tunai, DANA, OVO, dan dompetmu sendiri"
      ikon="dompet"
      aksi={
        <TombolHalus onClick={() => bukaForm()}>
          <Ikon nama="tambah" className="h-4 w-4" />
          Tambah
        </TombolHalus>
      }
    >
      <ul className="divide-y divide-garis/60">
        {keadaan.dompet.map((dompet) => {
          const saldo = hitungSaldoDompet(
            dompet,
            keadaan.transaksi,
            keadaan.transfer,
          );
          return (
            <li key={dompet.id} className="flex items-center gap-3.5 py-3">
              <AvatarIkon nama="dompet" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{dompet.nama}</p>
                <p className="pt-0.5 text-xs text-redup">
                  {saldo === null
                    ? "saldo belum diisi"
                    : `saldo ${tampilRupiah(saldo)}`}
                </p>
              </div>
              <TombolIkon
                label={`Ubah dompet ${dompet.nama}`}
                onClick={() => bukaForm(dompet)}
              >
                <Ikon nama="pensil" className="h-5 w-5" />
              </TombolIkon>
              <TombolIkon
                label={`Hapus dompet ${dompet.nama}`}
                bahaya
                onClick={() => {
                  setGalatHapus(null);
                  setAkanDihapus(dompet);
                }}
              >
                <Ikon nama="sampah" className="h-5 w-5" />
              </TombolIkon>
            </li>
          );
        })}
      </ul>

      {formTerbuka ? (
        <LembarFormulir
          judul={sedangDiubah ? "Ubah dompet" : "Tambah dompet"}
          onTutup={() => setFormTerbuka(false)}
        >
          <form
            className="space-y-5"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
            <Bidang label="Nama dompet">
              <input
                className={kelasInput}
                value={nama}
                onChange={(peristiwa) => setNama(peristiwa.target.value)}
                placeholder="mis. Tunai"
                autoFocus
              />
            </Bidang>
            <Bidang label="Saldo awal (Rp) — kosongkan bila belum tahu">
              <input
                className={`${kelasInput} text-center text-xl font-bold`}
                inputMode="numeric"
                value={saldoAwal}
                onChange={(peristiwa) =>
                  setSaldoAwal(formatIsianNominal(peristiwa.target.value))
                }
                placeholder="belum diisi"
              />
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">Simpan dompet</TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}

      {akanDihapus ? (
        <DialogKonfirmasi
          judul={`Hapus dompet ${akanDihapus.nama}?`}
          keterangan={
            galatHapus ??
            "Dompet ini akan dihapus. Dompet yang masih dipakai transaksi tidak bisa dihapus."
          }
          onBatal={() => setAkanDihapus(null)}
          onYa={() => {
            try {
              const terhapus = akanDihapus;
              terapkan((sekarang) => hapusDompet(sekarang, terhapus.id));
              setAkanDihapus(null);
              tampilkanToast("Dompet dihapus", {
                label: "Urungkan",
                onAksi: () =>
                  terapkan((sekarang) =>
                    pulihkanDompet(sekarang, terhapus),
                  ),
              });
            } catch (kesalahan) {
              setGalatHapus(
                kesalahan instanceof Error
                  ? kesalahan.message
                  : "Gagal menghapus.",
              );
            }
          }}
        />
      ) : null}
    </Kartu>
  );
}
