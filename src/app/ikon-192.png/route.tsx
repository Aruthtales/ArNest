import { responsIkonPng } from "@/shared/ikon-png";

export function GET() {
  return responsIkonPng(192);
}

// Statis: perlu untuk ekspor native (APK) dan memang tidak berubah.
export const dynamic = "force-static";
