import { describe, expect, it } from "vitest";
import { hitungSaldoDompet } from "@/domain/uang";
import { eksporTransaksiCsv, imporTransaksiCsv } from "./csv";
import { buatKeadaanAwal } from "./keadaan-awal";
import { barisDariEntitas, entitasDariBaris } from "./pemetaan-sinkron";
import {
  catatDariTemplate,
  hapusKategori,
  hapusTransaksi,
  hapusTransfer,
  pilihanTerakhir,
  pulihkanKategori,
  pulihkanTransaksi,
  pulihkanTransfer,
  tambahKategori,
  tambahTemplate,
  tambahTransaksi,
  tambahTransfer,
} from "./repository-lokal";
import { capPerubahan, gabungAntrean, siapkanIdUuid } from "./sinkronisasi";
import { jalankanSinkron, type KlienSinkron } from "./sinkron-supabase";

// Test paket harian 17-12-2026: keterangan transfer, urungkan
// hapus, template catat kilat + ingatan terakhir, dan sinkronisasi
// yang tetap aman sebelum migrasi 000004 dijalankan di server.

const T1 = "2026-12-17T01:00:00.000Z";
const T2 = "2026-12-17T02:00:00.000Z";
const T3 = "2026-12-17T03:00:00.000Z";

function keadaanDasar() {
  const awal = siapkanIdUuid(buatKeadaanAwal());
  const tunai = awal.dompet.find((d) => d.nama === "Tunai")!;
  const dana = awal.dompet.find((d) => d.nama === "DANA")!;
  return { awal, tunai, dana };
}

describe("keterangan transfer", () => {
  it("tersimpan, terpetakan ke baris Supabase, dan kembali", () => {
    const { awal, tunai, dana } = keadaanDasar();
    const keadaan = tambahTransfer(awal, {
      dompetAsalId: tunai.id,
      dompetTujuanId: dana.id,
      nominal: 200_000,
      keterangan: "Isi DANA",
      terjadiPada: new Date(T1),
    });
    const transfer = keadaan.transfer[0];
    expect(transfer.keterangan).toBe("Isi DANA");
    const baris = barisDariEntitas("transfers", transfer, T2);
    expect(baris.keterangan).toBe("Isi DANA");
    const kembali = entitasDariBaris("transfers", {
      ...baris,
      id: transfer.id,
    });
    expect(kembali).toMatchObject({ keterangan: "Isi DANA" });
    // Baris server lama tanpa kolom keterangan terbaca kosong.
    const lama = entitasDariBaris("transfers", {
      id: transfer.id,
      wallet_asal_id: tunai.id,
      wallet_tujuan_id: dana.id,
      nominal: 200_000,
      terjadi_pada: T1,
    });
    expect(lama).toMatchObject({ keterangan: "" });
  });

  it("ikut CSV ekspor dan impor kembali tanpa dobel jenis", () => {
    const { awal, tunai, dana } = keadaanDasar();
    let keadaan = tambahTransfer(awal, {
      dompetAsalId: tunai.id,
      dompetTujuanId: dana.id,
      nominal: 200_000,
      keterangan: "Isi DANA",
      terjadiPada: new Date("2026-12-16T12:00:00+07:00"),
    });
    keadaan = tambahTransaksi(keadaan, {
      jenis: "jajan",
      nominal: 25_000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "jajan",
      terjadiPada: new Date("2026-12-17T12:00:00+07:00"),
    });
    const csv = eksporTransaksiCsv(keadaan);
    expect(csv).toContain("2026-12-16;transfer;200000;Tunai;DANA;Isi DANA");
    const hasil = imporTransaksiCsv(buatKeadaanAwal(), csv);
    expect(hasil.terimpor).toBe(2);
    expect(hasil.keadaan.transfer).toHaveLength(1);
    expect(hasil.keadaan.transfer[0].keterangan).toBe("Isi DANA");
    expect(hasil.keadaan.transaksi).toHaveLength(1);
  });
});

