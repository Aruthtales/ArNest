import type {
  AlokasiTabungan,
  Dompet,
  Kategori,
  KeadaanArNest,
  Pengaturan,
  TabelSinkron,
  TemplateCatat,
  Transaksi,
  TransferDompet,
} from "@/domain/tipe";
import {
  isDompetBawaanBelumDisentuh,
  isKategoriBawaanBelumDisentuh,
  namaSama,
} from "./bawaan-lokal";
import {
  DAFTAR_TABEL_ENTITAS,
  type EntitasSinkron,
  type EntriAntrean,
  type ModeTampilanSinkron,
} from "./tabel-sinkron";

// Pemetaan baris Supabase <-> entitas lokal + penggabungan hasil
// tarik (pull) ke keadaan lokal dengan last-write-wins. Murni dan
// teruji; jaringan ada di sinkron-supabase.ts.

export type BarisJarakJauh = Record<string, unknown> & {
  id: string;
  updated_at?: string | null;
  deleted_at?: string | null;
};


export function barisDariEntitas(
  tabel: Exclude<TabelSinkron, "profiles">,
  entitas: EntitasSinkron,
  capWaktu: string,
): Record<string, unknown> {
  const dasar = { id: entitas.id, updated_at: capWaktu, deleted_at: null };
  switch (tabel) {
    case "wallets": {
      const d = entitas as Dompet;
      return {
        ...dasar,
        nama: d.nama,
        saldo_awal: d.saldoAwal,
        hitungan_fisik: d.hitunganFisik ?? null,
      };
    }
    case "categories": {
      const k = entitas as Kategori;
      return { ...dasar, nama: k.nama, jenis: k.jenis, warna: k.warna };
    }
    case "transactions": {
      const t = entitas as Transaksi;
      return {
        ...dasar,
        wallet_id: t.dompetId,
        category_id: t.kategoriId,
        jenis: t.jenis,
        nominal: t.nominal,
        keterangan: t.keterangan,
        terjadi_pada: t.terjadiPada.toISOString(),
      };
    }
    case "transfers": {
      const t = entitas as TransferDompet;
      return {
        ...dasar,
        wallet_asal_id: t.dompetAsalId,
        wallet_tujuan_id: t.dompetTujuanId,
        nominal: t.nominal,
        keterangan: t.keterangan,
        terjadi_pada: t.terjadiPada.toISOString(),
      };
    }
    case "templates": {
      const t = entitas as TemplateCatat;
      return {
        ...dasar,
        wallet_id: t.dompetId,
        category_id: t.kategoriId,
        jenis: t.jenis,
        nominal: t.nominal,
        keterangan: t.keterangan,
      };
    }
    case "savings_allocations": {
      const a = entitas as AlokasiTabungan;
      return {
        ...dasar,
        wallet_id: a.dompetId,
        arah: a.arah,
        nominal: a.nominal,
        terjadi_pada: a.terjadiPada.toISOString(),
      };
    }
  }
}

export function barisProfil(
  pengaturan: Pengaturan,
  mode: ModeTampilanSinkron,
  capWaktu: string,
): Record<string, unknown> {
  return {
    jam_notifikasi_rekap: pengaturan.jamNotifikasiRekap,
    tanggal_pemasukan_berikutnya: pengaturan.tanggalPemasukanBerikutnya,
    batas_jajan_override: pengaturan.batasJajanOverride,
    mode_tampilan: mode,
    updated_at: capWaktu,
    deleted_at: null,
  };
}

export function entriDariEntitas(
  tabel: Exclude<TabelSinkron, "profiles">,
  entitas: EntitasSinkron,
  aksi: "upsert" | "hapus",
  capWaktu: string,
): EntriAntrean {
  const muatan = barisDariEntitas(tabel, entitas, capWaktu);
  if (aksi === "hapus") muatan.deleted_at = capWaktu;
  return { tabel, id: entitas.id, aksi, diperbaruiPada: capWaktu, muatan };
}

export function entriProfil(
  keadaan: KeadaanArNest,
  mode: ModeTampilanSinkron,
  capWaktu: string,
): EntriAntrean {
  return {
    tabel: "profiles",
    id: "pengaturan",
    aksi: "upsert",
    diperbaruiPada: capWaktu,
    muatan: barisProfil(keadaan.pengaturan, mode, capWaktu),
  };
}

