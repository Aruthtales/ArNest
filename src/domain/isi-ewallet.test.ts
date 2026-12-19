import { describe, expect, it } from "vitest";
import type { Dompet } from "./tipe";
import {
  pilihanBawaanIsiEWallet,
  rencanakanIsiEWallet,
} from "./isi-ewallet";

const dompet: Dompet[] = [
  { id: "tunai", nama: "Tunai", saldoAwal: 1_703_000 },
  { id: "dana", nama: "DANA", saldoAwal: 0 },
  { id: "ovo", nama: "OVO", saldoAwal: null },
];
const saldo = new Map<string, number | null>([
  ["tunai", 1_445_000],
  ["dana", 104_000],
  ["ovo", null],
]);

describe("rencanakanIsiEWallet", () => {
  it("isi DANA dari Tunai jadi transfer berketerangan otomatis", () => {
    const rencana = rencanakanIsiEWallet(
      { dompetTujuanId: "dana", dompetSumberId: "tunai", nominal: 50_000 },
      dompet,
      saldo,
    );
    expect(rencana).toEqual({
      dompetAsalId: "tunai",
      dompetTujuanId: "dana",
      nominal: 50_000,
      keterangan: "Isi DANA",
      peringatan: null,
    });
  });

  it("sumber sama dengan tujuan ditolak", () => {
    expect(() =>
      rencanakanIsiEWallet(
        { dompetTujuanId: "dana", dompetSumberId: "dana", nominal: 10_000 },
        dompet,
        saldo,
      ),
    ).toThrow("tidak boleh dompet yang sama");
  });

  it("nominal nol ditolak", () => {
    expect(() =>
      rencanakanIsiEWallet(
        { dompetTujuanId: "ovo", dompetSumberId: "tunai", nominal: 0 },
        dompet,
        saldo,
      ),
    ).toThrow("lebih dari Rp0");
  });

  it("saldo sumber kurang diperingatkan, tidak diblokir", () => {
    const rencana = rencanakanIsiEWallet(
      { dompetTujuanId: "ovo", dompetSumberId: "dana", nominal: 200_000 },
      dompet,
      saldo,
    );
    expect(rencana.peringatan).toContain("Saldo DANA");
    expect(rencana.keterangan).toBe("Isi OVO");
  });

  it("saldo sumber belum diisi tidak dikarang peringatan", () => {
    const rencana = rencanakanIsiEWallet(
      { dompetTujuanId: "dana", dompetSumberId: "ovo", nominal: 20_000 },
      dompet,
      saldo,
    );
    expect(rencana.peringatan).toBeNull();
  });
});

describe("pilihanBawaanIsiEWallet", () => {
  it("tujuan e-wallet pertama, sumber Tunai", () => {
    expect(pilihanBawaanIsiEWallet(dompet)).toEqual({
      tujuanId: "dana",
      sumberId: "tunai",
    });
  });
});
