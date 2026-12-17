import { describe, expect, it } from "vitest";
import type {
  AlokasiTabungan,
  Dompet,
  Transaksi,
  TransferDompet,
} from "./tipe";
import {
  hitungRingkasanKeuangan,
  hitungSaldoDompet,
  isNominalValid,
} from "./uang";

const tunai: Dompet = { id: "tunai", nama: "Tunai", saldoAwal: 1_700_000 };
const dana: Dompet = { id: "dana", nama: "DANA", saldoAwal: null };
const alokasiAwal: AlokasiTabungan[] = [
  {
    id: "a1",
    dompetId: "tunai",
    arah: "setor",
    nominal: 1_000_000,
    terjadiPada: new Date("2026-12-16T09:00:00+07:00"),
  },
];

describe("isNominalValid", () => {
  it("hanya menerima integer rupiah positif", () => {
    expect(isNominalValid(10_000)).toBe(true);
    expect(isNominalValid(0)).toBe(false);
    expect(isNominalValid(-5_000)).toBe(false);
    expect(isNominalValid(1_500.5)).toBe(false);
  });
});

describe("hitungSaldoDompet", () => {
  it("saldo awal + masuk − keluar/jajan + transfer masuk − transfer keluar", () => {
    const transaksi: Transaksi[] = [
      {
        id: "x1",
        jenis: "masuk",
        nominal: 100_000,
        dompetId: "tunai",
        kategoriId: null,
        keterangan: "",
        terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
      },
      {
        id: "x2",
        jenis: "jajan",
        nominal: 15_000,
        dompetId: "tunai",
        kategoriId: null,
        keterangan: "kopi",
        terjadiPada: new Date("2026-12-16T11:00:00+07:00"),
      },
    ];
    const transfer: TransferDompet[] = [
      {
        id: "t1",
        dompetAsalId: "tunai",
        dompetTujuanId: "dana",
        nominal: 50_000,
        keterangan: "Isi DANA",
        terjadiPada: new Date("2026-12-16T12:00:00+07:00"),
      },
    ];
    expect(hitungSaldoDompet(tunai, transaksi, transfer)).toBe(1_735_000);
    expect(hitungSaldoDompet(dana, transaksi, transfer)).toBeNull();
  });
});

describe("hitungRingkasanKeuangan", () => {
  it("uang bebas = total − tabungan pada snapshot awal Zennn", () => {
    const ringkasan = hitungRingkasanKeuangan([tunai], [], [], alokasiAwal);
    expect(ringkasan.totalUang).toBe(1_700_000);
    expect(ringkasan.tabungan).toBe(1_000_000);
    expect(ringkasan.uangBebas).toBe(700_000);
  });

  it("dompet belum diisi tidak dikarang sebagai Rp0", () => {
    const ringkasan = hitungRingkasanKeuangan(
      [tunai, dana],
      [],
      [],
      alokasiAwal,
    );
    expect(ringkasan.totalUang).toBe(1_700_000);
    expect(ringkasan.dompetBelumDiisi).toEqual(["DANA"]);
  });

  it("transfer antar dompet tidak mengubah total uang", () => {
    const ovo: Dompet = { id: "ovo", nama: "OVO", saldoAwal: 0 };
    const transfer: TransferDompet[] = [
      {
        id: "t1",
        dompetAsalId: "tunai",
        dompetTujuanId: "ovo",
        nominal: 50_000,
        keterangan: "Isi DANA",
        terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
      },
    ];
    const ringkasan = hitungRingkasanKeuangan(
      [tunai, ovo],
      [],
      transfer,
      alokasiAwal,
    );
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
    const ringkasan = hitungRingkasanKeuangan(
      [tunai],
      transaksi,
      [],
      alokasiAwal,
    );
    expect(ringkasan.tabungan).toBe(1_000_000);
    expect(ringkasan.uangBebas).toBe(685_000);
  });

  it("tarik tabungan mengembalikan uang ke bebas", () => {
    const alokasi: AlokasiTabungan[] = [
      ...alokasiAwal,
      {
        id: "a2",
        dompetId: "tunai",
        arah: "tarik",
        nominal: 200_000,
        terjadiPada: new Date("2026-12-17T09:00:00+07:00"),
      },
    ];
    const ringkasan = hitungRingkasanKeuangan([tunai], [], [], alokasi);
    expect(ringkasan.tabungan).toBe(800_000);
    expect(ringkasan.uangBebas).toBe(900_000);
  });
});