// Kolom JSONB hitungan_fisik (migrasi 000005) bisa belum ada di
// server lama / bernilai null; bentuk tak dikenal dianggap belum
// pernah dihitung, bukan ditebak.
function hitunganFisikDariBaris(
  nilai: unknown,
): Dompet["hitunganFisik"] {
  if (!nilai || typeof nilai !== "object") return null;
  const objek = nilai as Record<string, unknown>;
  if (!objek.pecahan || typeof objek.pecahan !== "object") return null;
  const pecahan: Record<string, number> = {};
  for (const [kunci, jumlah] of Object.entries(
    objek.pecahan as Record<string, unknown>,
  )) {
    if (typeof jumlah === "number") pecahan[kunci] = jumlah;
  }
  return {
    pecahan,
    dihitungPada:
      typeof objek.dihitungPada === "string" ? objek.dihitungPada : "",
  };
}

function teks(baris: BarisJarakJauh, kunci: string): string {
  const nilai = baris[kunci];
  return typeof nilai === "string" ? nilai : "";
}

function angkaAtauNull(baris: BarisJarakJauh, kunci: string): number | null {
  const nilai = baris[kunci];
  return typeof nilai === "number" ? nilai : null;
}

export function entitasDariBaris(
  tabel: Exclude<TabelSinkron, "profiles">,
  baris: BarisJarakJauh,
): EntitasSinkron {
  const diperbaruiPada = baris.updated_at ?? undefined;
  switch (tabel) {
    case "wallets":
      return {
        id: baris.id,
        nama: teks(baris, "nama"),
        saldoAwal: angkaAtauNull(baris, "saldo_awal"),
        hitunganFisik: hitunganFisikDariBaris(baris.hitungan_fisik),
        diperbaruiPada,
      } satisfies Dompet;
    case "categories":
      return {
        id: baris.id,
        nama: teks(baris, "nama"),
        jenis: teks(baris, "jenis") as Kategori["jenis"],
        warna: teks(baris, "warna"),
        diperbaruiPada,
      } satisfies Kategori;
    case "transactions":
      return {
        id: baris.id,
        jenis: teks(baris, "jenis") as Transaksi["jenis"],
        nominal: angkaAtauNull(baris, "nominal") ?? 0,
        dompetId: teks(baris, "wallet_id"),
        kategoriId:
          typeof baris.category_id === "string" ? baris.category_id : null,
        keterangan: teks(baris, "keterangan"),
        terjadiPada: new Date(teks(baris, "terjadi_pada")),
        diperbaruiPada,
      } satisfies Transaksi;
    case "transfers":
      return {
        id: baris.id,
        dompetAsalId: teks(baris, "wallet_asal_id"),
        dompetTujuanId: teks(baris, "wallet_tujuan_id"),
        nominal: angkaAtauNull(baris, "nominal") ?? 0,
        keterangan: teks(baris, "keterangan"),
        terjadiPada: new Date(teks(baris, "terjadi_pada")),
        diperbaruiPada,
      } satisfies TransferDompet;
    case "templates":
      return {
        id: baris.id,
        jenis: teks(baris, "jenis") as TemplateCatat["jenis"],
        nominal: angkaAtauNull(baris, "nominal") ?? 0,
        dompetId: teks(baris, "wallet_id"),
        kategoriId:
          typeof baris.category_id === "string" ? baris.category_id : null,
        keterangan: teks(baris, "keterangan"),
        diperbaruiPada,
      } satisfies TemplateCatat;
    case "savings_allocations":
      return {
        id: baris.id,
        dompetId: teks(baris, "wallet_id"),
        arah: teks(baris, "arah") as AlokasiTabungan["arah"],
        nominal: angkaAtauNull(baris, "nominal") ?? 0,
        terjadiPada: new Date(teks(baris, "terjadi_pada")),
        diperbaruiPada,
      } satisfies AlokasiTabungan;
  }
}

function waktu(iso: string | null | undefined): number {
  if (!iso) return 0;
  const hasil = Date.parse(iso);
  return Number.isNaN(hasil) ? 0 : hasil;
}

