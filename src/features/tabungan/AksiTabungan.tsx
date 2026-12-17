"use client";

import { useState } from "react";
import type { AlokasiTabungan } from "@/domain/tipe";
import {
  hitungSaldoDompet,
  hitungTabunganDompet,
} from "@/domain/uang";
import {
  hapusAlokasiTabungan,
  pulihkanAlokasiTabungan,
  tambahAlokasiTabungan,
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
  TombolIkon,
  TombolKedua,
  TombolUtama,
  formatIsianNominal,
  kelasInput,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";

// Setor/tarik alokasi terkunci per dompet + riwayatnya. Validasi
// (tidak melebihi saldo bebas / terkunci) di domain+repository.
export function AksiTabungan() {
  const { keadaan, terapkan } = useArNest();
  const [arahForm, setArahForm] = useState<"setor" | "tarik" | null>(null);
  const [dompetId, setDompetId] = useState(keadaan.dompet[0]?.id ?? "");
  const [nominal, setNominal] = useState("");
  const [galat, setGalat] = useState<string | null>(null);
  const [akanDihapus, setAkanDihapus] = useState<AlokasiTabungan | null>(
    null,
  );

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
      tampilkanToast(
        arahForm === "setor"
          ? "Tabungan terkunci bertambah"
          : "Ditarik ke uang bebas",
      );
      setArahForm(null);
      setNominal("");
      setGalat(null);
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <div className="space-y-5">
      <Kartu
        judul="Alokasi per dompet"
        keterangan="Tabungan terkunci di dalam dompetnya"
        ikon="kunci"
      >
        <ul className="space-y-3">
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
            const persen =
              saldo !== null && saldo > 0
                ? Math.min(100, Math.round((terkunci / saldo) * 100))
                : 0;
            return (
              <li
                key={dompet.id}
                className="rounded-3xl border border-garis bg-kanvas/30 p-4"
              >
                <div className="flex items-center gap-3.5">
                  <AvatarIkon nama="dompet" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{dompet.nama}</p>
                    <p className="pt-0.5 text-xs text-redup">
                      saldo{" "}
                      {saldo === null ? "belum diisi" : tampilRupiah(saldo)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-bold tracking-tight text-emas">
                      {tampilRupiah(terkunci)}
                    </p>
                    <p className="pt-0.5 text-xs text-redup">
                      terkunci{saldo !== null && saldo > 0 ? ` · ${persen}%` : ""}
                    </p>
                  </div>
                </div>
                <div className="mt-3.5 h-2 overflow-hidden rounded-full bg-teks/10">
                  <div
                    className="h-full rounded-full bg-emas transition-[width] duration-500"
                    style={{ width: `${persen}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <div className="grid grid-cols-2 gap-3 pt-5">
          <TombolUtama onClick={() => setArahForm("setor")}>
            <Ikon nama="kunci" className="h-5 w-5" />
            Setor
          </TombolUtama>
          <TombolKedua onClick={() => setArahForm("tarik")}>
            <Ikon nama="terbuka" className="h-5 w-5" />
            Tarik
          </TombolKedua>
        </div>
      </Kartu>

      <Kartu
        judul="Riwayat setor / tarik"
        keterangan="Jejak alokasi tabunganmu"
        ikon="transaksi"
      >
        {riwayat.length === 0 ? (
          <KeadaanKosong
            judul="Belum ada alokasi"
            keterangan="Setor pertamamu akan mengunci sebagian uang bebas jadi tabungan yang terjaga."
          />
        ) : (
          <ul className="divide-y divide-garis/60">
            {riwayat.map((item) => (
              <li key={item.id} className="flex items-center gap-3.5 py-3">
                <AvatarIkon
                  nama={item.arah === "setor" ? "kunci" : "terbuka"}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {item.arah === "setor" ? "Setor" : "Tarik"} ·{" "}
                    {namaDompet.get(item.dompetId) ?? "Dompet"}
                  </p>
                  <p className="pt-0.5 text-xs text-redup">
                    {new Intl.DateTimeFormat("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "Asia/Jakarta",
                    }).format(item.terjadiPada)}
                  </p>
                </div>
                <p
                  className={`shrink-0 font-bold tracking-tight ${
                    item.arah === "setor" ? "text-emas" : ""
                  }`}
                >
                  {item.arah === "setor" ? "+" : "−"}
                  {tampilRupiah(item.nominal)}
                </p>
                <TombolIkon
                  label="Hapus catatan alokasi"
                  bahaya
                  onClick={() => setAkanDihapus(item)}
                >
                  <Ikon nama="sampah" className="h-5 w-5" />
                </TombolIkon>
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
            className="space-y-5"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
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
            <Bidang label="Nominal (Rp)">
              <input
                className={`${kelasInput} text-center text-2xl font-bold`}
                inputMode="numeric"
                value={nominal}
                onChange={(peristiwa) =>
                  setNominal(formatIsianNominal(peristiwa.target.value))
                }
                placeholder="mis. 100.000"
                autoFocus
              />
            </Bidang>
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">
              {arahForm === "setor"
                ? "Kunci sebagai tabungan"
                : "Tarik ke uang bebas"}
            </TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}

      {akanDihapus ? (
        <DialogKonfirmasi
          judul="Hapus catatan alokasi ini?"
          keterangan={`${akanDihapus.arah === "setor" ? "Setor" : "Tarik"} ${tampilRupiah(akanDihapus.nominal)} di ${namaDompet.get(akanDihapus.dompetId) ?? "dompet"} akan dihapus.`}
          onBatal={() => setAkanDihapus(null)}
          onYa={() => {
            const terhapus = akanDihapus;
            terapkan((sekarang) =>
              hapusAlokasiTabungan(sekarang, terhapus.id),
            );
            setAkanDihapus(null);
            tampilkanToast("Catatan alokasi dihapus", {
              label: "Urungkan",
              onAksi: () =>
                terapkan((sekarang) =>
                  pulihkanAlokasiTabungan(sekarang, terhapus),
                ),
            });
          }}
        />
      ) : null}
    </div>
  );
}
