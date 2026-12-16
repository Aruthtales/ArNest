import { gabungAntrean } from "./sinkronisasi";
import type { EntriAntrean } from "./tabel-sinkron";

// Antrean perubahan (outbox) persisten di perangkat: setiap
// perubahan lokal masuk sini dulu, terkirim ke Supabase saat online
// dan sudah login. Tanpa internet antrean hanya menumpuk dengan
// aman — aplikasi tetap bisa dipakai penuh (offline-first).

const KUNCI_ANTREAN = "arnest-antrean-sinkron-v1";
const KUNCI_KLAIM = "arnest-klaim-sinkron-v1";
export const PERISTIWA_ANTREAN = "arnest-antrean-berubah";

let antreanKlien: EntriAntrean[] | null = null;

function bacaTersimpan(): EntriAntrean[] {
  try {
    const teks = localStorage.getItem(KUNCI_ANTREAN);
    if (teks) {
      const parsed = JSON.parse(teks) as unknown;
      if (Array.isArray(parsed)) return parsed as EntriAntrean[];
    }
  } catch {
    // Penyimpanan ditolak: antrean hidup di memori sesi ini.
  }
  return [];
}

export function ambilAntrean(): EntriAntrean[] {
  if (antreanKlien === null) antreanKlien = bacaTersimpan();
  return antreanKlien;
}

function simpanAntrean(antrean: EntriAntrean[]): void {
  antreanKlien = antrean;
  try {
    localStorage.setItem(KUNCI_ANTREAN, JSON.stringify(antrean));
  } catch {
    // Penuh/ditolak: tetap di memori; sinkron berikutnya mencoba lagi.
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PERISTIWA_ANTREAN));
  }
}

// Ganti seluruh antrean (dipakai klaim pertama: entri lama ber-id
// non-UUID dibuang, diganti entri klaim ber-id UUID stabil).
export function gantiAntrean(antrean: EntriAntrean[]): void {
  simpanAntrean(gabungAntrean([], antrean));
}

export function tambahKeAntrean(entri: EntriAntrean[]): void {
  if (entri.length === 0) return;
  simpanAntrean(gabungAntrean(ambilAntrean(), entri));
}

// Buang entri yang sudah terkirim. Entri yang capnya berubah selama
// pengiriman (diedit lagi saat sinkron berjalan) tidak ikut terbuang.
export function buangDariAntrean(terkirim: EntriAntrean[]): void {
  const kunci = new Set(
    terkirim.map((e) => `${e.tabel}:${e.id}:${e.diperbaruiPada}`),
  );
  simpanAntrean(
    ambilAntrean().filter(
      (e) => !kunci.has(`${e.tabel}:${e.id}:${e.diperbaruiPada}`),
    ),
  );
}

// Klaim data lokal hanya sekali per akun di perangkat ini: sesudah
// itu antrean biasa yang bekerja. Akun berbeda yang login di
// perangkat yang sama mengklaim ulang (data lokal ikut ke akun itu).
export function sudahKlaimUntuk(userId: string): boolean {
  try {
    return localStorage.getItem(KUNCI_KLAIM) === userId;
  } catch {
    return false;
  }
}

export function tandaiSudahKlaim(userId: string): void {
  try {
    localStorage.setItem(KUNCI_KLAIM, userId);
  } catch {
    // Gagal menandai berarti klaim diulang lain kali; id stabil
    // membuat pengulangan itu tidak menduplikasi data.
  }
}
