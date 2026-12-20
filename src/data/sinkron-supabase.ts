import type { KeadaanArNest, TabelSinkron } from "@/domain/tipe";
import {
  gabungkanBarisJarakJauh,
  type BarisJarakJauh,
  type HasilGabung,
} from "./pemetaan-sinkron";
import { entriKlaim, gabungAntrean } from "./sinkronisasi";
import { URUTAN_TABEL, type EntriAntrean, type ModeTampilanSinkron } from "./tabel-sinkron";

// IO sinkronisasi ke Supabase: kirim antrean (push) lalu tarik
// seluruh baris milik pengguna (pull) dan gabungkan last-write-wins.
// Antarmuka klien dibuat minimal supaya bisa di-mock di test tanpa
// proyek Supabase sungguhan. RLS di server memastikan hanya baris
// user_id = auth.uid() yang terbaca/tertulis (docs/SECURITY.md); user_id
// tetap dikirim eksplisit di setiap baris.

export interface KlienSinkron {
  from(tabel: string): {
    upsert(
      baris: Record<string, unknown>[],
      opsi: { onConflict: string },
    ): PromiseLike<{ error: { message: string } | null }>;
    update(nilai: Record<string, unknown>): {
      eq(
        kolom: string,
        nilai: string,
      ): PromiseLike<{ error: { message: string } | null }>;
    };
    select(kolom: string): {
      eq(
        kolom: string,
        nilai: string,
      ): PromiseLike<{
        data: BarisJarakJauh[] | null;
        error: { message: string } | null;
      }>;
    };
  };
}

export interface HasilSinkron extends HasilGabung {
  terkirim: EntriAntrean[];
  // Entri yang belum bisa terkirim penuh karena skema server belum
  // dimigrasi (migrasi 000004: transfers.keterangan + tabel
  // templates). Entri ini tetap di antrean dan dicoba lagi pada
  // sinkron berikutnya; data utamanya sudah terkirim tanpa kolom
  // baru supaya sinkronisasi tidak rusak total sebelum migrasi.
  tertunda: EntriAntrean[];
}

// Galat PostgREST/Postgres untuk kolom/tabel yang belum ada di
// server (skema belum dimigrasi), dibedakan dari galat sungguhan.
function isSkemaBelumDimigrasi(pesan: string): boolean {
  const kecil = pesan.toLowerCase();
  return (
    kecil.includes("pgrst204") ||
    kecil.includes("pgrst205") ||
    kecil.includes("42p01") ||
    kecil.includes("42703") ||
    kecil.includes("schema cache") ||
    kecil.includes("does not exist")
  );
}

function barisKirim(entri: EntriAntrean, userId: string) {
  if (entri.tabel === "profiles") {
    return { ...entri.muatan, id: userId, user_id: userId };
  }
  return { ...entri.muatan, user_id: userId };
}

// Tombstone yang muatannya minimal (klaim tombstone lama) tidak bisa
// di-upsert karena kolom wajibnya tidak ada; cukup update deleted_at
// pada baris yang sudah ada di server. Baris yang memang belum
// pernah terkirim tidak perlu tombstone di server.
function isMuatanMinimal(entri: EntriAntrean): boolean {
  return entri.aksi === "hapus" && !("nama" in entri.muatan) &&
    !("nominal" in entri.muatan);
}

async function kirimAntrean(
  klien: KlienSinkron,
  userId: string,
  antrean: EntriAntrean[],
): Promise<EntriAntrean[]> {
  const tertunda: EntriAntrean[] = [];
  for (const tabel of URUTAN_TABEL) {
    const entriTabel = antrean.filter((e) => e.tabel === tabel);
    if (entriTabel.length === 0) continue;

    const upsert = entriTabel.filter((e) => !isMuatanMinimal(e));
    if (upsert.length > 0) {
      const { error } = await klien
        .from(tabel)
        .upsert(
          upsert.map((e) => barisKirim(e, userId)),
          { onConflict: "id" },
        );
      if (error && isSkemaBelumDimigrasi(error.message)) {
        if (tabel === "templates") {
          // Tabelnya belum ada: template tetap lokal + di antrean.
          tertunda.push(...upsert);
        } else {
          // Kirim ulang tanpa kolom baru (keterangan transfer)
          // supaya catatan utamanya sampai; entri penuh tetap di
          // antrean sampai migrasi dijalankan.
          const tanpaKolomBaru = upsert.map((e) => {
            const baris: Record<string, unknown> = barisKirim(e, userId);
            // Kolom dari migrasi yang mungkin belum jalan:
            // transfers.keterangan (000004) dan
            // wallets.hitungan_fisik (000005).
            delete baris.keterangan;
            delete baris.hitungan_fisik;
            return baris;
          });
          const ulang = await klien
            .from(tabel)
            .upsert(tanpaKolomBaru, { onConflict: "id" });
          if (ulang.error) {
            throw new Error(
              `Gagal mengirim ${tabel}: ${ulang.error.message}`,
            );
          }
          tertunda.push(...upsert);
        }
      } else if (error) {
        throw new Error(`Gagal mengirim ${tabel}: ${error.message}`);
      }
    }
    for (const entri of entriTabel.filter(isMuatanMinimal)) {
      const { error } = await klien
        .from(tabel)
        .update({
          deleted_at: entri.diperbaruiPada,
          updated_at: entri.diperbaruiPada,
        })
        .eq("id", entri.id);
      if (error && isSkemaBelumDimigrasi(error.message)) {
        tertunda.push(entri);
      } else if (error) {
        throw new Error(`Gagal menghapus ${tabel}: ${error.message}`);
      }
    }
  }
  return tertunda;
}

