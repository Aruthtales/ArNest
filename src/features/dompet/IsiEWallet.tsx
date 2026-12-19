"use client";

import { useState } from "react";
import {
  pilihanBawaanIsiEWallet,
  rencanakanIsiEWallet,
} from "@/domain/isi-ewallet";
import { hitungSaldoDompet } from "@/domain/uang";
import { tambahTransfer } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Ikon } from "@/shared/komponen/Ikon";
import {
  LembarFormulir,
  PesanGalat,
  TombolUtama,
  formatIsianNominal,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";

// Isi e-wallet sekali jalan: pilih tujuan (DANA/OVO/…), nominal,
// lalu sumber pengurang (Tunai/bank/dompet mana pun). Tersimpan
// sebagai transfer berketerangan "Isi DANA" — total uang tidak
// berubah, bukan pengeluaran.
export function TombolIsiEWallet() {
  const { keadaan, terapkan } = useArNest();
  const [terbuka, setTerbuka] = useState(false);
  const [tujuanId, setTujuanId] = useState("");
  const [sumberId, setSumberId] = useState("");
  const [nominal, setNominal] = useState("");
  const [galat, setGalat] = useState<string | null>(null);

  const saldoPerDompet = new Map(
    keadaan.dompet.map((dompet) => [
      dompet.id,
      hitungSaldoDompet(dompet, keadaan.transaksi, keadaan.transfer),
    ]),
  );

  function buka() {
    const bawaan = pilihanBawaanIsiEWallet(keadaan.dompet);
    setTujuanId(bawaan.tujuanId);
    setSumberId(bawaan.sumberId);
    setNominal("");
    setGalat(null);
    setTerbuka(true);
  }

  const nilaiNominal = parseNominal(nominal);
  let peringatan: string | null = null;
  if (nilaiNominal > 0 && tujuanId && sumberId && tujuanId !== sumberId) {
    try {
      peringatan = rencanakanIsiEWallet(
        { dompetTujuanId: tujuanId, dompetSumberId: sumberId, nominal: nilaiNominal },
        keadaan.dompet,
        saldoPerDompet,
      ).peringatan;
    } catch {
      peringatan = null;
    }
  }
  const namaTujuan =
    keadaan.dompet.find((item) => item.id === tujuanId)?.nama ?? "e-wallet";

  function simpan() {
    try {
      const rencana = rencanakanIsiEWallet(
        { dompetTujuanId: tujuanId, dompetSumberId: sumberId, nominal: nilaiNominal },
        keadaan.dompet,
        saldoPerDompet,
      );
      terapkan((sekarang) =>
        tambahTransfer(sekarang, { ...rencana, terjadiPada: new Date() }),
      );
      tampilkanToast(`${rencana.keterangan} tercatat`);
      setTerbuka(false);
    } catch (kesalahan) {
      setGalat(
        kesalahan instanceof Error ? kesalahan.message : "Gagal menyimpan.",
      );
    }
  }

  const chip = (aktif: boolean) =>
    `flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm transition active:scale-[0.98] ${
      aktif
        ? "border-emas bg-emas/15 font-semibold text-emas"
        : "border-garis"
    }`;

  return (
    <>
      <button
        type="button"
        onClick={buka}
        className="kartu-kaca flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-[1.75rem] p-3 transition active:scale-[0.98]"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-kanvas/40 text-emas">
          <Ikon nama="transfer" className="h-5 w-5" />
        </span>
        <span className="text-xs font-medium">Isi e-wallet</span>
      </button>

      {terbuka ? (
        <LembarFormulir judul="Isi e-wallet" onTutup={() => setTerbuka(false)}>
          <form
            className="space-y-5"
            onSubmit={(peristiwa) => {
              peristiwa.preventDefault();
              simpan();
            }}
          >
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-redup">
                Isi ke
              </p>
              <div className="flex flex-wrap gap-2">
                {keadaan.dompet.map((dompet) => (
                  <button
                    key={dompet.id}
                    type="button"
                    aria-pressed={tujuanId === dompet.id}
                    onClick={() => {
                      setTujuanId(dompet.id);
                      if (sumberId === dompet.id) {
                        setSumberId(
                          keadaan.dompet.find((item) => item.id !== dompet.id)
                            ?.id ?? "",
                        );
                      }
                    }}
                    className={chip(tujuanId === dompet.id)}
                  >
                    <Ikon nama="dompet" className="h-4 w-4" />
                    {dompet.nama}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-garis bg-kanvas/35 px-5 py-5 text-center">
              <label
                htmlFor="nominal-isi-ewallet"
                className="text-xs font-semibold uppercase tracking-[0.14em] text-redup"
              >
                Nominal
              </label>
              <div className="flex items-baseline justify-center gap-1.5 pt-1">
                <span className="text-xl font-semibold text-emas">Rp</span>
                <input
                  id="nominal-isi-ewallet"
                  className="w-full max-w-[190px] bg-transparent text-center text-[40px] font-bold leading-none tracking-tight outline-none placeholder:text-redup/50"
                  inputMode="numeric"
                  placeholder="0"
                  value={nominal}
                  onChange={(peristiwa) =>
                    setNominal(formatIsianNominal(peristiwa.target.value))
                  }
                  autoFocus
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-redup">
                Kurangi dari
              </p>
              <div className="flex flex-wrap gap-2">
                {keadaan.dompet
                  .filter((dompet) => dompet.id !== tujuanId)
                  .map((dompet) => {
                    const saldo = saldoPerDompet.get(dompet.id);
                    return (
                      <button
                        key={dompet.id}
                        type="button"
                        aria-pressed={sumberId === dompet.id}
                        onClick={() => setSumberId(dompet.id)}
                        className={chip(sumberId === dompet.id)}
                      >
                        <Ikon nama="dompet" className="h-4 w-4" />
                        {dompet.nama}
                        <span className="text-xs text-redup">
                          {saldo === null || saldo === undefined
                            ? "belum diisi"
                            : tampilRupiah(saldo)}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {peringatan ? (
              <p className="rounded-2xl border border-emas/40 bg-emas/10 px-4 py-3 text-sm">
                {peringatan}
              </p>
            ) : null}
            <PesanGalat pesan={galat} />
            <TombolUtama type="submit">
              <Ikon nama="centang" className="h-5 w-5" />
              Isi {namaTujuan}
              {nilaiNominal > 0 ? ` ${tampilRupiah(nilaiNominal)}` : ""}
            </TombolUtama>
          </form>
        </LembarFormulir>
      ) : null}
    </>
  );
}
