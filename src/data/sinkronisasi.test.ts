import { describe, expect, it } from "vitest";
import { buatKeadaanAwal } from "./keadaan-awal";
import {
  gabungkanBarisJarakJauh,
  type BarisJarakJauh,
} from "./pemetaan-sinkron";
import {
  capPerubahan,
  entriKlaim,
  gabungAntrean,
  isUuid,
  siapkanIdUuid,
  uuidDeterministik,
} from "./sinkronisasi";
import { jalankanSinkron, type KlienSinkron } from "./sinkron-supabase";
import {
  hapusTransaksi,
  tambahTransaksi,
  ubahPengaturan,
} from "./repository-lokal";

// Test mesin sinkronisasi offline-first: cap perubahan + antrean,
// tombstone, klaim data lokal, konflik last-write-wins, dan satu
// putaran push/pull dengan klien Supabase mock.

const T1 = "2026-12-16T10:00:00.000Z";
const T2 = "2026-12-16T11:00:00.000Z";
const T3 = "2026-12-16T12:00:00.000Z";

function keadaanDenganTransaksi() {
  const awal = siapkanIdUuid(buatKeadaanAwal());
  const tunai = awal.dompet.find((d) => d.nama === "Tunai")!;
  return tambahTransaksi(awal, {
    jenis: "jajan",
    nominal: 15000,
    dompetId: tunai.id,
    kategoriId: null,
    keterangan: "kopi",
    terjadiPada: new Date(T1),
  });
}

describe("uuid deterministik + klaim id", () => {
  it("id bawaan selalu menjadi UUID yang sama", () => {
    expect(uuidDeterministik("arnest:dompet-tunai")).toBe(
      uuidDeterministik("arnest:dompet-tunai"),
    );
    expect(isUuid(uuidDeterministik("arnest:dompet-tunai"))).toBe(true);
  });

  it("siapkanIdUuid menulis ulang id + referensi, id UUID tetap", () => {
    const keadaan = keadaanDenganTransaksi();
    for (const dompet of keadaan.dompet) expect(isUuid(dompet.id)).toBe(true);
    const transaksi = keadaan.transaksi[0];
    expect(isUuid(transaksi.id)).toBe(true);
    expect(
      keadaan.dompet.some((d) => d.id === transaksi.dompetId),
    ).toBe(true);
    const sekaliLagi = siapkanIdUuid(keadaan);
    expect(sekaliLagi.dompet.map((d) => d.id)).toEqual(
      keadaan.dompet.map((d) => d.id),
    );
  });

  it("klaim hanya mengantrekan data nyata, bukan bawaan kosong", () => {
    const keadaan = keadaanDenganTransaksi();
    const entri = entriKlaim(keadaan, "gelap", T1);
    const kunci = entri.map((e) => `${e.tabel}:${e.id}`);
    expect(new Set(kunci).size).toBe(kunci.length);
    expect(entri.some((e) => e.tabel === "transactions")).toBe(true);
    // Pengaturan bawaan belum diubah: tidak diklaim.
    expect(entri.some((e) => e.tabel === "profiles")).toBe(false);
    // Hanya Tunai (dirujuk transaksi); DANA/OVO bawaan kosong dan
    // kategori bawaan tidak ikut — mengunggahnya menimpa server.
    const dompet = entri.filter((e) => e.tabel === "wallets");
    expect(dompet).toHaveLength(1);
    expect(dompet[0].muatan.nama).toBe("Tunai");
    expect(entri.some((e) => e.tabel === "categories")).toBe(false);
  });
});

