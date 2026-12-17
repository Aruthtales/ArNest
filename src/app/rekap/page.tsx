"use client";

import { useArNest } from "@/features/keadaan";
import { KartuRekapKemarin, RekapLengkap } from "@/features/rekap";
import { JudulHalaman, Kartu } from "@/shared/komponen/Kartu";

export default function RekapPage() {
  const { siap } = useArNest();
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <JudulHalaman
        judul="Rekap"
        keterangan="Pola arus uangmu, dihitung dari catatan asli"
      />
      {siap ? (
        <>
          <KartuRekapKemarin />
          <RekapLengkap />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-redup">Memuat data lokal…</p>
        </Kartu>
      )}
    </div>
  );
}
