import { SocialLogin } from "@capgo/capacitor-social-login";
import { buatNonce, clientIdGoogle, hashNonce } from "@/features/akun";

// Login Google native Android (Credential Manager lewat plugin
// Capgo): menghasilkan ID token yang diverifikasi Supabase lewat
// signInWithIdToken, sama seperti jalur GIS web. webClientId adalah
// klien OAuth Web yang sudah ada; klien OAuth Android (package +
// SHA-1 keystore) harus didaftarkan di Google Cloud agar Google
// mengizinkan aplikasi ini meminta token untuk webClientId itu.
let sudahInisialisasi = false;

export async function masukGoogleNative(
  padaToken: (idToken: string, nonceMentah: string) => Promise<void>,
): Promise<void> {
  if (!clientIdGoogle) {
    throw new Error("Client ID Google belum terkonfigurasi di build ini.");
  }
  if (!sudahInisialisasi) {
    await SocialLogin.initialize({
      google: {
        webClientId: clientIdGoogle,
        mode: "online",
        // Hanya ID token yang dibutuhkan; melewati authorize()
        // menghindari hang yang diketahui di BridgeActivity standar.
        skipAuthOnlyAuthorizationAfterSignIn: true,
      },
    });
    sudahInisialisasi = true;
  }
  const nonceMentah = buatNonce();
  const hasil = await SocialLogin.login({
    provider: "google",
    options: { nonce: await hashNonce(nonceMentah) },
  });
  const idToken = "idToken" in hasil.result ? hasil.result.idToken : null;
  if (!idToken) {
    throw new Error("Google tidak mengembalikan ID token.");
  }
  await padaToken(idToken, nonceMentah);
}

export async function keluarGoogleNative(): Promise<void> {
  try {
    await SocialLogin.logout({ provider: "google" });
  } catch {
    // Sesi Supabase tetap yang utama; kegagalan logout plugin tidak
    // boleh mengunci pengguna di dalam aplikasi.
  }
}