async function tarikSemua(
  klien: KlienSinkron,
  userId: string,
): Promise<{
  barisPerTabel: Partial<
    Record<Exclude<TabelSinkron, "profiles">, BarisJarakJauh[]>
  >;
  profil: BarisJarakJauh | null;
}> {
  const barisPerTabel: Partial<
    Record<Exclude<TabelSinkron, "profiles">, BarisJarakJauh[]>
  > = {};
  let profil: BarisJarakJauh | null = null;
  for (const tabel of URUTAN_TABEL) {
    const { data, error } = await klien
      .from(tabel)
      .select("*")
      .eq("user_id", userId);
    if (error && tabel === "templates" && isSkemaBelumDimigrasi(error.message)) {
      // Tabel template belum ada di server: anggap kosong, data
      // lokal tidak disentuh.
      barisPerTabel[tabel] = [];
      continue;
    }
    if (error) throw new Error(`Gagal menarik ${tabel}: ${error.message}`);
    if (tabel === "profiles") {
      profil = data?.[0] ?? null;
    } else {
      barisPerTabel[tabel] = data ?? [];
    }
  }
  return { barisPerTabel, profil };
}

// Satu putaran sinkron penuh: pull dulu, push hanya entri yang
// capnya lebih baru dari baris server (last-write-wins ditegakkan
// SEBELUM menulis), lalu pull + gabung. Upsert tanpa penjaga ini
// membuat perangkat baru menimpa data server dengan salinan lama/
// bawaan kosong (bug 19-12-2026). Entri yang kalah dari server
// dianggap terkirim (keluar antrean) karena versi server yang
// menang akan turun lewat penggabungan.
export async function jalankanSinkron(
  klien: KlienSinkron,
  userId: string,
  keadaanAwal: KeadaanArNest,
  antreanAwal: EntriAntrean[],
  modeLokal: ModeTampilanSinkron,
  capModeLokal: string | null,
  opsi: { klaimPertamaPada?: string } = {},
): Promise<HasilSinkron> {
  let keadaan = keadaanAwal;
  let antrean = antreanAwal;
  let modeDariKlaim: ModeTampilanSinkron | null = null;
  const sebelum = await tarikSemua(klien, userId);
  if (opsi.klaimPertamaPada) {
    // Login pertama di perangkat ini: data server turun dan
    // digabung DULU (bawaan kosong berpadanan dibuang, rujukan
    // dialihkan), baru data nyata lokal yang tersisa diklaim.
    // Antrean lama dibuang karena entriKlaim dari keadaan hasil
    // gabungan mencakup seluruh entitas + tombstone yang sama
    // dengan rujukan yang sudah benar.
    const gabungAwal = gabungkanBarisJarakJauh(
      keadaan,
      sebelum.barisPerTabel,
      sebelum.profil,
      modeLokal,
      capModeLokal,
    );
    keadaan = gabungAwal.keadaan;
    modeDariKlaim = gabungAwal.modeDariServer;
    antrean = gabungAntrean(
      gabungAwal.entriUlang,
      entriKlaim(keadaan, modeLokal, opsi.klaimPertamaPada, capModeLokal),
    );
  }
  const capServer = new Map<string, number>();
  for (const [tabel, baris] of Object.entries(sebelum.barisPerTabel)) {
    for (const b of baris ?? []) {
      capServer.set(`${tabel}:${b.id}`, Date.parse(b.updated_at ?? "") || 0);
    }
  }
  if (sebelum.profil) {
    capServer.set(
      "profiles:pengaturan",
      Date.parse(sebelum.profil.updated_at ?? "") || 0,
    );
  }
  const layakKirim = antrean.filter((entri) => {
    const capAda = capServer.get(`${entri.tabel}:${entri.id}`);
    return capAda === undefined || Date.parse(entri.diperbaruiPada) > capAda;
  });
  const tertunda = await kirimAntrean(klien, userId, layakKirim);
  const { barisPerTabel, profil } = await tarikSemua(klien, userId);
  const gabung = gabungkanBarisJarakJauh(
    keadaan,
    barisPerTabel,
    profil,
    modeLokal,
    capModeLokal,
  );
  const kunciTertunda = new Set(
    tertunda.map((e) => `${e.tabel}:${e.id}:${e.diperbaruiPada}`),
  );
  return {
    ...gabung,
    modeDariServer: gabung.modeDariServer ?? modeDariKlaim,
    terkirim: antrean.filter(
      (e) => !kunciTertunda.has(`${e.tabel}:${e.id}:${e.diperbaruiPada}`),
    ),
    tertunda,
  };
}
