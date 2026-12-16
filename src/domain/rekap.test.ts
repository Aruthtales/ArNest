import { describe, expect, it } from "vitest";
import type { Transaksi } from "./tipe";
import { hitungRekapHarian, tanggalJakarta } from "./rekap";

function transaksi(
  sebagian: Partial<Transaksi> & Pick<Transaksi, "jenis" | "nominal" | "terjadiPada">,
): Transaksi {
  return {
    id: Math.random().toString(36),
    dompetId: "tunai",
    kategoriId: null,
    keterangan: "",
    ...sebagian,
  };
}

describe("tanggalJakarta", () => {
  it("batas hari mengikuti Asia/Jakarta, bukan UTC", () => {
    // 17:30 UTC = 00:30 WIB hari berikutnya.
    expect(tanggalJakarta(new Date("2026-12-16T17:30:00Z"))).toBe("2026-12-17");
    expect(tanggalJakarta(new Date("2026-12-16T16:59:00Z"))).toBe("2026-12-16");
  });
});

describe("hitungRekapHarian", () => {
  it("memisahkan masuk, keluar, dan jajan pada tanggal Jakarta itu", () => {
    const daftar = [
      transaksi({
        jenis: "masuk",
        nominal: 100_000,
        terjadiPada: new Date("2026-12-16T08:00:00+07:00"),
      }),
      transaksi({
        jenis: "keluar",
        nominal: 30_000,
        terjadiPada: new Date("2026-12-16T12:00:00+07:00"),
      }),
      transaksi({
        jenis: "jajan",
        nominal: 15_000,
        terjadiPada: new Date("2026-12-16T15:00:00+07:00"),
      }),
      // Lewat tengah malam Jakarta: masuk rekap hari berikutnya.
      transaksi({
        jenis: "jajan",
        nominal: 99_000,
        terjadiPada: new Date("2026-12-16T17:30:00Z"),
      }),
    ];
    const rekap = hitungRekapHarian(daftar, "2026-12-16");
    expect(rekap.totalMasuk).toBe(100_000);
    expect(rekap.totalKeluar).toBe(30_000);
    expect(rekap.totalJajan).toBe(15_000);
    expect(rekap.pengeluaranTerbesar?.nominal).toBe(30_000);
  });

  it("hari tanpa transaksi menghasilkan rekap nol yang jujur", () => {
    const rekap = hitungRekapHarian([], "2026-12-16");
    expect(rekap).toEqual({
      tanggal: "2026-12-16",
      totalMasuk: 0,
      totalKeluar: 0,
      totalJajan: 0,
      pengeluaranTerbesar: null,
    });
  });
});

import {
  deretPengeluaranHarian,
  hitungPengeluaranPerKategori,
  hitungRekapRentang,
  pengeluaranPerTanggalBulan,
} from "./rekap";

describe("rekap rentang, kategori, deret, heatmap", () => {
  const daftar = [
    transaksi({
      jenis: "masuk",
      nominal: 500_000,
      terjadiPada: new Date("2026-12-10T08:00:00+07:00"),
    }),
    transaksi({
      jenis: "keluar",
      nominal: 40_000,
      kategoriId: "makan",
      terjadiPada: new Date("2026-12-15T12:00:00+07:00"),
    }),
    transaksi({
      jenis: "jajan",
      nominal: 10_000,
      kategoriId: "jajan",
      terjadiPada: new Date("2026-12-15T15:00:00+07:00"),
    }),
    transaksi({
      jenis: "jajan",
      nominal: 30_000,
      kategoriId: "makan",
      terjadiPada: new Date("2026-12-16T15:00:00+07:00"),
    }),
  ];

  it("rentang mingguan memisahkan masuk/keluar/jajan", () => {
    const rekap = hitungRekapRentang(daftar, "2026-12-10", "2026-12-16");
    expect(rekap).toEqual({
      totalMasuk: 500_000,
      totalKeluar: 40_000,
      totalJajan: 40_000,
      jumlahTransaksi: 4,
    });
  });

  it("pengeluaran per kategori berpersentase, urut terbesar", () => {
    const hasil = hitungPengeluaranPerKategori(
      daftar,
      "2026-12-01",
      "2026-12-31",
    );
    expect(hasil[0]).toEqual({ kategoriId: "makan", total: 70_000, persen: 88 });
    expect(hasil[1]).toEqual({ kategoriId: "jajan", total: 10_000, persen: 13 });
  });

  it("deret 7 hari dan heatmap bulan dari data yang sama", () => {
    const deret = deretPengeluaranHarian(
      daftar,
      new Date("2026-12-16T20:00:00+07:00"),
      7,
    );
    expect(deret).toHaveLength(7);
    expect(deret[6]).toEqual({ tanggal: "2026-12-16", total: 30_000 });
    expect(deret[5]).toEqual({ tanggal: "2026-12-15", total: 50_000 });
    const heatmap = pengeluaranPerTanggalBulan(daftar, "2026-12");
    expect(heatmap.get("2026-12-15")).toBe(50_000);
    expect(heatmap.get("2026-12-16")).toBe(30_000);
  });

  it("transaksi backdated mengubah rekap harinya", () => {
    const sebelum = hitungRekapHarian(daftar, "2026-12-14");
    const sesudah = hitungRekapHarian(
      [
        ...daftar,
        transaksi({
          jenis: "jajan",
          nominal: 5_000,
          terjadiPada: new Date("2026-12-14T10:00:00+07:00"),
        }),
      ],
      "2026-12-14",
    );
    expect(sebelum.totalJajan).toBe(0);
    expect(sesudah.totalJajan).toBe(5_000);
  });
});
