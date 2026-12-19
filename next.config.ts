import type { NextConfig } from "next";

// Build web (Vercel) seperti biasa. Build native (APK) memakai
// ekspor statis penuh supaya aplikasi terbuka offline dari bundle
// lokal di dalam APK, bukan WebView menunjuk server:
//   ARNEST_NATIVE=1 next build  ->  out/ untuk Capacitor.
const isNativeBuild = process.env.ARNEST_NATIVE === "1";

const nextConfig: NextConfig = isNativeBuild
  ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
  : {
      // Manifest pembaruan dibaca aplikasi Android dari origin
      // capacitor://localhost; tanpa CORS fetch-nya ditolak.
      async headers() {
        return [
          {
            source: "/pembaruan.json",
            headers: [
              { key: "Access-Control-Allow-Origin", value: "*" },
              { key: "Cache-Control", value: "no-store" },
            ],
          },
        ];
      },
    };

export default nextConfig;
