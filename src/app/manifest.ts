import type { MetadataRoute } from "next";

// Manifest PWA: ArNest bisa dipasang di layar utama dan dibuka
// penuh offline (service worker di public/sw.js). Ikon dari logo
// monogram N-sarang yang sama.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ArNest — Pengelola Keuangan",
    short_name: "ArNest",
    description:
      "Aplikasi keuangan pribadi: dompet, tabungan terkunci, dan rekap harian. Berfungsi penuh offline.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: "id",
    background_color: "#14122a",
    theme_color: "#14122a",
    icons: [
      {
        src: "/ikon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/ikon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/ikon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

export const dynamic = "force-static";
