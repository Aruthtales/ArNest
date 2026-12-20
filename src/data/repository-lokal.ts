import { validasiAlokasiTabungan } from "@/domain/tabungan";
import type {
  AlokasiTabungan,
  Dompet,
  Kategori,
  KeadaanArNest,
  JenisTransaksi,
  Pengaturan,
  TemplateCatat,
  Transaksi,
  TransferDompet,
} from "@/domain/tipe";
import {
  bersihkanPecahan,
  hitungTotalFisik,
  saldoAwalUntukFisik,
} from "@/domain/hitung-fisik";
import {
  hitungBersihCatatanDompet,
  hitungSaldoDompet,
  hitungTabunganDompet,
  isNominalValid,
} from "@/domain/uang";
import { buatId } from "./keadaan-awal";

// Repository lokal-first: seluruh CRUD ArNest berjalan di atas
// KeadaanArNest di perangkat ini sampai proyek Supabase Zennn
// terhubung. Antarmukanya sengaja sepasang dengan tabel Supabase
// (wallets/categories/transactions/transfers/savings_allocations/
// profiles) supaya repository Supabase nanti menggantikannya tanpa
// membongkar UI/domain. Operasi bersifat murni: keadaan masuk,
// keadaan baru keluar; penyimpanan persisten urusan pemanggil.
// Validasi aturan bisnis hidup di sini + domain, bukan di UI, dan
// kesalahan dilempar sebagai pesan yang bisa ditampilkan apa adanya.

function wajibNama(nama: string, label: string): string {
  const bersih = nama.trim();
  if (!bersih) throw new Error(`${label} tidak boleh kosong.`);
  return bersih;
}

function wajibNominal(nominal: number): void {
  if (!isNominalValid(nominal)) {
    throw new Error("Nominal harus bilangan bulat rupiah lebih dari 0.");
  }
}

function wajibDompetAda(keadaan: KeadaanArNest, dompetId: string): Dompet {
  const dompet = keadaan.dompet.find((item) => item.id === dompetId);
  if (!dompet) throw new Error("Dompet tidak ditemukan.");
  return dompet;
}

// ---- Dompet ----

export function tambahDompet(
  keadaan: KeadaanArNest,
  input: { nama: string; saldoAwal: number | null },
): KeadaanArNest {
  const nama = wajibNama(input.nama, "Nama dompet");
  if (
    input.saldoAwal !== null &&
    (!Number.isInteger(input.saldoAwal) || input.saldoAwal < 0)
  ) {
    throw new Error("Saldo awal harus bilangan bulat rupiah 0 atau lebih.");
  }
  return {
    ...keadaan,
    dompet: [...keadaan.dompet, { id: buatId(), nama, saldoAwal: input.saldoAwal }],
  };
}

export function ubahDompet(
  keadaan: KeadaanArNest,
  dompetId: string,
  input: { nama: string; saldoAwal: number | null },
): KeadaanArNest {
  wajibDompetAda(keadaan, dompetId);
  const nama = wajibNama(input.nama, "Nama dompet");
  if (
    input.saldoAwal !== null &&
    (!Number.isInteger(input.saldoAwal) || input.saldoAwal < 0)
  ) {
    throw new Error("Saldo awal harus bilangan bulat rupiah 0 atau lebih.");
  }
  return {
    ...keadaan,
    dompet: keadaan.dompet.map((item) =>
      item.id === dompetId ? { ...item, nama, saldoAwal: input.saldoAwal } : item,
    ),
  };
}

