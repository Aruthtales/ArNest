import { describe, expect, it } from "vitest";
import { buatNonce, hashNonce, pilihJalurLogin } from "./login-google";

describe("pilihJalurLogin", () => {
  it("client ID ada dan GIS siap -> GIS langsung dari domain sendiri", () => {
    expect(pilihJalurLogin("123.apps.googleusercontent.com", true)).toBe(
      "gis",
    );
  });

  it("client ID kosong -> fallback redirect Supabase", () => {
    expect(pilihJalurLogin(undefined, true)).toBe("redirect");
    expect(pilihJalurLogin("", true)).toBe("redirect");
  });

  it("GIS gagal dimuat -> fallback redirect Supabase", () => {
    expect(pilihJalurLogin("123.apps.googleusercontent.com", false)).toBe(
      "redirect",
    );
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
