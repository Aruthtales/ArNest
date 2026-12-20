"use client";

import { useState } from "react";
import {
  PECAHAN_UANG,
  hitungTotalFisik,
  jumlahLembar,
} from "@/domain/hitung-fisik";
import type { Dompet } from "@/domain/tipe";
import { hitungSaldoDompet } from "@/domain/uang";
import { simpanHitunganFisik } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import {
  DialogKonfirmasi,
  LembarFormulir,
  PesanGalat,
  TombolHalus,
  TombolKedua,
  TombolUtama,
  tampilkanToast,
} from "@/shared/komponen/formulir";

// Penghitung pecahan uang fisik dompet tunai: isi berapa lembar
// tiap pecahan, total + perbandingan dengan saldo tercatat tampil
// langsung. Dua aksi jujur: simpan hitungan saja (saldo tidak
// berubah) atau samakan saldo awal dengan hitungan ini (dengan
// konfirmasi). Visual lembaran sederhana orisinal: chip berwarna
// pecahan, bukan gambar uang asli.
export function TombolHitungUangFisik({ dompet }: { dompet: Dompet }) {
  const [terbuka, setTerbuka] = useState(false);
  const totalTersimpan = dompet.hitunganFisik
    ? hitungTotalFisik(dompet.hitunganFisik.pecahan)
    : null;
  return (
    <>
      <div className="pt-3">
        <TombolHalus onClick={() => setTerbuka(true)}>
          Hitung uang fisik
          {totalTersimpan !== null
            ? ` · ${tampilRupiah(totalTersimpan)}`
            : ""}
        </TombolHalus>
      </div>
      {terbuka ? (
        <LembarHitungUangFisik
          dompet={dompet}
          onTutup={() => setTerbuka(false)}
        />
      ) : null}
    </>
  );
}