// Simpan hitungan pecahan uang fisik satu dompet. Bila
// samakanSaldo, saldo awal diatur agar saldo akhir persis total
// fisik (konfirmasi jelas di UI sebelum memanggil ini); tanpa itu
// saldo tidak berubah sama sekali, hanya hitungannya tersimpan.
export function simpanHitunganFisik(
  keadaan: KeadaanArNest,
  dompetId: string,
  input: {
    pecahan: Record<string, number>;
    samakanSaldo: boolean;
    dihitungPada: string;
  },
): KeadaanArNest {
  wajibDompetAda(keadaan, dompetId);
  const pecahan = bersihkanPecahan(input.pecahan);
  const totalFisik = hitungTotalFisik(pecahan);
  let saldoAwalBaru: number | null | undefined;
  if (input.samakanSaldo) {
    const bersih = hitungBersihCatatanDompet(
      dompetId,
      keadaan.transaksi,
      keadaan.transfer,
    );
    saldoAwalBaru = saldoAwalUntukFisik(totalFisik, bersih);
    if (saldoAwalBaru === null) {
      throw new Error(
        "Bersih catatan dompet ini melebihi uang fisik yang dihitung, jadi saldo tidak bisa disamakan. Periksa catatan atau hitungannya dulu.",
      );
    }
  }
  return {
    ...keadaan,
    dompet: keadaan.dompet.map((item) =>
      item.id === dompetId
        ? {
            ...item,
            hitunganFisik: { pecahan, dihitungPada: input.dihitungPada },
            ...(saldoAwalBaru !== undefined
              ? { saldoAwal: saldoAwalBaru }
              : {}),
          }
        : item,
    ),
  };
}

export function hapusDompet(
  keadaan: KeadaanArNest,
  dompetId: string,
): KeadaanArNest {
  wajibDompetAda(keadaan, dompetId);
  const terpakai =
    keadaan.transaksi.some((item) => item.dompetId === dompetId) ||
    keadaan.transfer.some(
      (item) => item.dompetAsalId === dompetId || item.dompetTujuanId === dompetId,
    ) ||
    keadaan.alokasiTabungan.some((item) => item.dompetId === dompetId) ||
    keadaan.template.some((item) => item.dompetId === dompetId);
  if (terpakai) {
    throw new Error(
      "Dompet ini masih punya catatan transaksi/transfer/tabungan, jadi tidak bisa dihapus. Hapus catatannya dulu.",
    );
  }
  return { ...keadaan, dompet: keadaan.dompet.filter((item) => item.id !== dompetId) };
}

// ---- Kategori ----

export function tambahKategori(
  keadaan: KeadaanArNest,
  input: Omit<Kategori, "id">,
): KeadaanArNest {
  const nama = wajibNama(input.nama, "Nama kategori");
  return {
    ...keadaan,
    kategori: [...keadaan.kategori, { ...input, nama, id: buatId() }],
  };
}

export function ubahKategori(
  keadaan: KeadaanArNest,
  kategoriId: string,
  input: Omit<Kategori, "id">,
): KeadaanArNest {
  const nama = wajibNama(input.nama, "Nama kategori");
  return {
    ...keadaan,
    kategori: keadaan.kategori.map((item) =>
      item.id === kategoriId ? { ...item, ...input, nama } : item,
    ),
  };
}

// Menghapus kategori tidak menghapus transaksinya; kategori pada
// transaksi itu menjadi kosong (seperti on delete set null).
export function hapusKategori(
  keadaan: KeadaanArNest,
  kategoriId: string,
): KeadaanArNest {
  return {
    ...keadaan,
    kategori: keadaan.kategori.filter((item) => item.id !== kategoriId),
    transaksi: keadaan.transaksi.map((item) =>
      item.kategoriId === kategoriId ? { ...item, kategoriId: null } : item,
    ),
    template: keadaan.template.map((item) =>
      item.kategoriId === kategoriId ? { ...item, kategoriId: null } : item,
    ),
  };
}

// ---- Transaksi ----

export type InputTransaksi = Omit<Transaksi, "id">;

function validasiTransaksi(keadaan: KeadaanArNest, input: InputTransaksi): void {
  wajibNominal(input.nominal);
  wajibDompetAda(keadaan, input.dompetId);
  if (input.kategoriId !== null) {
    const kategori = keadaan.kategori.find((item) => item.id === input.kategoriId);
    if (!kategori) throw new Error("Kategori tidak ditemukan.");
    if (kategori.jenis !== input.jenis) {
      throw new Error("Kategori tidak sesuai dengan jenis transaksi.");
    }
  }
}

