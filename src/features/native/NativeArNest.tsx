"use client";

import { useEffect, useRef } from "react";
import { useArNest } from "@/features/keadaan";
import { isNative } from "./platform";
import { jadwalkanNotifikasiRekap } from "./notifikasi-rekap";

// Pekerjaan khusus Android native: jadwalkan ulang notifikasi
// rekap setiap keadaan berubah (isi + jam selalu terbaru). Di web
// komponen ini tidak melakukan apa-apa.
export function NativeArNest() {
  const { keadaan, siap } = useArNest();
  const tandaTerakhir = useRef<string>("");

  useEffect(() => {
    if (!siap || !isNative()) return;
    const tanda = `${keadaan.pengaturan.jamNotifikasiRekap}|${keadaan.transaksi.length}|${keadaan.transaksi.at(-1)?.diperbaruiPada ?? ""}`;
    if (tanda === tandaTerakhir.current) return;
    tandaTerakhir.current = tanda;
    void jadwalkanNotifikasiRekap(keadaan).catch(() => {
      // Notifikasi gagal dijadwalkan tidak boleh mengganggu aplikasi.
    });
  }, [keadaan, siap]);

  return null;
}
