import type { CatatanPenghapusan, Dompet, Kategori, KeadaanArNest } from "@/domain/tipe";
import {
  isDompetBawaanBelumDisentuh,
  isKategoriBawaanBelumDisentuh,
  petakanId,
} from "./bawaan-lokal";
import { entriDariEntitas, entriProfil } from "./pemetaan-sinkron";
import {
  DAFTAR_TABEL_ENTITAS,
  type EntitasSinkron,
  type EntriAntrean,
  type ModeTampilanSinkron,
} from "./tabel-sinkron";

export type { EntriAntrean, ModeTampilanSinkron } from "./tabel-sinkron";
export { URUTAN_TABEL } from "./tabel-sinkron";

// Mesin sinkronisasi offline-first (keputusan Zennn 16-12-2026):
// data lokal di perangkat adalah sumber utama saat dipakai, Supabase
// hanya lapisan sinkronisasi + cadangan saat online. Modul ini murni
// (tanpa jaringan/localStorage) supaya antrean, cap waktu, tombstone,
// dan klaim data lokal bisa diuji unit; IO-nya di antrean-sinkron.ts
// dan sinkron-supabase.ts.
//
// Aturan konflik: last-write-wins berdasarkan diperbaruiPada
// (updated_at di Supabase). Penghapusan adalah tombstone
// (deleted_at), bukan hapus baris, supaya salinan lama dari
// perangkat lain tidak menghidupkan data yang sudah dihapus.

export { isUuid, petakanId, uuidDeterministik } from "./bawaan-lokal";

// Tulis ulang semua id non-UUID (bawaan lokal) menjadi UUID
// deterministik beserta referensinya, sekali sebelum klaim pertama.
// Sesudah ini id lokal == id Supabase dan stabil selamanya.
export function siapkanIdUuid(keadaan: KeadaanArNest): KeadaanArNest {
  const peta = (id: string) => petakanId(id);
  return {
    ...keadaan,
    dompet: keadaan.dompet.map((d) => ({ ...d, id: peta(d.id) })),
    kategori: keadaan.kategori.map((k) => ({ ...k, id: peta(k.id) })),
    transaksi: keadaan.transaksi.map((t) => ({
      ...t,
      id: peta(t.id),
      dompetId: peta(t.dompetId),
      kategoriId: t.kategoriId === null ? null : peta(t.kategoriId),
    })),
    transfer: keadaan.transfer.map((t) => ({
      ...t,
      id: peta(t.id),
      dompetAsalId: peta(t.dompetAsalId),
      dompetTujuanId: peta(t.dompetTujuanId),
    })),
    template: keadaan.template.map((t) => ({
      ...t,
      id: peta(t.id),
      dompetId: peta(t.dompetId),
      kategoriId: t.kategoriId === null ? null : peta(t.kategoriId),
    })),
    alokasiTabungan: keadaan.alokasiTabungan.map((a) => ({
      ...a,
      id: peta(a.id),
      dompetId: peta(a.dompetId),
    })),
    penghapusan: keadaan.penghapusan.map((p) => ({ ...p, id: peta(p.id) })),
  };
}

function sidikEntitas(entitas: EntitasSinkron): string {
  const sisa: Record<string, unknown> = { ...entitas };
  delete sisa.diperbaruiPada;
  return JSON.stringify(sisa);
}

// Cap perubahan satu operasi CRUD: entitas baru/berubah mendapat
// diperbaruiPada sekarang + entri antrean; entitas yang hilang
// menjadi tombstone + entri hapus. Dipanggil PenyediaArNest untuk
// setiap terapkan(), jadi semua jalur CRUD (termasuk impor CSV)
// otomatis masuk antrean tanpa UI tahu soal sinkronisasi.
export function capPerubahan(
  sebelum: KeadaanArNest,
  sesudah: KeadaanArNest,
  mode: ModeTampilanSinkron,
  sekarang: string,
): { keadaan: KeadaanArNest; entri: EntriAntrean[] } {
  let keadaan = sesudah;
  const entri: EntriAntrean[] = [];
  const tombstoneBaru: CatatanPenghapusan[] = [];

  for (const { tabel, ambil, pasang } of DAFTAR_TABEL_ENTITAS) {
    const lama = new Map(ambil(sebelum).map((e) => [e.id, e]));
    const daftarBaru = ambil(keadaan).map((entitas) => {
      const versiLama = lama.get(entitas.id);
      if (versiLama && sidikEntitas(versiLama) === sidikEntitas(entitas)) {
        return entitas;
      }
      const tercap = { ...entitas, diperbaruiPada: sekarang };
      entri.push(entriDariEntitas(tabel, tercap, "upsert", sekarang));
      return tercap;
    });
    keadaan = pasang(keadaan, daftarBaru);

    const idBaru = new Set(ambil(sesudah).map((e) => e.id));
    for (const entitasLama of ambil(sebelum)) {
      if (!idBaru.has(entitasLama.id)) {
        tombstoneBaru.push({ tabel, id: entitasLama.id, dihapusPada: sekarang });
        entri.push(entriDariEntitas(tabel, entitasLama, "hapus", sekarang));
      }
    }
  }

  if (
    JSON.stringify(sebelum.pengaturan) !== JSON.stringify(sesudah.pengaturan)
  ) {
    keadaan = { ...keadaan, pengaturanDiperbaruiPada: sekarang };
    entri.push(entriProfil(keadaan, mode, sekarang));
  }

  // Urungkan hapus: entitas yang hidup lagi membatalkan tombstone
  // lamanya, supaya salinan server tidak menghapusnya kembali.
  const idHidup = new Set<string>();
  for (const { tabel, ambil } of DAFTAR_TABEL_ENTITAS) {
    for (const entitas of ambil(keadaan)) {
      idHidup.add(`${tabel}:${entitas.id}`);
    }
  }
  const tombstoneTersisa = keadaan.penghapusan.filter(
    (t) => !idHidup.has(`${t.tabel}:${t.id}`),
  );
  if (tombstoneBaru.length > 0 || tombstoneTersisa.length !== keadaan.penghapusan.length) {
    const kunci = new Set(
      tombstoneBaru.map((t) => `${t.tabel}:${t.id}`),
    );
    keadaan = {
      ...keadaan,
      penghapusan: [
        ...tombstoneTersisa.filter(
          (t) => !kunci.has(`${t.tabel}:${t.id}`),
        ),
        ...tombstoneBaru,
      ],
    };
  }
  return { keadaan, entri };
}