export function tambahTransaksi(
  keadaan: KeadaanArNest,
  input: InputTransaksi,
): KeadaanArNest {
  validasiTransaksi(keadaan, input);
  return {
    ...keadaan,
    transaksi: [...keadaan.transaksi, { ...input, id: buatId() }],
  };
}

export function ubahTransaksi(
  keadaan: KeadaanArNest,
  transaksiId: string,
  input: InputTransaksi,
): KeadaanArNest {
  validasiTransaksi(keadaan, input);
  return {
    ...keadaan,
    transaksi: keadaan.transaksi.map((item) =>
      item.id === transaksiId ? { ...item, ...input } : item,
    ),
  };
}

export function hapusTransaksi(
  keadaan: KeadaanArNest,
  transaksiId: string,
): KeadaanArNest {
  return {
    ...keadaan,
    transaksi: keadaan.transaksi.filter((item) => item.id !== transaksiId),
  };
}

// ---- Transfer antar dompet ----

export type InputTransfer = Omit<TransferDompet, "id">;

function validasiTransfer(keadaan: KeadaanArNest, input: InputTransfer): void {
  wajibNominal(input.nominal);
  wajibDompetAda(keadaan, input.dompetAsalId);
  wajibDompetAda(keadaan, input.dompetTujuanId);
  if (input.dompetAsalId === input.dompetTujuanId) {
    throw new Error("Dompet asal dan tujuan transfer harus berbeda.");
  }
}

export function tambahTransfer(
  keadaan: KeadaanArNest,
  input: InputTransfer,
): KeadaanArNest {
  validasiTransfer(keadaan, input);
  return {
    ...keadaan,
    transfer: [...keadaan.transfer, { ...input, id: buatId() }],
  };
}

export function ubahTransfer(
  keadaan: KeadaanArNest,
  transferId: string,
  input: InputTransfer,
): KeadaanArNest {
  validasiTransfer(keadaan, input);
  return {
    ...keadaan,
    transfer: keadaan.transfer.map((item) =>
      item.id === transferId ? { ...item, ...input } : item,
    ),
  };
}

export function hapusTransfer(
  keadaan: KeadaanArNest,
  transferId: string,
): KeadaanArNest {
  return {
    ...keadaan,
    transfer: keadaan.transfer.filter((item) => item.id !== transferId),
  };
}

// ---- Alokasi tabungan terkunci ----

export function tambahAlokasiTabungan(
  keadaan: KeadaanArNest,
  input: Omit<AlokasiTabungan, "id">,
): KeadaanArNest {
  const dompet = wajibDompetAda(keadaan, input.dompetId);
  const pesan = validasiAlokasiTabungan({
    arah: input.arah,
    nominal: input.nominal,
    saldoDompet: hitungSaldoDompet(dompet, keadaan.transaksi, keadaan.transfer),
    terkunciDompet: hitungTabunganDompet(dompet.id, keadaan.alokasiTabungan),
  });
  if (pesan) throw new Error(pesan);
  return {
    ...keadaan,
    alokasiTabungan: [...keadaan.alokasiTabungan, { ...input, id: buatId() }],
  };
}

export function hapusAlokasiTabungan(
  keadaan: KeadaanArNest,
  alokasiId: string,
): KeadaanArNest {
  return {
    ...keadaan,
    alokasiTabungan: keadaan.alokasiTabungan.filter(
      (item) => item.id !== alokasiId,
    ),
  };
}

// ---- Pengaturan & onboarding ----

