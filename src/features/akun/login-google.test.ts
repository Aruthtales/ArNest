import { describe, expect, it } from "vitest";
import {
  buatNonce,
  hashNonce,
  tentukanKeadaanTombolLogin,
} from "./login-google";

const CLIENT_ID = "123.apps.googleusercontent.com";

describe("tentukanKeadaanTombolLogin", () => {
  it("client ID ada dan GIS siap -> GIS langsung dari domain sendiri", () => {
    expect(tentukanKeadaanTombolLogin(CLIENT_ID, "siap")).toBe("gis");
  });

  it("GIS masih disiapkan -> klik ditahan, bukan fallback redirect", () => {
    // Regresi bug klik tepi/cepat: selama GIS dimuat, tombol tidak
    // boleh membuka layar redirect supabase.co.
    expect(tentukanKeadaanTombolLogin(CLIENT_ID, "menyiapkan")).toBe(
      "menyiapkan-gis",
    );
  });

  it("client ID kosong -> fallback redirect Supabase", () => {
    expect(tentukanKeadaanTombolLogin(undefined, "siap")).toBe("redirect");
    expect(tentukanKeadaanTombolLogin("", "menyiapkan")).toBe("redirect");
  });

  it("GIS gagal/timeout -> fallback redirect Supabase", () => {
    expect(tentukanKeadaanTombolLogin(CLIENT_ID, "gagal")).toBe("redirect");
  });
});

describe("nonce GIS", () => {
  it("nonce acak 64 hex dan tidak berulang", () => {
    const a = buatNonce();
    const b = buatNonce();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(b);
  });

  it("hashNonce adalah SHA-256 hex dari nonce mentah", async () => {
    // Vektor uji SHA-256("abc") yang dikenal publik.
    expect(await hashNonce("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});
