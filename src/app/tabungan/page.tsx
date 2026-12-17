"use client";

import { useArNest } from "@/features/keadaan";
import { AksiTabungan, RingkasanTabungan } from "@/features/tabungan";
import { JudulHalaman, Kartu } from "@/shared/komponen/Kartu";

export default function TabunganPage() {
  const { siap } = useArNest();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <JudulHalaman
        judul="Tabungan"
        keterangan="Telur di sarangmu, terkunci dan terjaga"
      />
      {siap ? (
        <>
          <RingkasanTabungan />
          <AksiTabungan />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-redup">Memuat data lokal…</p>
        </Kartu>
      )}
    </div>
  );
}