export function ubahPengaturan(
  keadaan: KeadaanArNest,
  pengaturan: Pengaturan,
): KeadaanArNest {
  if (
    pengaturan.batasJajanOverride !== null &&
    (!Number.isInteger(pengaturan.batasJajanOverride) ||
      pengaturan.batasJajanOverride < 0)
  ) {
    throw new Error("Batas jajan manual harus bilangan bulat rupiah 0 atau lebih.");
  }
  return { ...keadaan, pengaturan };
}

// Onboarding hanya berjalan dari tindakan eksplisit pengguna:
// angka awal yang ia setujui masuk sebagai saldo awal Tunai dan
// alokasi terkunci; DANA/OVO tetap belum diisi.
export function selesaikanOnboarding(
  keadaan: KeadaanArNest,
  input: { saldoTunai: number | null; tabunganTerkunci: number },
): KeadaanArNest {
  // Dompet tunai dicari dari namanya: id-nya bisa sudah ditulis
  // ulang menjadi UUID saat klaim sinkronisasi pertama.
  const dompetTunai =
    keadaan.dompet.find((item) => item.nama === "Tunai") ?? keadaan.dompet[0];
  if (!dompetTunai) throw new Error("Belum ada dompet untuk onboarding.");
  let hasil: KeadaanArNest = {
    ...keadaan,
    dompet: keadaan.dompet.map((item) =>
      item.id === dompetTunai.id
        ? { ...item, saldoAwal: input.saldoTunai }
        : item,
    ),
    onboardingSelesai: true,
  };
  if (input.tabunganTerkunci > 0) {
    hasil = tambahAlokasiTabungan(hasil, {
      dompetId: dompetTunai.id,
      arah: "setor",
      nominal: input.tabunganTerkunci,
      terjadiPada: new Date(),
    });
  }
  return hasil;
}

// ---- Template catat kilat ----

export type InputTemplate = Omit<TemplateCatat, "id">;

function validasiTemplate(keadaan: KeadaanArNest, input: InputTemplate): void {
  wajibNominal(input.nominal);
  wajibDompetAda(keadaan, input.dompetId);
  if (input.kategoriId !== null) {
    const kategori = keadaan.kategori.find(
      (item) => item.id === input.kategoriId,
    );
    if (!kategori) throw new Error("Kategori tidak ditemukan.");
    if (kategori.jenis !== input.jenis) {
      throw new Error("Kategori tidak sesuai dengan jenis template.");
    }
  }
}

export function tambahTemplate(
  keadaan: KeadaanArNest,
  input: InputTemplate,
): KeadaanArNest {
  validasiTemplate(keadaan, input);
  return {
    ...keadaan,
    template: [...keadaan.template, { ...input, id: buatId() }],
  };
}

export function hapusTemplate(
  keadaan: KeadaanArNest,
  templateId: string,
): KeadaanArNest {
  return {
    ...keadaan,
    template: keadaan.template.filter((item) => item.id !== templateId),
  };
}

// Sekali ketuk template = satu transaksi baru hari ini. Id transaksi
// diteruskan pemanggil supaya toast bisa menawarkan Urungkan yang
// menghapus tepat catatan itu.
export function catatDariTemplate(
  keadaan: KeadaanArNest,
  templateId: string,
  sekarang: Date,
  idTransaksiBaru: string,
): KeadaanArNest {
  const template = keadaan.template.find((item) => item.id === templateId);
  if (!template) throw new Error("Template tidak ditemukan.");
  const input: InputTransaksi = {
    jenis: template.jenis,
    nominal: template.nominal,
    dompetId: template.dompetId,
    kategoriId: template.kategoriId,
    keterangan: template.keterangan,
    terjadiPada: sekarang,
  };
  validasiTransaksi(keadaan, input);
  return {
    ...keadaan,
    transaksi: [...keadaan.transaksi, { ...input, id: idTransaksiBaru }],
  };
}

