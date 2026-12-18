import type { CapacitorConfig } from "@capacitor/cli";

// Android membungkus ekspor statis yang sama (ARNEST_NATIVE=1 next
// build -> out/), jadi aplikasi terbuka penuh offline dari bundle
// lokal di dalam APK. Versi APK tidak naik tanpa instruksi
// eksplisit Zennn (lihat AGENTS.md).
const config: CapacitorConfig = {
  appId: "id.aruthtales.arnest",
  appName: "ArNest",
  webDir: "out",
  backgroundColor: "#14122a",
  plugins: {
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: false,
        twitter: false,
      },
    },
    LocalNotifications: {
      smallIcon: "ic_launcher",
      iconColor: "#c6a463",
    },
  },
};

export default config;
