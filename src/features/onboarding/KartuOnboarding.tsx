"use client";

import { useState } from "react";
import { selesaikanOnboarding } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { Kartu } from "@/shared/komponen/Kartu";
import { LogoArNest } from "@/shared/komponen/LogoArNest";
import {
  Bidang,
  PesanGalat,
  TombolKedua,
  TombolUtama,
  formatIsianNominal,
  kelasInput,
  parseNominal,
  tampilkanToast,
} from "@/shared/komponen/formulir";

// Onboarding eksplisit: angka awal Zennn (Tunai Rp1.700.000,
// terkunci Rp1.000.000) hanya isian awal yang bisa diubah, dan
// baru masuk data setelah ia menekan tombolnya. DANA/OVO tetap
// belum diisi sampai ia isi sendiri di Kelola dompet.
export function KartuOnboarding() {
  const { keadaan, terapkan } = useArNest();
  const [saldoTunai, setSaldoTunai] = useState("1.700.000");
  const [terkunci, setTerkunci] = useState("1.000.000");
  const [galat, setGalat] = useState<string | null>(null);

  if (keadaan.onboardingSelesai) return null;

  function mulai(denganAngka: boolean) {
    try {
      terapkan((sekarang) =>
        selesaikanOnboarding(sekarang, {
          saldoTunai: denganAngka ? parseNominal(saldoTunai) : null,
          tabunganTerkunci: denganAngka ? parseNominal(terkunci) : 0,
        }),
      );
      tampilkanToast("ArNest siap dipakai");
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu hero className="naik-lembut">
      <div className="flex flex-col items-center text-center">
        <LogoArNest className="h-16 w-16" />
        <h2 className="pt-4 text-2xl font-bold tracking-tight">
          Selamat datang di ArNest
        </h2>
        <p className="max-w-md pt-2 text-sm leading-relaxed text-redup">
          Rumahnya dimensi HARTA. Data tersimpan lokal di perangkat ini
          dan aplikasi bisa dipakai penuh tanpa internet. Isi saldo
          awalmu; angka di bawah isian awal dari catatanmu, silakan
          diubah. DANA dan OVO tetap &ldquo;belum diisi&rdquo; sampai
          kamu isi.
        </p>
      </div>
      <div className="mx-auto max-w-md space-y-4 pt-6">
        <Bidang label="Saldo awal Tunai (Rp)">
          <input
            className={`${kelasInput} text-center text-lg font-semibold`}
            inputMode="numeric"
            value={saldoTunai}
            onChange={(peristiwa) =>
              setSaldoTunai(formatIsianNominal(peristiwa.target.value))
            }
          />
        </Bidang>
        <Bidang label="Tabungan terkunci di Tunai (Rp)">
          <input
            className={`${kelasInput} text-center text-lg font-semibold`}
            inputMode="numeric"
            value={terkunci}
            onChange={(peristiwa) =>
              setTerkunci(formatIsianNominal(peristiwa.target.value))
            }
          />
        </Bidang>
        <PesanGalat pesan={galat} />
        <TombolUtama onClick={() => mulai(true)}>
          Pakai angka ini, mulai
        </TombolUtama>
        <TombolKedua onClick={() => mulai(false)}>
          Mulai kosong, isi nanti
        </TombolKedua>
      </div>
    </Kartu>
  );
}