function LembarHitungUangFisik({
  dompet,
  onTutup,
}: {
  dompet: Dompet;
  onTutup: () => void;
}) {
  const { keadaan, terapkan } = useArNest();
  const [pecahan, setPecahan] = useState<Record<string, number>>(
    () => ({ ...(dompet.hitunganFisik?.pecahan ?? {}) }),
  );
  const [galat, setGalat] = useState<string | null>(null);
  const [mintaSamakan, setMintaSamakan] = useState(false);

  const totalFisik = hitungTotalFisik(pecahan);
  const lembar = jumlahLembar(pecahan);
  const saldoTercatat = hitungSaldoDompet(
    dompet,
    keadaan.transaksi,
    keadaan.transfer,
  );
  const selisih =
    saldoTercatat === null ? null : totalFisik - saldoTercatat;

  function ubahJumlah(nominal: number, jumlah: number) {
    const bersih = Number.isFinite(jumlah)
      ? Math.max(0, Math.min(100_000, Math.floor(jumlah)))
      : 0;
    setPecahan((sebelum) => {
      const berikut = { ...sebelum };
      if (bersih === 0) delete berikut[String(nominal)];
      else berikut[String(nominal)] = bersih;
      return berikut;
    });
  }

  function simpan(samakanSaldo: boolean) {
    try {
      terapkan((k) =>
        simpanHitunganFisik(k, dompet.id, {
          pecahan,
          samakanSaldo,
          dihitungPada: new Date().toISOString(),
        }),
      );
      tampilkanToast(
        samakanSaldo
          ? `Saldo ${dompet.nama} disamakan dengan hitungan fisik`
          : "Hitungan uang fisik tersimpan",
      );
      onTutup();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan hitungan.");
    }
  }

  return (
    <LembarFormulir judul={`Hitung uang fisik · ${dompet.nama}`} onTutup={onTutup}>
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-redup">
          Isi berapa lembar tiap pecahan yang ada di tanganmu. Totalnya
          dibandingkan dengan saldo tercatat, supaya kelihatan uang
          fisikmu terdiri dari apa.
        </p>

        <ul className="space-y-2">
          {PECAHAN_UANG.map((item) => {
            const jumlah = pecahan[String(item.nominal)] ?? 0;
            return (
              <li
                key={item.nominal}
                className="flex items-center gap-3 rounded-3xl border border-garis bg-kanvas/30 p-3"
              >
                <span
                  aria-hidden="true"
                  className={`flex shrink-0 items-center justify-center font-bold text-white/95 shadow-inner ${
                    item.koin
                      ? "h-11 w-11 rounded-full text-[11px]"
                      : "h-11 w-16 rounded-xl text-sm"
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${item.warna}, ${item.warna}bb)`,
                  }}
                >
                  {item.label}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {tampilRupiah(item.nominal)}
                    {item.koin ? " · koin" : ""}
                  </span>
                  <span className="block text-xs text-redup">
                    {jumlah > 0
                      ? `${jumlah} ${item.koin ? "koin" : "lembar"} = ${tampilRupiah(jumlah * item.nominal)}`
                      : "belum diisi"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Kurangi pecahan ${item.label}`}
                    onClick={() => ubahJumlah(item.nominal, jumlah - 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-garis bg-kanvas/40 text-lg font-semibold transition active:scale-95"
                  >
                    −
                  </button>
                  <input
                    aria-label={`Jumlah pecahan ${item.label}`}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={jumlah === 0 ? "" : String(jumlah)}
                    placeholder="0"
                    onChange={(e) =>
                      ubahJumlah(
                        item.nominal,
                        Number(e.target.value.replace(/\D/g, "")) || 0,
                      )
                    }
                    className="h-11 w-14 rounded-2xl border border-garis bg-kanvas/40 text-center text-base font-semibold outline-none focus:border-emas focus:ring-2 focus:ring-emas/25"
                  />
                  <button
                    type="button"
                    aria-label={`Tambah pecahan ${item.label}`}
                    onClick={() => ubahJumlah(item.nominal, jumlah + 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-garis bg-kanvas/40 text-lg font-semibold transition active:scale-95"
                  >
                    +
                  </button>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="rounded-3xl border border-emas/30 bg-emas/10 p-4">
          <p className="text-xs font-semibold tracking-wide text-redup">
            TOTAL UANG FISIK{lembar > 0 ? ` · ${lembar} lembar/koin` : ""}
          </p>
          <p className="pt-1 text-3xl font-bold tracking-tight">
            {tampilRupiah(totalFisik)}
          </p>
          {saldoTercatat === null ? (
            <p className="pt-2 text-sm text-redup">
              Saldo {dompet.nama} belum diisi, jadi belum ada pembanding.
            </p>
          ) : (
            <p className="pt-2 text-sm leading-relaxed">
              Saldo tercatat {tampilRupiah(saldoTercatat)} ·{" "}
              {selisih === 0 ? (
                <span className="font-semibold text-emas">
                  pas, tidak ada selisih
                </span>
              ) : (
                <span className="font-semibold">
                  selisih {selisih !== null && selisih > 0 ? "+" : "−"}
                  {tampilRupiah(Math.abs(selisih ?? 0))}{" "}
                  {selisih !== null && selisih > 0
                    ? "(fisik lebih banyak)"
                    : "(fisik lebih sedikit)"}
                </span>
              )}
            </p>
          )}
        </div>

        <PesanGalat pesan={galat} />

        <div className="space-y-2.5">
          <TombolUtama onClick={() => simpan(false)}>
            Simpan hitungan saja
          </TombolUtama>
          <TombolKedua onClick={() => setMintaSamakan(true)}>
            Samakan saldo awal dengan hitungan ini
          </TombolKedua>
          <p className="text-center text-xs leading-relaxed text-redup">
            Menyamakan saldo mengubah saldo awal {dompet.nama} supaya
            saldo akhirnya persis {tampilRupiah(totalFisik)}. Catatan
            transaksi tidak diubah.
          </p>
        </div>
      </div>

      {mintaSamakan ? (
        <DialogKonfirmasi
          judul="Samakan saldo dengan hitungan fisik?"
          keterangan={`Saldo awal ${dompet.nama} diatur ulang supaya saldo akhirnya persis ${tampilRupiah(totalFisik)} sesuai hitungan fisik ini. Catatan transaksi dan transfer tidak diubah.`}
          labelYa="Ya, samakan"
          onBatal={() => setMintaSamakan(false)}
          onYa={() => {
            setMintaSamakan(false);
            simpan(true);
          }}
        />
      ) : null}
    </LembarFormulir>
  );
}