describe("urungkan hapus", () => {
  it("transaksi kembali persis dan saldo pulih; tombstone dibatalkan", () => {
    const { awal, tunai } = keadaanDasar();
    const denganTransaksi = tambahTransaksi(
      {
        ...awal,
        dompet: awal.dompet.map((d) =>
          d.id === tunai.id ? { ...d, saldoAwal: 1_700_000 } : d,
        ),
      },
      {
        jenis: "jajan",
        nominal: 25_000,
        dompetId: tunai.id,
        kategoriId: null,
        keterangan: "jajan",
        terjadiPada: new Date(T1),
      },
    );
    const transaksi = denganTransaksi.transaksi[0];
    const saldoSebelum = hitungSaldoDompet(
      denganTransaksi.dompet[0],
      denganTransaksi.transaksi,
      denganTransaksi.transfer,
    );

    const hapus = capPerubahan(
      denganTransaksi,
      hapusTransaksi(denganTransaksi, transaksi.id),
      "gelap",
      T2,
    );
    expect(hapus.keadaan.penghapusan).toHaveLength(1);
    expect(hapus.entri[0].aksi).toBe("hapus");

    const urung = capPerubahan(
      hapus.keadaan,
      pulihkanTransaksi(hapus.keadaan, transaksi),
      "gelap",
      T3,
    );
    expect(urung.keadaan.transaksi).toHaveLength(1);
    expect(urung.keadaan.transaksi[0].id).toBe(transaksi.id);
    expect(urung.keadaan.penghapusan).toHaveLength(0);
    expect(urung.entri).toHaveLength(1);
    expect(urung.entri[0].aksi).toBe("upsert");
    expect(urung.entri[0].muatan.deleted_at).toBeNull();
    // Antrean gabungan: upsert urungkan menang atas hapus, tidak dobel.
    const antrean = gabungAntrean(hapus.entri, urung.entri);
    expect(antrean).toHaveLength(1);
    expect(antrean[0].aksi).toBe("upsert");
    expect(
      hitungSaldoDompet(
        urung.keadaan.dompet[0],
        urung.keadaan.transaksi,
        urung.keadaan.transfer,
      ),
    ).toBe(saldoSebelum);
    // Urungkan dua kali tidak menduplikasi.
    expect(
      pulihkanTransaksi(urung.keadaan, transaksi).transaksi,
    ).toHaveLength(1);
  });

  it("transfer dan kategori kembali beserta tautannya", () => {
    const { awal, tunai, dana } = keadaanDasar();
    let keadaan = tambahKategori(awal, {
      nama: "Kopi",
      jenis: "jajan",
      warna: "#b89b5e",
    });
    const kategori = keadaan.kategori[keadaan.kategori.length - 1];
    keadaan = tambahTransaksi(keadaan, {
      jenis: "jajan",
      nominal: 15_000,
      dompetId: tunai.id,
      kategoriId: kategori.id,
      keterangan: "kopi",
      terjadiPada: new Date(T1),
    });
    keadaan = tambahTransfer(keadaan, {
      dompetAsalId: tunai.id,
      dompetTujuanId: dana.id,
      nominal: 50_000,
      keterangan: "Isi DANA",
      terjadiPada: new Date(T1),
    });
    const transfer = keadaan.transfer[0];
    const tanpaTransfer = pulihkanTransfer(
      hapusTransfer(keadaan, transfer.id),
      transfer,
    );
    expect(tanpaTransfer.transfer[0].keterangan).toBe("Isi DANA");

    const idTerdampak = keadaan.transaksi
      .filter((t) => t.kategoriId === kategori.id)
      .map((t) => t.id);
    const tanpaKategori = hapusKategori(keadaan, kategori.id);
    expect(tanpaKategori.transaksi[0].kategoriId).toBeNull();
    const pulih = pulihkanKategori(tanpaKategori, kategori, idTerdampak);
    expect(pulih.kategori.some((k) => k.id === kategori.id)).toBe(true);
    expect(pulih.transaksi[0].kategoriId).toBe(kategori.id);
  });
});

