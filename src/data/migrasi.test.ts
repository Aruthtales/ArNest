import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Test guard migrasi (docs/SECURITY.md): setiap migrasi wajib punya
// penanda baseline, dan setiap tabel baru wajib RLS aktif di migrasi
// yang sama. Test ini tidak boleh dilonggarkan, diskip, atau
// dihapus untuk menghijaukan CI — perbaiki migrasinya.

const folderMigrasi = join(process.cwd(), "supabase", "migrations");

function daftarMigrasi(): { versi: number; nama: string; isi: string }[] {
  return readdirSync(folderMigrasi)
    .filter((nama) => /^\d{6}_.+\.sql$/.test(nama))
    .sort()
    .map((nama) => ({
      versi: Number.parseInt(nama.slice(0, 6), 10),
      nama,
      isi: readFileSync(join(folderMigrasi, nama), "utf8").toLowerCase(),
    }));
}

describe("guard migrasi", () => {
  it("versi migrasi berurutan mulai dari 1 tanpa celah", () => {
    const versi = daftarMigrasi().map((migrasi) => migrasi.versi);
    expect(versi).toEqual(versi.map((_, indeks) => indeks + 1));
  });

  it("setiap migrasi punya penanda baseline", () => {
    const penanda = JSON.parse(
      readFileSync(join(folderMigrasi, "penanda-baseline.json"), "utf8"),
    ) as Record<string, string>;
    for (const migrasi of daftarMigrasi()) {
      expect(
        penanda[String(migrasi.versi)],
        `${migrasi.nama} belum punya penanda baseline`,
      ).toBeTruthy();
    }
  });

  it("setiap tabel baru mengaktifkan RLS di migrasi yang sama", () => {
    for (const migrasi of daftarMigrasi()) {
      const tabelBaru = [...migrasi.isi.matchAll(/create table public\.(\w+)/g)].map(
        (cocok) => cocok[1],
      );
      for (const tabel of tabelBaru) {
        expect(
          migrasi.isi.includes(
            `alter table public.${tabel} enable row level security`,
          ),
          `${migrasi.nama}: tabel ${tabel} belum mengaktifkan RLS`,
        ).toBe(true);
        expect(
          migrasi.isi.includes(`create policy ${tabel}_select_sendiri`),
          `${migrasi.nama}: tabel ${tabel} belum punya policy per pengguna`,
        ).toBe(true);
      }
    }
  });
});
