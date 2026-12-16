import { describe, expect, it } from "vitest";
import { hitungBatasJajan } from "./batas-jajan";

describe("hitungBatasJajan", () => {
  it("otomatis: uang bebas dibagi sisa hari, dibulatkan ke bawah", () => {
    expect(
      hitungBatasJajan({ uangBebas: 700_000, sisaHari: 14, overrideManual: null }),
    ).toEqual({ nominal: 50_000, sumber: "otomatis" });
    expect(
      hitungBatasJajan({ uangBebas: 100_000, sisaHari: 3, overrideManual: null })
        .nominal,
    ).toBe(33_333);
  });

  it("override manual menang atas hitungan otomatis", () => {
    expect(
      hitungBatasJajan({ uangBebas: 700_000, sisaHari: 14, overrideManual: 20_000 }),
    ).toEqual({ nominal: 20_000, sumber: "manual" });
  });

  it("uang bebas habis atau sisa hari nol tidak menghasilkan batas negatif", () => {
    expect(
      hitungBatasJajan({ uangBebas: 0, sisaHari: 7, overrideManual: null }).nominal,
    ).toBe(0);
    expect(
      hitungBatasJajan({ uangBebas: 70_000, sisaHari: 0, overrideManual: null })
        .nominal,
    ).toBe(70_000);
  });
});
