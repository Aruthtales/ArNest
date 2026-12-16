import type { CapacitorConfig } from "@capacitor/cli";

// Android membungkus web yang sama (pola Arutha). Folder android/
// belum di-generate di scaffold ini; jalankan `pnpm exec cap add android`
// saat mulai membangun APK. Versi APK tidak naik tanpa instruksi
// eksplisit Zennn (lihat AGENTS.md).
const config: CapacitorConfig = {
  appId: "id.aruthtales.arnest",
  appName: "ArNest",
  webDir: "out",
};

export default config;
