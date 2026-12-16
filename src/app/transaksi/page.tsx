"use client";

import { useState } from "react";
import { TransferDompet } from "@/features/dompet";
import { useArNest } from "@/features/keadaan";
import { DaftarTransaksi, FormTransaksi } from "@/features/transaksi";
import { Kartu } from "@/shared/komponen/Kartu";
import { TombolUtama } from "@/shared/komponen/formulir";

export default function TransaksiPage() {
  const { siap } = useArNest();
  const [formTerbuka, setFormTerbuka] = useState(false);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Transaksi</h1>
      {siap ? (
        <>
          <TombolUtama onClick={() => setFormTerbuka(true)}>
            + Catat transaksi
          </TombolUtama>
          <DaftarTransaksi />
          <TransferDompet />
        </>
      ) : (
        <Kartu>
          <p className="text-sm text-teks/70">Memuat data lokal…</p>
        </Kartu>
      )}
      {formTerbuka ? (
        <FormTransaksi onTutup={() => setFormTerbuka(false)} />
      ) : null}
    </div>
  );
}
