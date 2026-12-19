import { describe, expect, it } from "vitest";
import { nilaiStatusPembaruan, parseManifestPembaruan } from "./manifest";

const SHA = "a".repeat(64);
const dasar = {
  versionCode: 3,
  versionName: "1.0-uji3",
  urlApk: "https://arnest.aruthtales.my.id/unduh/ArNest.apk",
  sha256: SHA,
  catatan: "Perbaikan scroll form",
};

describe("parseManifestPembaruan", () => {
  it("manifest lengkap terbaca", () => {
    expect(parseManifestPembaruan(dasar)).toEqual(dasar);
  });

  it("URL bukan https ditolak", () => {
    expect(() =>
      parseManifestPembaruan({ ...dasar, urlApk: "http://contoh.id/a.apk" }),
    ).toThrow("tidak lengkap");
  });

  it("sha256 cacat ditolak, kosong diterima sebagai belum siap", () => {
    expect(() => parseManifestPembaruan({ ...dasar, sha256: "xyz" })).toThrow(
      "tidak valid",
    );
    expect(parseManifestPembaruan({ ...dasar, sha256: "" }).sha256).toBe("");
  });
});

describe("nilaiStatusPembaruan", () => {
  const manifest = parseManifestPembaruan(dasar);

  it("versi sama atau lebih baru di perangkat = sudah terbaru", () => {
    expect(nilaiStatusPembaruan(3, manifest).keadaan).toBe("terbaru");
    expect(nilaiStatusPembaruan(4, manifest).keadaan).toBe("terbaru");
  });

  it("versi manifest lebih baru + sha ada = tersedia", () => {
    expect(nilaiStatusPembaruan(2, manifest).keadaan).toBe("tersedia");
  });

  it("versi lebih baru tanpa sha = belum siap diunduh", () => {
    const tanpaSha = parseManifestPembaruan({ ...dasar, sha256: "" });
    expect(nilaiStatusPembaruan(2, tanpaSha).keadaan).toBe("belum-siap");
  });
});