describe("template catat kilat + ingatan terakhir", () => {
  it("sekali ketuk tercatat hari ini dan bisa diurungkan", () => {
    const { awal, tunai } = keadaanDasar();
    const keadaan = tambahTemplate(awal, {
      jenis: "jajan",
      nominal: 10_000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "Jajan harian",
    });
    const template = keadaan.template[0];
    const tercatat = catatDariTemplate(
      keadaan,
      template.id,
      new Date(T2),
      "transaksi-kilat-1",
    );
    expect(tercatat.transaksi).toHaveLength(1);
    expect(tercatat.transaksi[0]).toMatchObject({
      id: "transaksi-kilat-1",
      jenis: "jajan",
      nominal: 10_000,
      keterangan: "Jajan harian",
    });
    expect(tercatat.transaksi[0].terjadiPada.toISOString()).toBe(T2);
    const urung = hapusTransaksi(tercatat, "transaksi-kilat-1");
    expect(urung.transaksi).toHaveLength(0);
    expect(() =>
      tambahTemplate(awal, {
        jenis: "jajan",
        nominal: 0,
        dompetId: tunai.id,
        kategoriId: null,
        keterangan: "",
      }),
    ).toThrow(/Nominal/);
  });

  it("pilihan terakhir per jenis dari transaksi paling baru", () => {
    const { awal, tunai, dana } = keadaanDasar();
    expect(pilihanTerakhir(awal, "jajan")).toBeNull();
    let keadaan = tambahTransaksi(awal, {
      jenis: "jajan",
      nominal: 10_000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "lama",
      terjadiPada: new Date(T1),
    });
    keadaan = tambahTransaksi(keadaan, {
      jenis: "jajan",
      nominal: 20_000,
      dompetId: dana.id,
      kategoriId: null,
      keterangan: "baru",
      terjadiPada: new Date(T2),
    });
    keadaan = tambahTransaksi(keadaan, {
      jenis: "keluar",
      nominal: 20_000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "minecraft",
      terjadiPada: new Date(T3),
    });
    expect(pilihanTerakhir(keadaan, "jajan")?.dompetId).toBe(dana.id);
    expect(pilihanTerakhir(keadaan, "keluar")?.dompetId).toBe(tunai.id);
    expect(pilihanTerakhir(keadaan, "masuk")).toBeNull();
  });
});

describe("sinkron sebelum migrasi 000004", () => {
  it("keterangan/template tertunda di antrean, data utama tetap terkirim", async () => {
    const { awal, tunai, dana } = keadaanDasar();
    let keadaan = tambahTransfer(awal, {
      dompetAsalId: tunai.id,
      dompetTujuanId: dana.id,
      nominal: 200_000,
      keterangan: "Isi DANA",
      terjadiPada: new Date(T1),
    });
    keadaan = tambahTemplate(keadaan, {
      jenis: "jajan",
      nominal: 10_000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "Jajan harian",
    });
    const { keadaan: tercap, entri } = capPerubahan(
      awal,
      keadaan,
      "gelap",
      T2,
    );

    const upsertDiterima: { tabel: string; baris: Record<string, unknown>[] }[] =
      [];
    const klien: KlienSinkron = {
      from(tabel) {
        return {
          upsert(baris) {
            if (tabel === "templates") {
              return Promise.resolve({
                error: {
                  message:
                    "PGRST205 Could not find the table 'public.templates' in the schema cache",
                },
              });
            }
            if (
              tabel === "transfers" &&
              baris.some((b) => "keterangan" in b)
            ) {
              return Promise.resolve({
                error: {
                  message:
                    "PGRST204 Could not find the 'keterangan' column of 'transfers' in the schema cache",
                },
              });
            }
            upsertDiterima.push({ tabel, baris });
            return Promise.resolve({ error: null });
          },
          update() {
            return { eq: () => Promise.resolve({ error: null }) };
          },
          select() {
            if (tabel === "templates") {
              return {
                eq: () =>
                  Promise.resolve({
                    data: null,
                    error: {
                      message:
                        "PGRST205 Could not find the table 'public.templates' in the schema cache",
                    },
                  }),
              };
            }
            return {
              eq: () => Promise.resolve({ data: [], error: null }),
            };
          },
        };
      },
    };

    const hasil = await jalankanSinkron(
      klien,
      "pengguna-1",
      tercap,
      entri,
      "gelap",
      null,
    );
    // Transfer terkirim tanpa keterangan; kedua entri penuh tertunda.
    const transferTerkirim = upsertDiterima.find(
      (u) => u.tabel === "transfers",
    );
    expect(transferTerkirim?.baris[0].nominal).toBe(200_000);
    expect(transferTerkirim?.baris[0]).not.toHaveProperty("keterangan");
    expect(hasil.tertunda.map((e) => e.tabel).sort()).toEqual([
      "templates",
      "transfers",
    ]);
    expect(hasil.terkirim).toHaveLength(0);
    // Data lokal utuh: keterangan + template tidak hilang.
    expect(hasil.keadaan.transfer[0].keterangan).toBe("Isi DANA");
    expect(hasil.keadaan.template).toHaveLength(1);
  });
});