// Klaim data lokal saat pertama login: data NYATA lokal (termasuk
// yang dibuat sebelum ada akun) masuk antrean dengan id UUID stabil,
// jadi tidak hilang dan tidak dobel walau sinkron diulang.
//
// Dompet/kategori bawaan yang belum disentuh BUKAN data pengguna
// dan tidak diklaim: mengunggahnya dengan cap "sekarang" menimpa
// saldo server yang nyata (bug 19-12-2026). Pengecualian: bawaan
// yang dirujuk catatan nyata lokal (mis. transaksi di Tunai sebelum
// login) tetap diklaim supaya foreign key-nya ada di server —
// penggabungan hasil pull sebelumnya sudah membuang bawaan yang
// punya padanan di server dan mengalihkan rujukannya, jadi yang
// tersisa memang belum ada di server.
export function entriKlaim(
  keadaan: KeadaanArNest,
  mode: ModeTampilanSinkron,
  sekarang: string,
  capMode: string | null = null,
): EntriAntrean[] {
  const dompetDirujuk = new Set<string>([
    ...keadaan.transaksi.map((t) => t.dompetId),
    ...keadaan.transfer.flatMap((t) => [t.dompetAsalId, t.dompetTujuanId]),
    ...keadaan.template.map((t) => t.dompetId),
    ...keadaan.alokasiTabungan.map((a) => a.dompetId),
  ]);
  const kategoriDirujuk = new Set<string>([
    ...keadaan.transaksi.flatMap((t) => (t.kategoriId ? [t.kategoriId] : [])),
    ...keadaan.template.flatMap((t) => (t.kategoriId ? [t.kategoriId] : [])),
  ]);
  const entri: EntriAntrean[] = [];
  for (const { tabel, ambil } of DAFTAR_TABEL_ENTITAS) {
    for (const entitas of ambil(keadaan)) {
      if (
        tabel === "wallets" &&
        isDompetBawaanBelumDisentuh(entitas as Dompet) &&
        !dompetDirujuk.has(entitas.id)
      ) {
        continue;
      }
      if (
        tabel === "categories" &&
        isKategoriBawaanBelumDisentuh(entitas as Kategori) &&
        !kategoriDirujuk.has(entitas.id)
      ) {
        continue;
      }
      const cap = entitas.diperbaruiPada ?? sekarang;
      entri.push(entriDariEntitas(tabel, entitas, "upsert", cap));
    }
  }
  for (const tombstone of keadaan.penghapusan) {
    // Muatan lengkap tombstone lama tidak disimpan; barisnya cukup
    // ditandai deleted_at lewat update saat push (lihat
    // sinkron-supabase.ts), jadi muatan di sini minimal.
    entri.push({
      tabel: tombstone.tabel,
      id: tombstone.id,
      aksi: "hapus",
      diperbaruiPada: tombstone.dihapusPada,
      muatan: { id: tombstone.id, deleted_at: tombstone.dihapusPada },
    });
  }
  // Pengaturan bawaan yang belum pernah diubah juga bukan data
  // pengguna: jangan menimpa profiles server dengan nilai bawaan.
  const capProfil = [keadaan.pengaturanDiperbaruiPada, capMode]
    .filter((cap): cap is string => Boolean(cap))
    .sort()
    .at(-1);
  if (capProfil) {
    entri.push(entriProfil(keadaan, mode, capProfil));
  }
  return entri;
}

// Gabung antrean: satu entri per baris, yang capnya paling baru
// menang. Antrean tidak membengkak oleh edit beruntun saat offline.
export function gabungAntrean(
  lama: EntriAntrean[],
  baru: EntriAntrean[],
): EntriAntrean[] {
  const peta = new Map<string, EntriAntrean>();
  for (const entri of [...lama, ...baru]) {
    const kunci = `${entri.tabel}:${entri.id}`;
    const ada = peta.get(kunci);
    if (!ada || entri.diperbaruiPada >= ada.diperbaruiPada) {
      peta.set(kunci, entri);
    }
  }
  return [...peta.values()];
}
