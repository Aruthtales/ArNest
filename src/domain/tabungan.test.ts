import { describe, expect, it } from "vitest";
import { validasiAlokasiTabungan } from "./tabungan";

describe("validasiAlokasiTabungan", () => {
  it("setor dalam batas saldo bebas boleh", () => {
    expect(
      validasiAlokasiTabungan({
        arah: "setor",
        nominal: 100_000,
        saldoDompet: 1_700_000,
        terkunciDompet: 1_000_000,
      }),
    ).toBeNull();
  });

  it("setor melebihi saldo bebas ditolak", () => {
    expect(
      validasiAlokasiTabungan({
        arah: "setor",
        nominal: 800_000,
        saldoDompet: 1_700_000,
        terkunciDompet: 1_000_000,
      }),
    ).toMatch(/melebihi saldo bebas/);
  });

  it("setor dari dompet belum diisi ditolak", () => {
    expect(
      validasiAlokasiTabungan({
        arah: "setor",
        nominal: 10_000,
        saldoDompet: null,
        terkunciDompet: 0,
      }),
    ).toMatch(/belum diisi/);
  });

  it("tarik melebihi terkunci ditolak, tarik pas boleh", () => {
    expect(
      validasiAlokasiTabungan({
        arah: "tarik",
        nominal: 1_000_001,
        saldoDompet: 1_700_000,
        terkunciDompet: 1_000_000,
      }),
    ).toMatch(/melebihi tabungan terkunci/);
    expect(
      validasiAlokasiTabungan({
        arah: "tarik",
        nominal: 1_000_000,
        saldoDompet: 1_700_000,
        terkunciDompet: 1_000_000,
      }),
    ).toBeNull();
  });

  it("nominal tidak valid ditolak", () => {
    expect(
      validasiAlokasiTabungan({
        arah: "setor",
        nominal: 0,
        saldoDompet: 100_000,
        terkunciDompet: 0,
      }),
    ).toMatch(/lebih dari 0/);
  });
});