// Ingatan terakhir per jenis: kategori + dompet dari transaksi
// paling baru jenis itu, supaya form catat membuka dengan pilihan
// yang paling mungkin dipakai lagi. Null bila belum pernah mencatat
// jenis tersebut (form memakai bawaan, bukan mengarang).
export function pilihanTerakhir(
  keadaan: KeadaanArNest,
  jenis: JenisTransaksi,
): { dompetId: string; kategoriId: string | null } | null {
  let terbaik: Transaksi | null = null;
  for (const item of keadaan.transaksi) {
    if (item.jenis !== jenis) continue;
    if (
      !terbaik ||
      item.terjadiPada.getTime() > terbaik.terjadiPada.getTime() ||
      (item.terjadiPada.getTime() === terbaik.terjadiPada.getTime() &&
        (item.diperbaruiPada ?? "") >= (terbaik.diperbaruiPada ?? ""))
    ) {
      terbaik = item;
    }
  }
  return terbaik
    ? { dompetId: terbaik.dompetId, kategoriId: terbaik.kategoriId }
    : null;
}

// ---- Urungkan hapus ----
// Memulihkan catatan yang baru dihapus persis seperti semula (id
// sama). Cap sinkronisasi di PenyediaArNest yang membatalkan
// tombstone dan mengantrekan upsert ulang, jadi tidak dobel.

export function pulihkanTransaksi(
  keadaan: KeadaanArNest,
  transaksi: Transaksi,
): KeadaanArNest {
  if (keadaan.transaksi.some((item) => item.id === transaksi.id)) {
    return keadaan;
  }
  return { ...keadaan, transaksi: [...keadaan.transaksi, transaksi] };
}

export function pulihkanTransfer(
  keadaan: KeadaanArNest,
  transfer: TransferDompet,
): KeadaanArNest {
  if (keadaan.transfer.some((item) => item.id === transfer.id)) {
    return keadaan;
  }
  return { ...keadaan, transfer: [...keadaan.transfer, transfer] };
}

export function pulihkanAlokasiTabungan(
  keadaan: KeadaanArNest,
  alokasi: AlokasiTabungan,
): KeadaanArNest {
  if (keadaan.alokasiTabungan.some((item) => item.id === alokasi.id)) {
    return keadaan;
  }
  return {
    ...keadaan,
    alokasiTabungan: [...keadaan.alokasiTabungan, alokasi],
  };
}

export function pulihkanDompet(
  keadaan: KeadaanArNest,
  dompet: Dompet,
): KeadaanArNest {
  if (keadaan.dompet.some((item) => item.id === dompet.id)) return keadaan;
  return { ...keadaan, dompet: [...keadaan.dompet, dompet] };
}

export function pulihkanTemplate(
  keadaan: KeadaanArNest,
  template: TemplateCatat,
): KeadaanArNest {
  if (keadaan.template.some((item) => item.id === template.id)) {
    return keadaan;
  }
  return { ...keadaan, template: [...keadaan.template, template] };
}

// Kategori yang dihapus membuat transaksinya tanpa kategori;
// urungkan mengembalikan kategori dan menempelkannya lagi hanya ke
// transaksi yang tadi memakainya (id diteruskan pemanggil).
export function pulihkanKategori(
  keadaan: KeadaanArNest,
  kategori: Kategori,
  idTransaksiTerdampak: string[],
  idTemplateTerdampak: string[] = [],
): KeadaanArNest {
  const terdampak = new Set(idTransaksiTerdampak);
  const templateTerdampak = new Set(idTemplateTerdampak);
  return {
    ...keadaan,
    kategori: keadaan.kategori.some((item) => item.id === kategori.id)
      ? keadaan.kategori
      : [...keadaan.kategori, kategori],
    transaksi: keadaan.transaksi.map((item) =>
      terdampak.has(item.id) && item.kategoriId === null
        ? { ...item, kategoriId: kategori.id }
        : item,
    ),
    template: keadaan.template.map((item) =>
      templateTerdampak.has(item.id) && item.kategoriId === null
        ? { ...item, kategoriId: kategori.id }
        : item,
    ),
  };
}
