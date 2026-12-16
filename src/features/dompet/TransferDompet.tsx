"use client";

import { useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import { hapusTransfer, tambahTransfer } from "@/data/repository-lokal";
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

// Transfer antar dompet (mis. top up Tunai -> DANA). Bukan
// pemasukan/pengeluaran, jadi tidak masuk rekap/dashboard.
export function TransferDompet() {
  const { keadaan, terapkan } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [asalId, setAsalId] = useState(keadaan.dompet[0]?.id ?? "");
  const [tujuanId, setTujuanId] = useState(keadaan.dompet[1]?.id ?? "");
  const [nominal, setNominal] = useState("");
  const [tanggal, setTanggal] = useState(tanggalJakarta(new Date()));
  const [galat, setGalat] = useState<string | null>(null);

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
          terjadiPada: new Date(`${tanggal}T12:00:00+07:00`),
        }),
      );
      setFormTerbuka(false);
      setNominal("");
      setGalat(null);
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu judul="Transfer antar dompet">
      {daftar.length === 0 ? (
        <p className="pb-3 text-sm text-teks/70">
          Belum ada transfer. Top up DANA/OVO dari Tunai dicatat di sini,
          bukan sebagai pengeluaran.
        </p>
      ) : (
        <ul className="divide-y divide-garis pb-3">
          {daftar.map((item) => (
            <li key={item.id} className="py-2.5">
              <div className="flex justify-between gap-3">
                <span>
                  {namaDompet.get(item.dompetAsalId) ?? "?"} →{" "}
                  {namaDompet.get(item.dompetTujuanId) ?? "?"}
                  <span className="block text-xs text-teks/60">
                    {tanggalJakarta(item.terjadiPada)}
                  </span>
                </span>
                <span className="font-semibold">
                  {tampilRupiah(item.nominal)}
                </span>
              </div>
              <div className="pt-2">
                <TombolHalus
                  onClick={() => {
                    if (window.confirm("Hapus transfer ini?")) {
                      terapkan((sekarang) => hapusTransfer(sekarang, item.id));
                    }
                  }}
                >
                  Hapus
                </TombolHalus>
              </div>
            </li>
          ))}
        </ul>
      )}
      <TombolHalus onClick={() => setFormTerbuka(true)}>
        + Transfer dompet
      </TombolHalus>

      {formTerbuka ? (
        <LembarFormulir
          judul="Transfer antar dompet"
          onTutup={() => setFormTerbuka(false)}
        >
          <form
            className="space-y-4"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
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
                className={kelasInput}
                inputMode="numeric"
                value={nominal}
                onChange={(peristiwa) => setNominal(peristiwa.target.value)}
                placeholder="mis. 50000"
              />
            </Bidang>
            <Bidang label="Tanggal">
              <input
                type="date"
                className={kelasInput}
                value={tanggal}
                onChange={(peristiwa) => setTanggal(peristiwa.target.value)}
              />
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">Simpan transfer</TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}
    </Kartu>
  );
}