describe("cap perubahan + antrean", () => {
  it("entitas baru tercap dan masuk antrean; yang tidak berubah tidak", () => {
    const sebelum = siapkanIdUuid(buatKeadaanAwal());
    const tunai = sebelum.dompet[0];
    const sesudah = tambahTransaksi(sebelum, {
      jenis: "masuk",
      nominal: 100000,
      dompetId: tunai.id,
      kategoriId: null,
      keterangan: "",
      terjadiPada: new Date(T1),
    });
    const { keadaan, entri } = capPerubahan(sebelum, sesudah, "gelap", T2);
    expect(entri).toHaveLength(1);
    expect(entri[0].tabel).toBe("transactions");
    expect(entri[0].muatan.wallet_id).toBe(tunai.id);
    expect(keadaan.transaksi[0].diperbaruiPada).toBe(T2);
    expect(keadaan.dompet[0].diperbaruiPada).toBeUndefined();
  });

  it("penghapusan menjadi tombstone + entri hapus bermuatan lengkap", () => {
    const sebelum = keadaanDenganTransaksi();
    const idTransaksi = sebelum.transaksi[0].id;
    const sesudah = hapusTransaksi(sebelum, idTransaksi);
    const { keadaan, entri } = capPerubahan(sebelum, sesudah, "gelap", T2);
    expect(keadaan.penghapusan).toContainEqual({
      tabel: "transactions",
      id: idTransaksi,
      dihapusPada: T2,
    });
    const entriHapus = entri.find((e) => e.aksi === "hapus")!;
    expect(entriHapus.muatan.deleted_at).toBe(T2);
    expect(entriHapus.muatan.nominal).toBe(15000);
  });

  it("perubahan pengaturan masuk antrean profiles", () => {
    const sebelum = buatKeadaanAwal();
    const sesudah = ubahPengaturan(sebelum, {
      ...sebelum.pengaturan,
      tanggalPemasukanBerikutnya: "2027-01-01",
    });
    const { keadaan, entri } = capPerubahan(sebelum, sesudah, "terang", T2);
    expect(keadaan.pengaturanDiperbaruiPada).toBe(T2);
    expect(entri).toHaveLength(1);
    expect(entri[0].tabel).toBe("profiles");
    expect(entri[0].muatan.mode_tampilan).toBe("terang");
    expect(entri[0].muatan.tanggal_pemasukan_berikutnya).toBe("2027-01-01");
  });

  it("antrean menggabungkan edit beruntun: cap terbaru menang", () => {
    const keadaan = keadaanDenganTransaksi();
    const lama = entriKlaim(keadaan, "gelap", T1);
    const baru = entriKlaim(keadaan, "gelap", T3);
    const gabung = gabungAntrean(lama, baru);
    expect(gabung).toHaveLength(lama.length);
    expect(
      gabung.every((e) => e.diperbaruiPada >= T1),
    ).toBe(true);
    const transaksi = gabung.find((e) => e.tabel === "transactions")!;
    expect(transaksi.diperbaruiPada).toBe(T3);
  });
});

