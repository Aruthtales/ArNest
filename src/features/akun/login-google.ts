// Login Google gaya Arutha: Google Identity Services (GIS) langsung
// dari domain ArNest, ID token diverifikasi Supabase lewat
// signInWithIdToken. Layar pilih akun Google menampilkan nama
// aplikasi, bukan domain callback supabase.co seperti alur redirect.
//
// Jalur utama GIS hanya bila NEXT_PUBLIC_GOOGLE_CLIENT_ID terisi
// (Client ID publik, bukan rahasia). Kosong / GIS gagal dimuat =
// fallback alur redirect Supabase yang lama, login tidak rusak.

// Keadaan tombol login. "menyiapkan-gis" penting: selama GIS
// masih dimuat, klik TIDAK boleh jatuh ke fallback redirect —
// itulah bug yang dilaporkan Zennn (klik tepi/cepat membuka layar
// supabase.co). Redirect hanya bila client ID kosong atau GIS
// benar-benar gagal/timeout.
export type StatusGis = "menyiapkan" | "siap" | "gagal";
export type KeadaanTombolLogin = "gis" | "menyiapkan-gis" | "redirect";

export function tentukanKeadaanTombolLogin(
  clientId: string | undefined,
  statusGis: StatusGis,
): KeadaanTombolLogin {
  if (!clientId) return "redirect";
  if (statusGis === "siap") return "gis";
  if (statusGis === "menyiapkan") return "menyiapkan-gis";
  return "redirect";
}

// Batas tunggu GIS sebelum fallback redirect diizinkan. Cukup
// longgar untuk jaringan lambat, cukup singkat agar login tidak
// terkunci bila script Google tidak pernah tiba.
export const BATAS_TUNGGU_GIS_MS = 8000;

export const clientIdGoogle =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || undefined;

// Nonce pola resmi Supabase + GIS: nonce mentah dikirim ke
// Supabase, hash SHA-256-nya yang diberikan ke GIS; Supabase
// mencocokkan hash nonce mentah dengan klaim nonce di ID token.
export function buatNonce(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashNonce(nonce: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(nonce),
  );
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

interface ResponsKredensialGis {
  credential?: string;
}

interface ApiGis {
  accounts: {
    id: {
      initialize: (konfigurasi: {
        client_id: string;
        callback: (respons: ResponsKredensialGis) => void;
        nonce: string;
        ux_mode: "popup";
        auto_select: boolean;
      }) => void;
      renderButton: (
        wadah: HTMLElement,
        opsi: { type: "standard"; size: "large"; width: number },
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: ApiGis;
  }
}

let janjiMuatGis: Promise<ApiGis> | null = null;

// Script GIS dimuat malas, hanya saat kartu login tampil — Beranda
// tidak ikut terbebani. Gagal muat = janji ditolak, pemanggil
// memakai fallback redirect.
export function muatGis(): Promise<ApiGis> {
  if (window.google) return Promise.resolve(window.google);
  janjiMuatGis ??= new Promise<ApiGis>((selesai, gagal) => {
    const skrip = document.createElement("script");
    skrip.src = "https://accounts.google.com/gsi/client";
    skrip.async = true;
    skrip.onload = () =>
      window.google
        ? selesai(window.google)
        : gagal(new Error("GIS termuat tanpa API."));
    skrip.onerror = () => {
      janjiMuatGis = null;
      gagal(new Error("GIS gagal dimuat."));
    };
    document.head.appendChild(skrip);
  });
  return janjiMuatGis;
}

// Render tombol resmi GIS ke wadah transparan yang menutupi tombol
// kustom: klik pengguna langsung mengenai tombol GIS sehingga
// picker akun pasti terbuka. One Tap prompt tidak dipakai karena
// bisa ditekan browser (FedCM/cooldown) tanpa membuka apa pun.
// Mengembalikan nonce mentah untuk signInWithIdToken.
export async function pasangTombolGis(
  wadah: HTMLElement,
  clientId: string,
  padaKredensial: (idToken: string, nonceMentah: string) => void,
): Promise<void> {
  const gis = await muatGis();
  const nonceMentah = buatNonce();
  gis.accounts.id.initialize({
    client_id: clientId,
    nonce: await hashNonce(nonceMentah),
    ux_mode: "popup",
    auto_select: false,
    callback: (respons) => {
      if (respons.credential) padaKredensial(respons.credential, nonceMentah);
    },
  });
  wadah.replaceChildren();
  gis.accounts.id.renderButton(wadah, {
    type: "standard",
    size: "large",
    width: Math.max(200, Math.floor(wadah.clientWidth) || 320),
  });
}
