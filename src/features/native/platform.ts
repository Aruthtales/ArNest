import { Capacitor } from "@capacitor/core";

// Satu pintu deteksi platform: web tetap GIS, Android native memakai
// plugin login Google native (GIS tidak jalan di WebView).
export function isNative(): boolean {
  return Capacitor.isNativePlatform();
}
