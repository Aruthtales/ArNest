// Versi aplikasi yang sedang berjalan. Di Android nilai asli
// dibaca dari paket terpasang lewat plugin PembaruanArNest; nilai
// di sini cermin untuk web dan cadangan. Naikkan bersama
// versionCode/versionName di android/app/build.gradle.
export const VERSI_APLIKASI = {
  versionCode: 3,
  versionName: "1.0-uji3",
} as const;

// Manifest pembaruan disajikan dari domain sendiri, bukan halaman
// GitHub: aplikasi memeriksa berkas kecil ini, lalu mengunduh APK
// dari URL di dalamnya dan memasangnya langsung.
export const URL_MANIFEST_PEMBARUAN =
  "https://arnest.aruthtales.my.id/pembaruan.json";
