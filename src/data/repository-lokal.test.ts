import { describe, expect, it } from "vitest";
import { hitungRekapHarian } from "@/domain/rekap";
import { hitungRingkasanKeuangan, hitungSaldoDompet } from "@/domain/uang";
import { buatKeadaanAwal } from "./keadaan-awal";
import {
  hapusDompet,
  hapusKategori,
  hapusTransaksi,
  selesaikanOnboarding,
  tambahAlokasiTabungan,
  tambahDompet,
  tambahKategori,
  tambahTransaksi,
  tambahTransfer,
  ubahTransfer,
  ubahPengaturan,
  ubahTransaksi,
} from "./repository-lokal";
import {
  deserialisasiKeadaan,
  serialisasiKeadaan,
} from "./penyimpanan-lokal";
import { eksporTransaksiCsv, imporTransaksiCsv } from "./csv";

function keadaanOnboarding() {
  return selesaikanOnboarding(buatKeadaanAwal(), {
    saldoTunai: 1_700_000,
    tabunganTerkunci: 1_000_000,
  });
}

describe("onboarding eksplisit", () => {
  it("angka Zennn masuk hanya lewat onboarding; DANA/OVO belum diisi", () => {
    const keadaan = keadaanOnboarding();
    const ringkasan = hitungRingkasanKeuangan(
      keadaan.dompet,
      keadaan.transaksi,
      keadaan.transfer,
      keadaan.alokasiTabungan,
    );
    expect(ringkasan.totalUang).toBe(1_700_000);
    expect(ringkasan.tabungan).toBe(1_000_000);
    expect(ringkasan.uangBebas).toBe(700_000);
    expect(ringkasan.dompetBelumDiisi).toEqual(["DANA", "OVO"]);
  });
});

describe("CRUD transaksi dan transfer", () => {
  it("tambah, ubah, hapus transaksi; transfer bukan pemasukan/pengeluaran", () => {
    let keadaan = keadaanOnboarding();
    keadaan = tambahTransaksi(keadaan, {
      jenis: "jajan",
      nominal: 15_000,
      dompetId: "dompet-tunai",
      kategoriId: null,
      keterangan: "kopi",
      terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
    });
    const id = keadaan.transaksi[0].id;
    keadaan = ubahTransaksi(keadaan, id, {
      jenis: "jajan",
      nominal: 20_000,
      dompetId: "dompet-tunai",
      kategoriId: null,
      keterangan: "kopi susu",
      terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
    });
    expect(keadaan.transaksi[0].nominal).toBe(20_000);

    keadaan = tambahTransfer(keadaan, {
      dompetAsalId: "dompet-tunai",
      dompetTujuanId: "dompet-dana",
      nominal: 50_000,
      keterangan: "Isi DANA",
      terjadiPada: new Date("2026-12-16T11:00:00+07:00"),
    });
    const rekap = hitungRekapHarian(keadaan.transaksi, "2026-12-16");
    expect(rekap.totalJajan).toBe(20_000);
    expect(rekap.totalKeluar).toBe(0);
    expect(rekap.totalMasuk).toBe(0);

    keadaan = hapusTransaksi(keadaan, id);
    expect(keadaan.transaksi).toHaveLength(0);
  });

  it("ubah transfer mempertahankan id dan menyesuaikan saldo dompet", () => {
    let keadaan = keadaanOnboarding();
    keadaan = tambahTransfer(keadaan, {
      dompetAsalId: "dompet-tunai",
      dompetTujuanId: "dompet-dana",
      nominal: 200_000,
      keterangan: "",
      terjadiPada: new Date("2026-12-16T11:00:00+07:00"),
    });
    const id = keadaan.transfer[0].id;
    keadaan = ubahTransfer(keadaan, id, {
      dompetAsalId: "dompet-tunai",
      dompetTujuanId: "dompet-dana",
      nominal: 150_000,
      keterangan: "Isi DANA",
      terjadiPada: new Date("2026-12-16T11:00:00+07:00"),
    });
    expect(keadaan.transfer).toHaveLength(1);
    expect(keadaan.transfer[0].id).toBe(id);
    expect(keadaan.transfer[0].keterangan).toBe("Isi DANA");
    const tunai = keadaan.dompet.find((item) => item.id === "dompet-tunai")!;
    expect(
      hitungSaldoDompet(tunai, keadaan.transaksi, keadaan.transfer),
    ).toBe(1_700_000 - 150_000);
    expect(() =>
      ubahTransfer(keadaan, id, {
        dompetAsalId: "dompet-dana",
        dompetTujuanId: "dompet-dana",
        nominal: 150_000,
        keterangan: "Isi DANA",
        terjadiPada: new Date("2026-12-16T11:00:00+07:00"),
      }),
    ).toThrow(/harus berbeda/);
    expect(() =>
      ubahTransfer(keadaan, id, {
        dompetAsalId: "dompet-tunai",
        dompetTujuanId: "dompet-dana",
        nominal: 0,
        keterangan: "Isi DANA",
        terjadiPada: new Date("2026-12-16T11:00:00+07:00"),
      }),
    ).toThrow(/lebih dari 0/);
  });

  it("transfer ke dompet yang sama dan nominal tidak valid ditolak", () => {
    const keadaan = keadaanOnboarding();
    expect(() =>
      tambahTransfer(keadaan, {
        dompetAsalId: "dompet-tunai",
        dompetTujuanId: "dompet-tunai",
        nominal: 10_000,
        keterangan: "",
        terjadiPada: new Date(),
      }),
    ).toThrow(/harus berbeda/);
    expect(() =>
      tambahTransaksi(keadaan, {
        jenis: "jajan",
        nominal: 0,
        dompetId: "dompet-tunai",
        kategoriId: null,
        keterangan: "",
        terjadiPada: new Date(),
      }),
    ).toThrow(/lebih dari 0/);
  });
});