export interface HasilGabung {
  keadaan: KeadaanArNest;
  // Entri yang harus (kembali) masuk antrean karena versi lokal
  // lebih baru dari yang ada di server.
  entriUlang: EntriAntrean[];
  // Mode dari profiles bila versi server menang; null bila tidak.
  modeDariServer: ModeTampilanSinkron | null;
}


// Perangkat baru membawa dompet/kategori bawaan kosong. Bila server
// sudah punya padanannya (nama sama, id beda — mis. OVO asli dibuat
// manual di web), bawaan lokal dibuang dan rujukan catatan lokal
// dialihkan ke baris server, supaya tidak ada dompet ganda bernama
// sama dan saldo server tidak tertimpa bawaan kosong.
function buangBawaanBerpadanan(
  keadaan: KeadaanArNest,
  barisPerTabel: Partial<
    Record<Exclude<TabelSinkron, "profiles">, BarisJarakJauh[]>
  >,
): KeadaanArNest {
  const petaDompet = new Map<string, string>();
  const dompetServer = (barisPerTabel.wallets ?? []).filter(
    (b) => !b.deleted_at,
  );
  for (const dompet of keadaan.dompet) {
    if (!isDompetBawaanBelumDisentuh(dompet)) continue;
    const padanan = dompetServer.find(
      (b) => b.id !== dompet.id && namaSama(teks(b, "nama"), dompet.nama),
    );
    if (padanan) petaDompet.set(dompet.id, padanan.id);
  }
  const petaKategori = new Map<string, string>();
  const kategoriServer = (barisPerTabel.categories ?? []).filter(
    (b) => !b.deleted_at,
  );
  for (const kategori of keadaan.kategori) {
    if (!isKategoriBawaanBelumDisentuh(kategori)) continue;
    const padanan = kategoriServer.find(
      (b) =>
        b.id !== kategori.id &&
        namaSama(teks(b, "nama"), kategori.nama) &&
        teks(b, "jenis") === kategori.jenis,
    );
    if (padanan) petaKategori.set(kategori.id, padanan.id);
  }
  if (petaDompet.size === 0 && petaKategori.size === 0) return keadaan;
  const dompetId = (id: string) => petaDompet.get(id) ?? id;
  const kategoriId = (id: string | null) =>
    id === null ? null : (petaKategori.get(id) ?? id);
  return {
    ...keadaan,
    dompet: keadaan.dompet.filter((d) => !petaDompet.has(d.id)),
    kategori: keadaan.kategori.filter((k) => !petaKategori.has(k.id)),
    transaksi: keadaan.transaksi.map((t) => ({
      ...t,
      dompetId: dompetId(t.dompetId),
      kategoriId: kategoriId(t.kategoriId),
    })),
    transfer: keadaan.transfer.map((t) => ({
      ...t,
      dompetAsalId: dompetId(t.dompetAsalId),
      dompetTujuanId: dompetId(t.dompetTujuanId),
    })),
    template: keadaan.template.map((t) => ({
      ...t,
      dompetId: dompetId(t.dompetId),
      kategoriId: kategoriId(t.kategoriId),
    })),
    alokasiTabungan: keadaan.alokasiTabungan.map((a) => ({
      ...a,
      dompetId: dompetId(a.dompetId),
    })),
  };
}

