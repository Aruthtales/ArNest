"use client";

import { useArNest } from "@/features/keadaan";
import { AksiTabungan, RingkasanTabungan } from "@/features/tabungan";
import { Kartu } from "@/shared/komponen/Kartu";

export default function TabunganPage() {
  const { siap } = useArNest();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Tabungan</h1>
      {siap ? (
        <>
          <RingkasanTabungan />
          <AksiTabungan />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-teks/70">Memuat data lokal…</p>
        </Kartu>
      )}
    </div>
  );
}
