import { describe, expect, it } from "vitest";
import type { Dompet, Transaksi, TransferDompet } from "./tipe";
import { hitungRingkasanKeuangan, isNominalValid } from "./uang";

const tunai: Dompet = {
  id: "tunai",
  nama: "Tunai",
  saldoAwal: 1_700_000,
  tabungan: 1_000_000,
};
const dana: Dompet = { id: "dana", nama: "DANA", saldoAwal: null, tabungan: 0 };

describe("isNominalValid", () => {
  it("hanya menerima integer rupiah positif", () => {
    expect(isNominalValid(10_000)).toBe(true);
    expect(isNominalValid(0)).toBe(false);
    expect(isNominalValid(-5_000)).toBe(false);
    expect(isNominalValid(1_500.5)).toBe(false);
  });
});

describe("hitungRingkasanKeuangan", () => {
  it("uang bebas = total − tabungan pada snapshot awal Zennn", () => {
    const ringkasan = hitungRingkasanKeuangan([tunai], [], []);
    expect(ringkasan.totalUang).toBe(1_700_000);
    expect(ringkasan.tabungan).toBe(1_000_000);
    expect(ringkasan.uangBebas).toBe(700_000);
  });

  it("dompet belum diisi tidak dikarang sebagai Rp0", () => {
    const ringkasan = hitungRingkasanKeuangan([tunai, dana], [], []);
    expect(ringkasan.totalUang).toBe(1_700_000);
    expect(ringkasan.dompetBelumDiisi).toEqual(["DANA"]);
  });

  it("transfer antar dompet tidak mengubah total uang", () => {
    const ovo: Dompet = { id: "ovo", nama: "OVO", saldoAwal: 0, tabungan: 0 };
    const transfer: TransferDompet[] = [
      {
        id: "t1",
        dompetAsalId: "tunai",
        dompetTujuanId: "ovo",
        nominal: 50_000,
        terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
      },
    ];
    const ringkasan = hitungRingkasanKeuangan([tunai, ovo], [], transfer);
    expect(ringkasan.totalUang).toBe(1_700_000);
    expect(ringkasan.uangBebas).toBe(700_000);
  });

  it("jajan mengurangi uang bebas, bukan tabungan", () => {
    const transaksi: Transaksi[] = [
      {
        id: "x1",
        jenis: "jajan",
        nominal: 15_000,
        dompetId: "tunai",
        kategoriId: null,
        keterangan: "kopi",
        terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
      },
    ];
    const ringkasan = hitungRingkasanKeuangan([tunai], transaksi, []);
    expect(ringkasan.tabungan).toBe(1_000_000);
    expect(ringkasan.uangBebas).toBe(685_000);
  });
});