// Gabungkan seluruh baris server ke keadaan lokal. Skala pribadi
// (satu pengguna) membuat tarik-semua sederhana dan benar; konflik
// diputuskan per baris oleh cap waktu, tombstone server yang lebih
// baru menghapus lokal, tombstone lokal yang lebih baru menahan
// baris server yang lama.
export function gabungkanBarisJarakJauh(
  keadaanAwal: KeadaanArNest,
  barisPerTabel: Partial<
    Record<Exclude<TabelSinkron, "profiles">, BarisJarakJauh[]>
  >,
  profilServer: BarisJarakJauh | null,
  modeLokal: ModeTampilanSinkron,
  capModeLokal: string | null,
): HasilGabung {
  let keadaan = buangBawaanBerpadanan(keadaanAwal, barisPerTabel);
  const entriUlang: EntriAntrean[] = [];
  let adaDariServer = false;

  for (const { tabel, ambil, pasang } of DAFTAR_TABEL_ENTITAS) {
    const barisServer = barisPerTabel[tabel] ?? [];
    const lokal = new Map(ambil(keadaan).map((e) => [e.id, e]));
    const tombstone = new Map(
      keadaan.penghapusan
        .filter((p) => p.tabel === tabel)
        .map((p) => [p.id, p]),
    );

    for (const baris of barisServer) {
      const capServer = waktu(baris.updated_at);
      const capHapusServer = waktu(baris.deleted_at);
      const entitasLokal = lokal.get(baris.id);
      const capLokal = waktu(entitasLokal?.diperbaruiPada);
      const capTombstoneLokal = waktu(tombstone.get(baris.id)?.dihapusPada);

      if (baris.deleted_at && capHapusServer >= capLokal) {
        // Penghapusan server menang (atau seri): buang lokal,
        // catat tombstone-nya.
        if (entitasLokal) lokal.delete(baris.id);
        if (capHapusServer > capTombstoneLokal) {
          tombstone.set(baris.id, {
            tabel,
            id: baris.id,
            dihapusPada: baris.deleted_at,
          });
        }
        adaDariServer = true;
        continue;
      }
      if (capTombstoneLokal > capServer) {
        // Kita menghapus lebih baru daripada salinan server ini:
        // jangan hidupkan lagi, kirim ulang tombstone-nya.
        entriUlang.push({
          tabel,
          id: baris.id,
          aksi: "hapus",
          diperbaruiPada: tombstone.get(baris.id)!.dihapusPada,
          muatan: {
            ...barisDariEntitas(
              tabel,
              entitasDariBaris(tabel, baris),
              tombstone.get(baris.id)!.dihapusPada,
            ),
            deleted_at: tombstone.get(baris.id)!.dihapusPada,
          },
        });
        continue;
      }
      if (!entitasLokal || capServer > capLokal) {
        lokal.set(baris.id, entitasDariBaris(tabel, baris));
        tombstone.delete(baris.id);
        adaDariServer = true;
      } else if (capLokal > capServer) {
        entriUlang.push(
          entriDariEntitas(
            tabel,
            entitasLokal,
            "upsert",
            entitasLokal.diperbaruiPada!,
          ),
        );
      }
    }

    keadaan = pasang(keadaan, [...lokal.values()]);
    keadaan = {
      ...keadaan,
      penghapusan: [
        ...keadaan.penghapusan.filter((p) => p.tabel !== tabel),
        ...tombstone.values(),
      ],
    };
  }

  let modeDariServer: ModeTampilanSinkron | null = null;
  if (profilServer) {
    const capServer = waktu(profilServer.updated_at);
    const capLokal = Math.max(
      waktu(keadaan.pengaturanDiperbaruiPada),
      waktu(capModeLokal),
    );
    if (capServer > capLokal) {
      const jam = teks(profilServer, "jam_notifikasi_rekap").slice(0, 5);
      keadaan = {
        ...keadaan,
        pengaturan: {
          jamNotifikasiRekap: jam || "06:00",
          tanggalPemasukanBerikutnya:
            typeof profilServer.tanggal_pemasukan_berikutnya === "string"
              ? profilServer.tanggal_pemasukan_berikutnya
              : null,
          batasJajanOverride: angkaAtauNull(
            profilServer,
            "batas_jajan_override",
          ),
        },
        pengaturanDiperbaruiPada: profilServer.updated_at ?? undefined,
      };
      const mode = teks(profilServer, "mode_tampilan");
      if (mode === "gelap" || mode === "terang" || mode === "sistem") {
        modeDariServer = mode;
      }
      adaDariServer = true;
    } else if (capLokal > capServer) {
      entriUlang.push(
        entriProfil(
          keadaan,
          modeLokal,
          new Date(capLokal).toISOString(),
        ),
      );
    }
  }

  // Data yang datang dari akun berarti onboarding di perangkat ini
  // tidak perlu ditawarkan lagi.
  if (adaDariServer && !keadaan.onboardingSelesai) {
    keadaan = { ...keadaan, onboardingSelesai: true };
  }
  return { keadaan, entriUlang, modeDariServer };
}
