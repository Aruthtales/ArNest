import { describe, expect, it } from "vitest";
import {
  hitungBatasJajan,
  hitungSisaHariSampaiPemasukan,
  labelSumberBatasJajan,
} from "./batas-jajan";

// 16-12-2026 18:50 WIB = 11:50 UTC, masih tanggal 16 di Jakarta.
const SEKARANG = new Date("2026-12-16T11:50:00Z");

describe("hitungSisaHariSampaiPemasukan", () => {
  it("tanggal terisi: sisa hari kalender Asia/Jakarta", () => {
    expect(hitungSisaHariSampaiPemasukan("2026-12-30", SEKARANG)).toBe(14);
    // 17:30 UTC = 00:30 WIB keesokan hari; batas hari ikut Jakarta.
    expect(
      hitungSisaHariSampaiPemasukan(
        "2026-12-30",
        new Date("2026-12-16T17:30:00Z"),
      ),
    ).toBe(13);
  });

  it("tanggal hari ini berarti sisa 1 hari", () => {
    expect(hitungSisaHariSampaiPemasukan("2026-12-16", SEKARANG)).toBe(1);
  });

  it("kosong, lewat, atau tidak valid berarti null (fallback)", () => {
    expect(hitungSisaHariSampaiPemasukan(null, SEKARANG)).toBeNull();
    expect(hitungSisaHariSampaiPemasukan("2026-12-15", SEKARANG)).toBeNull();
    expect(hitungSisaHariSampaiPemasukan("besok", SEKARANG)).toBeNull();
    expect(hitungSisaHariSampaiPemasukan("2026-02-31", SEKARANG)).toBeNull();
  });
});

describe("hitungBatasJajan", () => {
  it("otomatis dari tanggal: uang bebas dibagi sisa hari, ke bawah", () => {
    expect(
      hitungBatasJajan({
        uangBebas: 700_000,
        tanggalPemasukanBerikutnya: "2026-12-30",
        overrideManual: null,
        sekarang: SEKARANG,
      }),
    ).toEqual({
      nominal: 50_000,
      sumber: "otomatis-tanggal-pemasukan",
      sisaHari: 14,
    });
    expect(
      hitungBatasJajan({
        uangBebas: 100_000,
        tanggalPemasukanBerikutnya: "2026-12-19",
        overrideManual: null,
        sekarang: SEKARANG,
      }).nominal,
    ).toBe(33_333);
  });

  it("tanggal kosong memakai fallback 30 hari dan mengakuinya", () => {
    const batas = hitungBatasJajan({
      uangBebas: 700_000,
      tanggalPemasukanBerikutnya: null,
      overrideManual: null,
      sekarang: SEKARANG,
    });
    expect(batas).toEqual({
      nominal: 23_333,
      sumber: "otomatis-fallback-30-hari",
      sisaHari: 30,
    });
    expect(labelSumberBatasJajan(batas)).toContain("memakai 30 hari");
  });

  it("tanggal lewat juga fallback 30 hari, bukan sisa negatif", () => {
    expect(
      hitungBatasJajan({
        uangBebas: 700_000,
        tanggalPemasukanBerikutnya: "2026-12-01",
        overrideManual: null,
        sekarang: SEKARANG,
      }).sumber,
    ).toBe("otomatis-fallback-30-hari");
  });

  it("tanggal hari ini: seluruh uang bebas untuk hari ini", () => {
    expect(
      hitungBatasJajan({
        uangBebas: 70_000,
        tanggalPemasukanBerikutnya: "2026-12-16",
        overrideManual: null,
        sekarang: SEKARANG,
      }),
    ).toEqual({
      nominal: 70_000,
      sumber: "otomatis-tanggal-pemasukan",
      sisaHari: 1,
    });
  });

  it("override manual menang atas tanggal maupun fallback", () => {
    expect(
      hitungBatasJajan({
        uangBebas: 700_000,
        tanggalPemasukanBerikutnya: "2026-12-30",
        overrideManual: 20_000,
        sekarang: SEKARANG,
      }),
    ).toEqual({ nominal: 20_000, sumber: "manual", sisaHari: null });
    expect(
      hitungBatasJajan({
        uangBebas: 700_000,
        tanggalPemasukanBerikutnya: null,
        overrideManual: 0,
        sekarang: SEKARANG,
      }).nominal,
    ).toBe(0);
  });

  it("uang bebas habis tidak menghasilkan batas negatif", () => {
    expect(
      hitungBatasJajan({
        uangBebas: 0,
        tanggalPemasukanBerikutnya: "2026-12-23",
        overrideManual: null,
        sekarang: SEKARANG,
      }).nominal,
    ).toBe(0);
  });
});
