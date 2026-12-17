// Service worker ArNest: aplikasi terbuka dan berfungsi penuh
// tanpa internet setelah kunjungan pertama (data memang lokal).
//
// Strategi:
// - Navigasi halaman: network-first, jatuh ke cache saat offline,
//   terakhir ke Beranda tercache.
// - Aset statis Next.js (/_next/static) + ikon/logo: cache-first
//   (nama berkasnya ber-hash, aman).
// - Hanya GET same-origin. Respons Supabase/Google/auth TIDAK
//   pernah di-cache: permintaan lintas origin dibiarkan lewat.
// - Versi cache naik = cache lama dibuang saat aktivasi. Service
//   worker baru menunggu sampai pengguna menekan "Muat ulang" pada
//   pemberitahuan versi baru (pesan SKIP_WAITING), jadi pengguna
//   tidak terkunci di versi lama dan tidak terputus di tengah jalan.

const VERSI_CACHE = "arnest-v1";
const CACHE_HALAMAN = `${VERSI_CACHE}-halaman`;
const CACHE_ASET = `${VERSI_CACHE}-aset`;
const HALAMAN_AWAL = ["/", "/transaksi", "/rekap", "/tabungan", "/lainnya"];

self.addEventListener("install", (peristiwa) => {
  peristiwa.waitUntil(
    caches
      .open(CACHE_HALAMAN)
      .then((cache) => cache.addAll(HALAMAN_AWAL))
      .catch(() => undefined),
  );
});

self.addEventListener("activate", (peristiwa) => {
  peristiwa.waitUntil(
    caches
      .keys()
      .then((kunci) =>
        Promise.all(
          kunci
            .filter((nama) => !nama.startsWith(VERSI_CACHE))
            .map((nama) => caches.delete(nama)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (peristiwa) => {
  if (peristiwa.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function isAsetStatis(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/logo.svg" ||
    url.pathname === "/ikon-192.png" ||
    url.pathname === "/ikon-512.png" ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/favicon.ico"
  );
}

self.addEventListener("fetch", (peristiwa) => {
  const permintaan = peristiwa.request;
  if (permintaan.method !== "GET") return;
  const url = new URL(permintaan.url);
  // Lintas origin (Supabase, Google) tidak disentuh sama sekali.
  if (url.origin !== self.location.origin) return;

  if (permintaan.mode === "navigate") {
    peristiwa.respondWith(
      fetch(permintaan)
        .then((respons) => {
          const salinan = respons.clone();
          caches
            .open(CACHE_HALAMAN)
            .then((cache) => cache.put(permintaan, salinan))
            .catch(() => undefined);
          return respons;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_HALAMAN);
          return (
            (await cache.match(permintaan)) ||
            (await cache.match("/")) ||
            Response.error()
          );
        }),
    );
    return;
  }

  if (isAsetStatis(url)) {
    peristiwa.respondWith(
      caches.open(CACHE_ASET).then(async (cache) => {
        const tercache = await cache.match(permintaan);
        if (tercache) return tercache;
        const respons = await fetch(permintaan);
        if (respons.ok) cache.put(permintaan, respons.clone());
        return respons;
      }),
    );
  }
  // Permintaan same-origin lain (RSC, API lokal) lewat jaringan
  // apa adanya; saat offline halaman tercache tetap tampil dan
  // data lokal bekerja.
});
