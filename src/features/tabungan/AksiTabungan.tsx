"use client";

import { useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import {
  hitungSaldoDompet,
  hitungTabunganDompet,
} from "@/domain/uang";
import {
  hapusAlokasiTabungan,
  tambahAlokasiTabungan,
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

// Setor/tarik alokasi terkunci per dompet + riwayatnya. Validasi
// (tidak melebihi saldo bebas / terkunci) di domain+repository.
export function AksiTabungan() {
  const { keadaan, terapkan } = useArNest();
  const [arahForm, setArahForm] = useState<"setor" | "tarik" | null>(null);
  const [dompetId, setDompetId] = useState(keadaan.dompet[0]?.id ?? "");
  const [nominal, setNominal] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const namaDompet = new Map(keadaan.dompet.map((item) => [item.id, item.nama]));
  const riwayat = [...keadaan.alokasiTabungan].sort(
    (a, b) => b.terjadiPada.getTime() - a.terjadiPada.getTime(),
  );

  function simpan() {
    if (!arahForm) return;
    try {
      terapkan((sekarang) =>
        tambahAlokasiTabungan(sekarang, {
          dompetId,
          arah: arahForm,
          nominal: parseNominal(nominal),
          terjadiPada: new Date(),
        }),
      );
      setArahForm(null);
      setNominal("");
      setGalat(null);
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <div className="space-y-4">
      <Kartu judul="Alokasi per dompet">
        <ul className="divide-y divide-garis">
          {keadaan.dompet.map((dompet) => {
            const saldo = hitungSaldoDompet(
              dompet,
              keadaan.transaksi,
              keadaan.transfer,
            );
            const terkunci = hitungTabunganDompet(
              dompet.id,
              keadaan.alokasiTabungan,
            );
            return (
              <li key={dompet.id} className="flex justify-between py-2.5">
                <span>
                  {dompet.nama}
                  <span className="block text-xs text-teks/60">
                    saldo {saldo === null ? "belum diisi" : tampilRupiah(saldo)}
                  </span>
                </span>
                <span className="font-semibold text-emas">
                  {tampilRupiah(terkunci)}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="grid grid-cols-2 gap-3 pt-3">
          <TombolUtama onClick={() => setArahForm("setor")}>
            Setor tabungan
          </TombolUtama>
          <button
            type="button"
            onClick={() => setArahForm("tarik")}
            className="w-full rounded-full border border-garis px-4 py-3 font-semibold"
          >
            Tarik tabungan
          </button>
        </div>
      </Kartu>

      <Kartu judul="Riwayat setor / tarik">
        {riwayat.length === 0 ? (
          <p className="text-sm text-teks/70">
            Belum ada alokasi tabungan tercatat.
          </p>
        ) : (
          <ul className="divide-y divide-garis">
            {riwayat.map((item) => (
              <li key={item.id} className="py-2.5">
                <div className="flex justify-between gap-3">
                  <span>
                    {item.arah === "setor" ? "Setor" : "Tarik"} ·{" "}
                    {namaDompet.get(item.dompetId) ?? "Dompet"}
                    <span className="block text-xs text-teks/60">
                      {tanggalJakarta(item.terjadiPada)}
                    </span>
                  </span>
                  <span className="font-semibold">
                    {item.arah === "setor" ? "+" : "−"}
                    {tampilRupiah(item.nominal)}
                  </span>
                </div>
                <div className="pt-2">
                  <TombolHalus
                    onClick={() => {
                      if (window.confirm("Hapus catatan alokasi ini?")) {
                        terapkan((sekarang) =>
                          hapusAlokasiTabungan(sekarang, item.id),
                        );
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
      </Kartu>

      {arahForm ? (
        <LembarFormulir
          judul={arahForm === "setor" ? "Setor tabungan" : "Tarik tabungan"}
          onTutup={() => setArahForm(null)}
        >
          <form
            className="space-y-4"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
            <Bidang label="Dompet">
              <select
                className={kelasInput}
                value={dompetId}
                onChange={(peristiwa) => setDompetId(peristiwa.target.value)}
              >
                {keadaan.dompet.map((dompet) => (
                  <option key={dompet.id} value={dompet.id}>
                    {dompet.nama}
                  </option>
                ))}
              </select>
            </Bidang>
            <Bidang label="Nominal (Rp)">
              <input
                className={kelasInput}
                inputMode="numeric"
                value={nominal}
                onChange={(peristiwa) => setNominal(peristiwa.target.value)}
                placeholder="mis. 100000"
                autoFocus
              />
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">
              {arahForm === "setor" ? "Kunci sebagai tabungan" : "Tarik ke uang bebas"}
            </TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}
    </div>
  );
}
