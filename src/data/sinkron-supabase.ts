import type { KeadaanArNest, TabelSinkron } from "@/domain/tipe";
import {
  gabungkanBarisJarakJauh,
  type BarisJarakJauh,
  type HasilGabung,
} from "./pemetaan-sinkron";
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
): Promise<void> {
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
      if (error) throw new Error(`Gagal mengirim ${tabel}: ${error.message}`);
    }
    for (const entri of entriTabel.filter(isMuatanMinimal)) {
      const { error } = await klien
        .from(tabel)
        .update({
          deleted_at: entri.diperbaruiPada,
          updated_at: entri.diperbaruiPada,
        })
        .eq("id", entri.id);
      if (error) throw new Error(`Gagal menghapus ${tabel}: ${error.message}`);
    }
  }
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
    if (error) throw new Error(`Gagal menarik ${tabel}: ${error.message}`);
    if (tabel === "profiles") {
      profil = data?.[0] ?? null;
    } else {
      barisPerTabel[tabel] = data ?? [];
    }
  }
  return { barisPerTabel, profil };
}

// Satu putaran sinkron penuh. Push dulu supaya server memegang
// versi lokal terbaru, baru pull + gabung; entri lokal yang ternyata
// lebih baru dari server sesudah pull dikembalikan sebagai
// entriUlang untuk dimasukkan antrean lagi oleh pemanggil.
export async function jalankanSinkron(
  klien: KlienSinkron,
  userId: string,
  keadaan: KeadaanArNest,
  antrean: EntriAntrean[],
  modeLokal: ModeTampilanSinkron,
  capModeLokal: string | null,
): Promise<HasilSinkron> {
  await kirimAntrean(klien, userId, antrean);
  const { barisPerTabel, profil } = await tarikSemua(klien, userId);
  const gabung = gabungkanBarisJarakJauh(
    keadaan,
    barisPerTabel,
    profil,
    modeLokal,
    capModeLokal,
  );
  return { ...gabung, terkirim: antrean };
}
