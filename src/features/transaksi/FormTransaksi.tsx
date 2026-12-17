"use client";

import { useState } from "react";
import { tanggalJakarta } from "@/domain/rekap";
import type { JenisTransaksi, Transaksi } from "@/domain/tipe";
import {
  pilihanTerakhir,
  tambahTemplate,
  tambahTransaksi,
  ubahTransaksi,
} from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { BarisTemplateCepat } from "@/features/template";
import { Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import {
  Bidang,
  LembarFormulir,
  PesanGalat,
  PilihanSegmen,
  TombolUtama,
  formatIsianNominal,
  kelasInput,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";

const PILIHAN_JENIS: { nilai: JenisTransaksi; label: string; ikon: NamaIkon }[] =
  [
    { nilai: "masuk", label: "Masuk", ikon: "masuk" },
    { nilai: "keluar", label: "Keluar", ikon: "keluar" },
    { nilai: "jajan", label: "Jajan", ikon: "jajan" },
  ];

const WARNA_JENIS: Record<JenisTransaksi, string> = {
  masuk: "var(--arnest-masuk)",
  keluar: "var(--arnest-keluar)",
  jajan: "var(--arnest-jajan)",
};

// Form catat/ubah transaksi: nominal besar di atas (prinsip catat
// dalam hitungan detik), jenis tersegmentasi, kategori dan dompet
// sebagai chip ketuk — bukan form HTML mentah. Validasi aturan
// bisnis di repository/domain; form hanya menampilkan pesannya.
export function FormTransaksi({
  transaksiAwal,
  jenisAwal = "jajan",
  onTutup,
}: {
  transaksiAwal?: Transaksi;
  jenisAwal?: JenisTransaksi;
  onTutup: () => void;
}) {
  const { keadaan, terapkan } = useArNest();
  const [jenis, setJenis] = useState<JenisTransaksi>(
    transaksiAwal?.jenis ?? jenisAwal,
  );
  // Ingatan terakhir per jenis: form membuka dengan kategori +
  // dompet yang terakhir dipakai untuk jenis ini.
  const terakhirAwal = transaksiAwal
    ? null
    : pilihanTerakhir(keadaan, jenisAwal);
  const [nominal, setNominal] = useState(
    transaksiAwal ? formatIsianNominal(String(transaksiAwal.nominal)) : "",
  );
  const [dompetId, setDompetId] = useState(
    transaksiAwal?.dompetId ??
      terakhirAwal?.dompetId ??
      keadaan.dompet[0]?.id ??
      "",
  );
  const [kategoriId, setKategoriId] = useState<string>(
    transaksiAwal?.kategoriId ?? terakhirAwal?.kategoriId ?? "",
  );
  const [tanggal, setTanggal] = useState(
    transaksiAwal
      ? tanggalJakarta(transaksiAwal.terjadiPada)
      : tanggalJakarta(new Date()),
  );
  const [keterangan, setKeterangan] = useState(
    transaksiAwal?.keterangan ?? "",
  );
  const [galat, setGalat] = useState<string | null>(null);

  const kategoriSesuai = keadaan.kategori.filter(
    (item) => item.jenis === jenis,
  );

  function simpan() {
    const input = {
      jenis,
      nominal: parseNominal(nominal),
      dompetId,
      kategoriId: kategoriId || null,
      keterangan: keterangan.trim(),
      // Tengah hari Jakarta: tanggal pilihan tidak bergeser zona.
      terjadiPada: new Date(`${tanggal}T12:00:00+07:00`),
    };
    try {
      terapkan((sekarang) =>
        transaksiAwal
          ? ubahTransaksi(sekarang, transaksiAwal.id, input)
          : tambahTransaksi(sekarang, input),
      );
      tampilkanToast(
        transaksiAwal ? "Transaksi diperbarui" : "Transaksi tercatat",
      );
      onTutup();
    } catch (kesalahan) {
      setGalat(
        kesalahan instanceof Error ? kesalahan.message : "Gagal menyimpan.",
      );
    }
  }

  function simpanSebagaiTemplate() {
    try {
      terapkan((sekarang) =>
        tambahTemplate(sekarang, {
          jenis,
          nominal: parseNominal(nominal),
          dompetId,
          kategoriId: kategoriId || null,
          keterangan: keterangan.trim(),
        }),
      );
      tampilkanToast("Template tersimpan");
    } catch (kesalahan) {
      setGalat(
        kesalahan instanceof Error ? kesalahan.message : "Gagal menyimpan.",
      );
    }
  }

  return (
    <LembarFormulir
      judul={transaksiAwal ? "Ubah transaksi" : "Catat transaksi"}
      onTutup={onTutup}
    >
      <form
        className="space-y-5"
        onSubmit={(peristiwa) => {
          peristiwa.preventDefault();
          simpan();
        }}
      >
        <PilihanSegmen
          label="Jenis transaksi"
          nilai={jenis}
          onPilih={(nilai) => {
            setJenis(nilai);
            if (!transaksiAwal) {
              const terakhir = pilihanTerakhir(keadaan, nilai);
              setKategoriId(terakhir?.kategoriId ?? "");
              if (terakhir) setDompetId(terakhir.dompetId);
            } else {
              setKategoriId("");
            }
          }}
          pilihan={PILIHAN_JENIS.map((pilihan) => ({
            nilai: pilihan.nilai,
            label: pilihan.label,
            ikon: <Ikon nama={pilihan.ikon} className="h-4 w-4" />,
          }))}
        />

        {!transaksiAwal ? (
          <BarisTemplateCepat onTercatat={onTutup} />
        ) : null}

        <div className="rounded-[1.75rem] border border-garis bg-kanvas/35 px-5 py-5 text-center">
          <label
            htmlFor="nominal-transaksi"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-redup"
          >
            Nominal
          </label>
          <div className="flex items-baseline justify-center gap-1.5 pt-1">
            <span
              className="text-xl font-semibold"
              style={{ color: WARNA_JENIS[jenis] }}
            >
              Rp
            </span>
            <input
              id="nominal-transaksi"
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
            Kategori
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={kategoriId === ""}
              onClick={() => setKategoriId("")}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm transition ${
                kategoriId === ""
                  ? "border-emas bg-emas/15 font-semibold text-emas"
                  : "border-garis text-redup"
              }`}
            >
              Tanpa kategori
            </button>
            {kategoriSesuai.map((kategori) => {
              const aktif = kategoriId === kategori.id;
              return (
                <button
                  key={kategori.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setKategoriId(kategori.id)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${
                    aktif
                      ? "border-emas bg-emas/15 font-semibold text-emas"
                      : "border-garis"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: kategori.warna }}
                  />
                  {kategori.nama}
                </button>
              );
            })}
          </div>
        </div>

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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Bidang label="Tanggal">
            <input
              type="date"
              className={kelasInput}
              value={tanggal}
              onChange={(peristiwa) => setTanggal(peristiwa.target.value)}
            />
          </Bidang>
          <Bidang label="Keterangan">
            <input
              className={kelasInput}
              placeholder="mis. kopi susu"
              value={keterangan}
              onChange={(peristiwa) => setKeterangan(peristiwa.target.value)}
            />
          </Bidang>
        </div>

        <PesanGalat pesan={galat} />
        <button
          type="button"
          onClick={simpanSebagaiTemplate}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-garis bg-kanvas/30 px-5 py-2.5 text-sm font-medium transition active:scale-[0.99]"
        >
          <Ikon nama="kilat" className="h-4 w-4 text-emas" />
          Simpan sebagai template catat kilat
        </button>
        <TombolUtama type="submit">
          <Ikon nama="centang" className="h-5 w-5" />
          {transaksiAwal ? "Simpan perubahan" : "Simpan transaksi"}
        </TombolUtama>
      </form>
    </LembarFormulir>
  );
}