describe("CRUD dompet, kategori, tabungan, pengaturan", () => {
  it("dompet terpakai tidak bisa dihapus; kategori terhapus menullkan transaksi", () => {
    let keadaan = keadaanOnboarding();
    keadaan = tambahKategori(keadaan, {
      nama: "Bensin",
      jenis: "keluar",
      warna: "#7d97bd",
    });
    const kategori = keadaan.kategori[keadaan.kategori.length - 1];
    keadaan = tambahTransaksi(keadaan, {
      jenis: "keluar",
      nominal: 30_000,
      dompetId: "dompet-tunai",
      kategoriId: kategori.id,
      keterangan: "bensin",
      terjadiPada: new Date("2026-12-16T08:00:00+07:00"),
    });
    expect(() => hapusDompet(keadaan, "dompet-tunai")).toThrow(
      /tidak bisa dihapus/,
    );
    keadaan = hapusKategori(keadaan, kategori.id);
    expect(keadaan.transaksi[0].kategoriId).toBeNull();

    keadaan = tambahDompet(keadaan, { nama: "Saku", saldoAwal: null });
    const saku = keadaan.dompet[keadaan.dompet.length - 1];
    keadaan = hapusDompet(keadaan, saku.id);
    expect(keadaan.dompet.some((item) => item.id === saku.id)).toBe(false);
  });

  it("setor/tarik tabungan divalidasi terhadap saldo dan terkunci", () => {
    const keadaan = keadaanOnboarding();
    expect(() =>
      tambahAlokasiTabungan(keadaan, {
        dompetId: "dompet-tunai",
        arah: "setor",
        nominal: 800_000,
        terjadiPada: new Date(),
      }),
    ).toThrow(/melebihi saldo bebas/);
    expect(() =>
      tambahAlokasiTabungan(keadaan, {
        dompetId: "dompet-tunai",
        arah: "tarik",
        nominal: 1_100_000,
        terjadiPada: new Date(),
      }),
    ).toThrow(/melebihi tabungan terkunci/);
    const sesudah = tambahAlokasiTabungan(keadaan, {
      dompetId: "dompet-tunai",
      arah: "tarik",
      nominal: 100_000,
      terjadiPada: new Date(),
    });
    const ringkasan = hitungRingkasanKeuangan(
      sesudah.dompet,
      sesudah.transaksi,
      sesudah.transfer,
      sesudah.alokasiTabungan,
    );
    expect(ringkasan.uangBebas).toBe(800_000);
  });

  it("pengaturan tanggal pemasukan dan override tersimpan", () => {
    const keadaan = ubahPengaturan(keadaanOnboarding(), {
      jamNotifikasiRekap: "06:00",
      tanggalPemasukanBerikutnya: "2027-01-05",
      batasJajanOverride: null,
    });
    expect(keadaan.pengaturan.tanggalPemasukanBerikutnya).toBe("2027-01-05");
  });
});

describe("penyimpanan lokal dan CSV", () => {
  it("serialisasi bolak-balik menghidupkan tanggal", () => {
    let keadaan = keadaanOnboarding();
    keadaan = tambahTransaksi(keadaan, {
      jenis: "jajan",
      nominal: 12_000,
      dompetId: "dompet-tunai",
      kategoriId: null,
      keterangan: "es teh",
      terjadiPada: new Date("2026-12-16T13:00:00+07:00"),
    });
    const pulih = deserialisasiKeadaan(serialisasiKeadaan(keadaan));
    expect(pulih?.transaksi[0].terjadiPada).toBeInstanceOf(Date);
    expect(pulih?.transaksi[0].nominal).toBe(12_000);
    expect(deserialisasiKeadaan("bukan json")).toBeNull();
  });

  it("ekspor lalu impor CSV mengembalikan transaksi", () => {
    let keadaan = keadaanOnboarding();
    keadaan = tambahTransaksi(keadaan, {
      jenis: "jajan",
      nominal: 15_000,
      dompetId: "dompet-tunai",
      kategoriId: null,
      keterangan: "kopi; susu",
      terjadiPada: new Date("2026-12-16T10:00:00+07:00"),
    });
    const csv = eksporTransaksiCsv(keadaan);
    expect(csv).toContain("2026-12-16;jajan;15000;Tunai;");
    const hasil = imporTransaksiCsv(buatKeadaanAwal(), csv);
    expect(hasil.terimpor).toBe(1);
    expect(hasil.dilewati).toBe(0);
    expect(hasil.keadaan.transaksi[0].keterangan).toBe("kopi; susu");
  });

  it("impor melewati baris rusak dan membuat dompet/kategori baru", () => {
    const csv = [
      "tanggal;jenis;nominal;dompet;kategori;keterangan",
      "2026-12-16;keluar;30000;Dompet Baru;Bensin;bensin",
      "baris rusak",
      "2026-12-16;jajan;0;Tunai;;nol",
    ].join("\n");
    const hasil = imporTransaksiCsv(buatKeadaanAwal(), csv);
    expect(hasil.terimpor).toBe(1);
    expect(hasil.dilewati).toBe(2);
    const dompetBaru = hasil.keadaan.dompet.find(
      (item) => item.nama === "Dompet Baru",
    );
    expect(dompetBaru?.saldoAwal).toBeNull();
  });
});
