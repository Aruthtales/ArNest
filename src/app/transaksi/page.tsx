"use client";

import { useMemo, useState } from "react";
import { hitungRekapRentang, tanggalJakarta } from "@/domain/rekap";
import type { JenisTransaksi } from "@/domain/tipe";
import { TransferDompet } from "@/features/dompet";
import { useArNest } from "@/features/keadaan";
import { DaftarTransaksi, FormTransaksi } from "@/features/transaksi";
import { AvatarIkon, type NamaIkon } from "@/shared/komponen/Ikon";
import { JudulHalaman, Kartu } from "@/shared/komponen/Kartu";
import { TombolTambahMelayang } from "@/shared/komponen/NavigasiBawah";
import { tampilRupiah } from "@/shared/format-rupiah";

const RINGKASAN: {
  jenis: JenisTransaksi;
  label: string;
  ikon: NamaIkon;
  kelas: string;
}[] = [
  { jenis: "masuk", label: "Masuk", ikon: "masuk", kelas: "text-masuk" },
  { jenis: "keluar", label: "Keluar", ikon: "keluar", kelas: "text-keluar" },
  { jenis: "jajan", label: "Jajan", ikon: "jajan", kelas: "text-jajan" },
];

export default function TransaksiPage() {
  const { keadaan, siap } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);
  const hariIni = tanggalJakarta(new Date());
  const bulanIni = hariIni.slice(0, 7);
  const ringkasan = useMemo(
    () =>
      hitungRekapRentang(keadaan.transaksi, `${bulanIni}-01`, hariIni),
    [keadaan.transaksi, bulanIni, hariIni],
  );
  const nominal: Record<JenisTransaksi, number> = {
    masuk: ringkasan.totalMasuk,
    keluar: ringkasan.totalKeluar,
    jajan: ringkasan.totalJajan,
  };
  const namaBulan = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <JudulHalaman
        judul="Transaksi"
        keterangan={`Arus uang ${namaBulan}`}
      />
      {siap ? (
        <>
          <section
            aria-label={`Ringkasan ${namaBulan}`}
            className="grid grid-cols-3 gap-3"
          >
            {RINGKASAN.map((item) => (
              <div
                key={item.jenis}
                className="kartu-kaca min-w-0 rounded-[1.75rem] p-3.5 sm:p-4"
              >
                <div className="flex items-center gap-2 text-redup">
                  <span className={item.kelas}>
                    <AvatarIkon nama={item.ikon} className="h-8 w-8 rounded-xl" />
                  </span>
                  <p className="text-xs font-medium">{item.label}</p>
                </div>
                <p className="truncate pt-2.5 text-[15px] font-bold tracking-tight sm:text-lg">
                  {tampilRupiah(nominal[item.jenis])}
                </p>
              </div>
            ))}
          </section>
          <DaftarTransaksi />
          <TransferDompet />
          <TombolTambahMelayang
            label="Catat transaksi"
            onClick={() => setFormTerbuka(true)}
          />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-redup">Memuat data lokal…</p>
        </Kartu>
      )}
      {formTerbuka ? (
        <FormTransaksi onTutup={() => setFormTerbuka(false)} />
      ) : null}
    </div>
  );
}
