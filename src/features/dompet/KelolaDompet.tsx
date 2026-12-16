"use client";

import { useState } from "react";
import type { Dompet } from "@/domain/tipe";
import { hitungSaldoDompet } from "@/domain/uang";
import {
  hapusDompet,
  tambahDompet,
  ubahDompet,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";
import {
  Bidang,
  LembarFormulir,
  PesanGalat,
  TombolHalus,
  TombolUtama,
  kelasInput,
  parseNominal,
} from "@/shared/komponen/formulir";

// Kelola dompet: tambah/ubah/hapus. Saldo awal boleh dikosongkan
// (belum diisi), berbeda dari Rp0 yang memang nol.
export function KelolaDompet() {
  const { keadaan, terapkan } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [sedangDiubah, setSedangDiubah] = useState<Dompet | null>(null);
  const [nama, setNama] = useState("");
  const [saldoAwal, setSaldoAwal] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  function bukaForm(dompet?: Dompet) {
    setSedangDiubah(dompet ?? null);
    setNama(dompet?.nama ?? "");
    setSaldoAwal(
      dompet && dompet.saldoAwal !== null ? String(dompet.saldoAwal) : "",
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
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu judul="Kelola dompet">
      <ul className="divide-y divide-garis">
        {keadaan.dompet.map((dompet) => {
          const saldo = hitungSaldoDompet(
            dompet,
            keadaan.transaksi,
            keadaan.transfer,
          );
          return (
            <li key={dompet.id} className="py-2.5">
              <div className="flex justify-between gap-3">
                <span>{dompet.nama}</span>
                <span className="font-semibold">
                  {saldo === null ? (
                    <span className="font-normal text-teks/60">belum diisi</span>
                  ) : (
                    tampilRupiah(saldo)
                  )}
                </span>
              </div>
              <div className="flex gap-2 pt-2">
                <TombolHalus onClick={() => bukaForm(dompet)}>Ubah</TombolHalus>
                <TombolHalus
                  onClick={() => {
                    if (!window.confirm(`Hapus dompet ${dompet.nama}?`)) return;
                    try {
                      terapkan((sekarang) => hapusDompet(sekarang, dompet.id));
                    } catch (kesalahan) {
                      window.alert(
                        kesalahan instanceof Error
                          ? kesalahan.message
                          : "Gagal menghapus.",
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
      <div className="pt-3">
        <TombolHalus onClick={() => bukaForm()}>+ Tambah dompet</TombolHalus>
      </div>

      {formTerbuka ? (
        <LembarFormulir
          judul={sedangDiubah ? "Ubah dompet" : "Tambah dompet"}
          onTutup={() => setFormTerbuka(false)}
        >
          <form
            className="space-y-4"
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
              />
            </Bidang>
            <Bidang label="Saldo awal (Rp) — kosongkan bila belum tahu">
              <input
                className={kelasInput}
                inputMode="numeric"
                value={saldoAwal}
                onChange={(peristiwa) => setSaldoAwal(peristiwa.target.value)}
                placeholder="belum diisi"
              />
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">Simpan</TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}
    </Kartu>
  );
}