describe("penggabungan jarak jauh (last-write-wins + tombstone)", () => {
  function barisTransaksi(
    id: string,
    nominal: number,
    updatedAt: string,
    deletedAt: string | null = null,
  ): BarisJarakJauh {
    return {
      id,
      wallet_id: "dompet-x",
      category_id: null,
      jenis: "jajan",
      nominal,
      keterangan: "",
      terjadi_pada: T1,
      updated_at: updatedAt,
      deleted_at: deletedAt,
    };
  }

  it("baris server lebih baru menang, lokal lebih baru diantrekan ulang", () => {
    const keadaan = keadaanDenganTransaksi();
    const id = keadaan.transaksi[0].id;
    keadaan.transaksi[0].diperbaruiPada = T2;

    const serverBaru = gabungkanBarisJarakJauh(
      keadaan,
      { transactions: [barisTransaksi(id, 20000, T3)] },
      null,
      "gelap",
      null,
    );
    expect(serverBaru.keadaan.transaksi[0].nominal).toBe(20000);
    expect(serverBaru.entriUlang).toHaveLength(0);

    const lokalBaru = gabungkanBarisJarakJauh(
      keadaan,
      { transactions: [barisTransaksi(id, 20000, T1)] },
      null,
      "gelap",
      null,
    );
    expect(lokalBaru.keadaan.transaksi[0].nominal).toBe(15000);
    expect(lokalBaru.entriUlang).toHaveLength(1);
    expect(lokalBaru.entriUlang[0].aksi).toBe("upsert");
  });

  it("tombstone server menghapus lokal dan tidak hidup lagi", () => {
    const keadaan = keadaanDenganTransaksi();
    const id = keadaan.transaksi[0].id;
    keadaan.transaksi[0].diperbaruiPada = T1;
    const hasil = gabungkanBarisJarakJauh(
      keadaan,
      { transactions: [barisTransaksi(id, 15000, T2, T2)] },
      null,
      "gelap",
      null,
    );
    expect(hasil.keadaan.transaksi).toHaveLength(0);
    expect(hasil.keadaan.penghapusan).toContainEqual({
      tabel: "transactions",
      id,
      dihapusPada: T2,
    });
  });

  it("tombstone lokal lebih baru menahan salinan server yang lama", () => {
    const keadaan = keadaanDenganTransaksi();
    const id = keadaan.transaksi[0].id;
    const tanpaTransaksi = hapusTransaksi(keadaan, id);
    tanpaTransaksi.penghapusan = [
      { tabel: "transactions", id, dihapusPada: T3 },
    ];
    const hasil = gabungkanBarisJarakJauh(
      tanpaTransaksi,
      { transactions: [barisTransaksi(id, 15000, T2)] },
      null,
      "gelap",
      null,
    );
    expect(hasil.keadaan.transaksi).toHaveLength(0);
    expect(hasil.entriUlang).toHaveLength(1);
    expect(hasil.entriUlang[0].aksi).toBe("hapus");
    expect(hasil.entriUlang[0].muatan.deleted_at).toBe(T3);
  });

  it("profil server lebih baru menerapkan pengaturan + mode", () => {
    const keadaan = buatKeadaanAwal();
    keadaan.pengaturanDiperbaruiPada = T1;
    const hasil = gabungkanBarisJarakJauh(
      keadaan,
      {},
      {
        id: "pengguna-1",
        jam_notifikasi_rekap: "05:30:00",
        tanggal_pemasukan_berikutnya: "2027-02-01",
        batas_jajan_override: 25000,
        mode_tampilan: "terang",
        updated_at: T2,
        deleted_at: null,
      },
      "gelap",
      T1,
    );
    expect(hasil.keadaan.pengaturan.jamNotifikasiRekap).toBe("05:30");
    expect(hasil.keadaan.pengaturan.batasJajanOverride).toBe(25000);
    expect(hasil.modeDariServer).toBe("terang");
  });
});

describe("putaran sinkron dengan klien mock", () => {
  it("push antrean dengan user_id lalu pull menggabungkan", async () => {
    const keadaan = keadaanDenganTransaksi();
    keadaan.pengaturanDiperbaruiPada = T1;
    const antrean = entriKlaim(keadaan, "gelap", T1);
    const terkirim: { tabel: string; baris: Record<string, unknown>[] }[] =
      [];
    const klien: KlienSinkron = {
      from(tabel) {
        return {
          upsert(baris) {
            terkirim.push({ tabel, baris });
            return Promise.resolve({ error: null });
          },
          update() {
            return { eq: () => Promise.resolve({ error: null }) };
          },
          select() {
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
      keadaan,
      antrean,
      "gelap",
      null,
    );
    expect(hasil.terkirim).toHaveLength(antrean.length);
    const semuaBaris = terkirim.flatMap((t) => t.baris);
    expect(semuaBaris.every((b) => b.user_id === "pengguna-1")).toBe(true);
    const profil = terkirim.find((t) => t.tabel === "profiles")!;
    expect(profil.baris[0].id).toBe("pengguna-1");
    // Dompet dikirim sebelum transaksi (foreign key).
    const urutan = terkirim.map((t) => t.tabel);
    expect(urutan.indexOf("wallets")).toBeLessThan(
      urutan.indexOf("transactions"),
    );
  });

  it("kegagalan push melempar galat dan antrean tidak dianggap terkirim", async () => {
    const keadaan = keadaanDenganTransaksi();
    const klien: KlienSinkron = {
      from() {
        return {
          upsert: () =>
            Promise.resolve({ error: { message: "jaringan putus" } }),
          update: () => ({ eq: () => Promise.resolve({ error: null }) }),
          select: () => ({
            eq: () => Promise.resolve({ data: [], error: null }),
          }),
        };
      },
    };
    await expect(
      jalankanSinkron(
        klien,
        "pengguna-1",
        keadaan,
        entriKlaim(keadaan, "gelap", T1),
        "gelap",
        null,
      ),
    ).rejects.toThrow("jaringan putus");
  });
});
