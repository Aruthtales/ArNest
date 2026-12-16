"use client";

import { useArNest } from "@/features/keadaan";
import { KartuRekapKemarin, RekapLengkap } from "@/features/rekap";
import { Kartu } from "@/shared/komponen/Kartu";

export default function RekapPage() {
  const { siap } = useArNest();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Rekap</h1>
      {siap ? (
        <>
          <KartuRekapKemarin />
          <RekapLengkap />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-teks/70">Memuat data lokal…</p>
        </Kartu>
      )}
    </div>
  );
}
