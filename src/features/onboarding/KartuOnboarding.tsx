"use client";

import { useState } from "react";
import { selesaikanOnboarding } from "@/data/repository-lokal";
import { useArNest } from "@/features/keadaan";
import { Kartu } from "@/shared/komponen/Kartu";
import {
  Bidang,
  PesanGalat,
  TombolUtama,
  kelasInput,
  parseNominal,
} from "@/shared/komponen/formulir";

// Onboarding eksplisit: angka awal Zennn (Tunai Rp1.700.000,
// terkunci Rp1.000.000) hanya isian awal yang bisa diubah, dan
// baru masuk data setelah ia menekan tombolnya. DANA/OVO tetap
// belum diisi sampai ia isi sendiri di Kelola dompet.
export function KartuOnboarding() {
  const { keadaan, terapkan } = useArNest();
  const [saldoTunai, setSaldoTunai] = useState("1700000");
  const [terkunci, setTerkunci] = useState("1000000");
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
    } catch (kesalahan) {
      setGalat(kesalahan instanceof Error ? kesalahan.message : "Gagal.");
    }
  }

  return (
    <Kartu judul="Selamat datang di ArNest">
      <p className="pb-3 text-sm text-teks/70">
        Data saat ini tersimpan lokal di perangkat ini sampai Supabase
        terhubung — belum tersinkron ke mana pun. Isi saldo awalmu;
        angka di bawah isian awal dari catatanmu, silakan diubah.
        DANA dan OVO tetap &ldquo;belum diisi&rdquo; sampai kamu isi.
      </p>
      <div className="space-y-3">
        <Bidang label="Saldo awal Tunai (Rp)">
          <input
            className={kelasInput}
            inputMode="numeric"
            value={saldoTunai}
            onChange={(peristiwa) => setSaldoTunai(peristiwa.target.value)}
          />
        </Bidang>
        <Bidang label="Tabungan terkunci di Tunai (Rp)">
          <input
            className={kelasInput}
            inputMode="numeric"
            value={terkunci}
            onChange={(peristiwa) => setTerkunci(peristiwa.target.value)}
          />
        </Bidang>
        <PesanGalat pesan={galat} />
        <TombolUtama onClick={() => mulai(true)}>
          Pakai angka ini, mulai
        </TombolUtama>
        <button
          type="button"
          onClick={() => mulai(false)}
          className="w-full rounded-full border border-garis px-4 py-3 font-semibold"
        >
          Mulai kosong, isi nanti
        </button>
      </div>
    </Kartu>
  );
}
