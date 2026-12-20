import { describe, expect, it } from "vitest";
import { buatKeadaanAwal } from "@/data/keadaan-awal";
import { simpanHitunganFisik } from "@/data/repository-lokal";
import {
  bersihkanPecahan,
  hitungTotalFisik,
  jumlahLembar,
  saldoAwalUntukFisik,
} from "./hitung-fisik";
import { hitungSaldoDompet } from "./uang";

describe("hitung uang fisik", () => {
  it("menjumlahkan pecahan termasuk koin", () => {
    const pecahan = { "100000": 10, "50000": 4, "20000": 2, "500": 3 };
    expect(hitungTotalFisik(pecahan)).toBe(1_241_500);
    expect(jumlahLembar(pecahan)).toBe(19);
  });

  it("membuang pecahan tak dikenal dan jumlah tak sah", () => {
    expect(
      bersihkanPecahan({ "100000": 1, "75000": 5, "5000": 0, "2000": -1 }),
    ).toEqual({ "100000": 1 });
  });

  it("saldo awal untuk fisik = total − bersih catatan", () => {
    expect(saldoAwalUntukFisik(1_445_000, -258_000)).toBe(1_703_000);
    expect(saldoAwalUntukFisik(50_000, 80_000)).toBeNull();
  });

  it("simpan hitungan saja tidak mengubah saldo", () => {
    const awal = buatKeadaanAwal();
    const tunai = awal.dompet[0];
    const keadaan = {
      ...awal,
      dompet: awal.dompet.map((d) =>
        d.id === tunai.id ? { ...d, saldoAwal: 1_700_000 } : d,
      ),
    };
    const hasil = simpanHitunganFisik(keadaan, tunai.id, {
      pecahan: { "100000": 14, "20000": 2, "5000": 1 },
      samakanSaldo: false,
      dihitungPada: "2026-12-20T10:00:00.000Z",
    });
    const dompet = hasil.dompet.find((d) => d.id === tunai.id)!;
    expect(dompet.saldoAwal).toBe(1_700_000);
    expect(hitungTotalFisik(dompet.hitunganFisik!.pecahan)).toBe(1_445_000);
  });

  it("samakan saldo membuat saldo akhir persis total fisik", () => {
    const awal = buatKeadaanAwal();
    const tunai = awal.dompet[0];
    const keadaan = {
      ...awal,
      dompet: awal.dompet.map((d) =>
        d.id === tunai.id ? { ...d, saldoAwal: 1_700_000 } : d,
      ),
      transaksi: [
        {
          id: "t1",
          jenis: "keluar" as const,
          nominal: 58_000,
          dompetId: tunai.id,
          kategoriId: null,
          keterangan: "Angkot",
          terjadiPada: new Date("2026-12-18T00:00:00Z"),
        },
      ],
    };
    const hasil = simpanHitunganFisik(keadaan, tunai.id, {
      pecahan: { "100000": 14, "20000": 2, "5000": 1 },
      samakanSaldo: true,
      dihitungPada: "2026-12-20T10:00:00.000Z",
    });
    const dompet = hasil.dompet.find((d) => d.id === tunai.id)!;
    expect(dompet.saldoAwal).toBe(1_503_000);
    expect(
      hitungSaldoDompet(dompet, hasil.transaksi, hasil.transfer),
    ).toBe(1_445_000);
  });

  it("menolak penyamaan bila bersih catatan melebihi fisik", () => {
    const awal = buatKeadaanAwal();
    const tunai = awal.dompet[0];
    const keadaan = {
      ...awal,
      transaksi: [
        {
          id: "t1",
          jenis: "masuk" as const,
          nominal: 80_000,
          dompetId: tunai.id,
          kategoriId: null,
          keterangan: "Masuk",
          terjadiPada: new Date("2026-12-18T00:00:00Z"),
        },
      ],
    };
    expect(() =>
      simpanHitunganFisik(keadaan, tunai.id, {
        pecahan: { "50000": 1 },
        samakanSaldo: true,
        dihitungPada: "2026-12-20T10:00:00.000Z",
      }),
    ).toThrow(/tidak bisa disamakan/);
  });
});
