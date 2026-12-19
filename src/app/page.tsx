"use client";

import { useState } from "react";
import type { JenisTransaksi } from "@/domain/tipe";
import { StatusSinkronRingkas } from "@/features/akun";
import { DaftarDompet, TombolIsiEWallet } from "@/features/dompet";
import { useArNest } from "@/features/keadaan";
import { KartuOnboarding } from "@/features/onboarding";
import { KartuBatasJajan } from "@/features/pengaturan";
import { KartuRekapKemarin } from "@/features/rekap";
import { RingkasanTabungan } from "@/features/tabungan";
import { KartuTemplate } from "@/features/template";
import { FormTransaksi } from "@/features/transaksi";
import { Ikon, type NamaIkon } from "@/shared/komponen/Ikon";
import { Kartu } from "@/shared/komponen/Kartu";
import { LogoArNest } from "@/shared/komponen/LogoArNest";
import { TombolTambahMelayang } from "@/shared/komponen/NavigasiBawah";

function sapaan(): string {
  const jamJakarta = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hour12: false,
    }).format(new Date()),
  );
  if (jamJakarta < 11) return "Selamat pagi";
  if (jamJakarta < 15) return "Selamat siang";
  if (jamJakarta < 19) return "Selamat sore";
  return "Selamat malam";
}

function tanggalHariIni(): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

const AKSI_CEPAT: {
  jenis: JenisTransaksi;
  label: string;
  ikon: NamaIkon;
  kelas: string;
}[] = [
  { jenis: "masuk", label: "Masuk", ikon: "masuk", kelas: "text-masuk" },
  { jenis: "keluar", label: "Keluar", ikon: "keluar", kelas: "text-keluar" },
  { jenis: "jajan", label: "Jajan", ikon: "jajan", kelas: "text-jajan" },
];

// Beranda: sapaan tenang, hero saldo, aksi catat cepat, lalu
// batas jajan + rekap kemarin + dompet. Di desktop dua kolom
// supaya tidak terasa kolom ponsel yang direntangkan.
export default function BerandaPage() {
  const { siap } = useArNest();
  const [jenisCatat, setJenisCatat] = useState<JenisTransaksi | null>(null);

  return (
    <div className="space-y-6">
      <header className="naik-lembut flex items-center gap-3.5 px-1 pt-2">
        <LogoArNest className="h-12 w-12 shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-[26px] font-bold leading-tight tracking-tight">
            {sapaan()}, Zennn
          </h1>
          <p className="truncate text-sm text-redup">{tanggalHariIni()}</p>
          <StatusSinkronRingkas />
        </div>
      </header>

      {siap ? (
        <>
          <KartuOnboarding />
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-5">
              <RingkasanTabungan />
              <section
                aria-label="Catat cepat"
                className="grid grid-cols-4 gap-2.5"
              >
                {AKSI_CEPAT.map((aksi) => (
                  <button
                    key={aksi.jenis}
                    type="button"
                    onClick={() => setJenisCatat(aksi.jenis)}
                    className="kartu-kaca flex min-h-[92px] flex-col items-center justify-center gap-2 rounded-[1.75rem] p-3 transition active:scale-[0.98]"
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full bg-kanvas/40 ${aksi.kelas}`}
                    >
                      <Ikon nama={aksi.ikon} className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-medium">
                      {aksi.label}
                    </span>
                  </button>
                ))}
                <TombolIsiEWallet />
              </section>
              <KartuTemplate />
              <DaftarDompet />
            </div>
            <div className="min-w-0 space-y-5">
              <KartuBatasJajan />
              <KartuRekapKemarin />
            </div>
          </div>
          <TombolTambahMelayang
            label="Catat transaksi"
            onClick={() => setJenisCatat("jajan")}
          />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-redup">Memuat data lokal…</p>
        </Kartu>
      )}

      {jenisCatat ? (
        <FormTransaksi
          jenisAwal={jenisCatat}
          onTutup={() => setJenisCatat(null)}
        />
      ) : null}
    </div>
  );
}
