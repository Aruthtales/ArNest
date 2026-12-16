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
