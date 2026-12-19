// Manifest pembaruan (public/pembaruan.json di domain ArNest).
// Logika murni di sini supaya bisa diuji tanpa jaringan/native:
// parse ketat, perbandingan versionCode, dan keputusan status.

export interface ManifestPembaruan {
  versionCode: number;
  versionName: string;
  urlApk: string;
  // SHA-256 hex APK; kosong berarti rilis belum siap diunduh dan
  // aplikasi tidak boleh menawarkan pemasangan.
  sha256: string;
  catatan: string;
}

export type StatusPembaruan =
  | { keadaan: "terbaru"; manifest: ManifestPembaruan }
  | { keadaan: "tersedia"; manifest: ManifestPembaruan }
  | { keadaan: "belum-siap"; manifest: ManifestPembaruan };

const POLA_SHA256 = /^[0-9a-f]{64}$/;

export function parseManifestPembaruan(data: unknown): ManifestPembaruan {
  if (typeof data !== "object" || data === null) {
    throw new Error("Manifest pembaruan tidak terbaca.");
  }
  const mentah = data as Record<string, unknown>;
  const versionCode = mentah.versionCode;
  const versionName = mentah.versionName;
  const urlApk = mentah.urlApk;
  const sha256 = typeof mentah.sha256 === "string" ? mentah.sha256.toLowerCase() : "";
  const catatan = typeof mentah.catatan === "string" ? mentah.catatan : "";
  if (
    typeof versionCode !== "number" ||
    !Number.isInteger(versionCode) ||
    versionCode <= 0 ||
    typeof versionName !== "string" ||
    !versionName ||
    typeof urlApk !== "string" ||
    !urlApk.startsWith("https://")
  ) {
    throw new Error("Manifest pembaruan tidak lengkap.");
  }
  if (sha256 && !POLA_SHA256.test(sha256)) {
    throw new Error("Sidik jari APK di manifest tidak valid.");
  }
  return { versionCode, versionName, urlApk, sha256, catatan };
}

export function nilaiStatusPembaruan(
  versionCodeTerpasang: number,
  manifest: ManifestPembaruan,
): StatusPembaruan {
  if (manifest.versionCode <= versionCodeTerpasang) {
    return { keadaan: "terbaru", manifest };
  }
  if (!manifest.sha256) {
    return { keadaan: "belum-siap", manifest };
  }
  return { keadaan: "tersedia", manifest };
}
