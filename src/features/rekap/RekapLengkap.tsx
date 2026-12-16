"use client";

import { useMemo, useState } from "react";
import {
  deretPengeluaranHarian,
  geserTanggal,
  hitungPengeluaranPerKategori,
  hitungRekapRentang,
  pengeluaranPerTanggalBulan,
  tanggalJakarta,
} from "@/domain/rekap";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { Kartu } from "@/shared/komponen/Kartu";

type Periode = "harian" | "mingguan" | "bulanan";

const PILIHAN_PERIODE: { nilai: Periode; label: string }[] = [
  { nilai: "harian", label: "Harian" },
  { nilai: "mingguan", label: "Mingguan" },
  { nilai: "bulanan", label: "Bulanan" },
];

const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Rekap hidup dari data nyata: ringkasan periode, grafik batang
// 7 hari (hari terbesar disorot emas, ala referensi kerangka),
// kategori berpersentase, dan kalender heatmap bulan berjalan.
export function RekapLengkap() {
  const { keadaan } = useArNest();
  const [periode, setPeriode] = useState<Periode>("harian");
  const sekarang = useMemo(() => new Date(), []);
  const hariIni = tanggalJakarta(sekarang);
  const bulanIni = hariIni.slice(0, 7);

  const rentang = useMemo(() => {
    if (periode === "harian") return { mulai: hariIni, selesai: hariIni };
    if (periode === "mingguan")
      return { mulai: geserTanggal(hariIni, -6), selesai: hariIni };
    return { mulai: `${bulanIni}-01`, selesai: hariIni };
  }, [periode, hariIni, bulanIni]);

  const ringkasan = hitungRekapRentang(
    keadaan.transaksi,
    rentang.mulai,
    rentang.selesai,
  );
  const perKategori = hitungPengeluaranPerKategori(
    keadaan.transaksi,
    rentang.mulai,
    rentang.selesai,
  );
  const deret = deretPengeluaranHarian(keadaan.transaksi, sekarang, 7);
  const terbesar = Math.max(0, ...deret.map((item) => item.total));
  const heatmap = pengeluaranPerTanggalBulan(keadaan.transaksi, bulanIni);
  const heatmapTerbesar = Math.max(0, ...heatmap.values());
  const kategoriById = new Map(
    keadaan.kategori.map((item) => [item.id, item]),
  );

  const [tahunBulan, bulanAngka] = bulanIni.split("-").map(Number);
  const jumlahHariBulan = new Date(
    Date.UTC(tahunBulan, bulanAngka, 0),
  ).getUTCDate();
  const geserAwalBulan = new Date(
    Date.UTC(tahunBulan, bulanAngka - 1, 1),
  ).getUTCDay();

  return (
    <div className="space-y-4">
      <div
        role="radiogroup"
        aria-label="Periode rekap"
        className="grid grid-cols-3 gap-1 rounded-full border border-garis p-1"
      >
        {PILIHAN_PERIODE.map((pilihan) => (
          <button
            key={pilihan.nilai}
            type="button"
            role="radio"
            aria-checked={periode === pilihan.nilai}
            onClick={() => setPeriode(pilihan.nilai)}
            className={`rounded-full px-2 py-2 text-sm ${
              periode === pilihan.nilai
                ? "bg-emas font-semibold text-kanvas"
                : "text-teks/70"
            }`}
          >
            {pilihan.label}
          </button>
        ))}
      </div>

      <Kartu
        judul={`Ringkasan ${periode} (${rentang.mulai} s.d. ${rentang.selesai})`}
      >
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div>
            <dt className="text-xs text-teks/60">Masuk</dt>
            <dd className="font-semibold">{tampilRupiah(ringkasan.totalMasuk)}</dd>
          </div>
          <div>
            <dt className="text-xs text-teks/60">Keluar</dt>
            <dd className="font-semibold">{tampilRupiah(ringkasan.totalKeluar)}</dd>
          </div>
          <div>
            <dt className="text-xs text-teks/60">Jajan</dt>
            <dd className="font-semibold">{tampilRupiah(ringkasan.totalJajan)}</dd>
          </div>
        </dl>
        <p className="pt-2 text-center text-xs text-teks/60">
          {ringkasan.jumlahTransaksi} transaksi · transfer antar dompet tidak
          dihitung
        </p>
      </Kartu>

      <Kartu judul="Pengeluaran 7 hari terakhir">
        <div className="flex h-36 items-end gap-2" aria-hidden>
          {deret.map((item) => {
            const tinggi =
              terbesar === 0 ? 4 : Math.max(4, (item.total / terbesar) * 100);
            const disorot = item.total === terbesar && terbesar > 0;
            return (
              <div
                key={item.tanggal}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className="text-[10px] text-teks/60">
                  {item.total > 0 ? `${Math.round(item.total / 1000)}rb` : ""}
                </span>
                <div
                  className={`w-full rounded-t-lg ${
                    disorot ? "bg-emas" : "bg-teks/25"
                  }`}
                  style={{ height: `${tinggi}%` }}
                />
                <span className="text-[10px] text-teks/60">
                  {
                    NAMA_HARI[
                      new Date(`${item.tanggal}T12:00:00+07:00`).getDay()
                    ]
                  }
                </span>
              </div>
            );
          })}
        </div>
      </Kartu>

      <Kartu judul="Pengeluaran per kategori">
        {perKategori.length === 0 ? (
          <p className="text-sm text-teks/70">
            Belum ada pengeluaran pada periode ini.
          </p>
        ) : (
          <ul className="space-y-3">
            {perKategori.map((item) => {
              const kategori = item.kategoriId
                ? kategoriById.get(item.kategoriId)
                : undefined;
              return (
                <li key={item.kategoriId ?? "tanpa-kategori"}>
                  <div className="flex justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: kategori?.warna ?? "#a8a29a",
                        }}
                      />
                      {kategori?.nama ?? "Tanpa kategori"}
                    </span>
                    <span>
                      {tampilRupiah(item.total)} · {item.persen}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-teks/10">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.persen}%`,
                        backgroundColor: kategori?.warna ?? "#a8a29a",
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Kartu>

      <Kartu judul={`Kalender pengeluaran ${bulanIni}`}>
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-teks/60">
          {NAMA_HARI.map((hari) => (
            <span key={hari}>{hari}</span>
          ))}
          {Array.from({ length: geserAwalBulan }, (_, indeks) => (
            <span key={`kosong-${indeks}`} />
          ))}
          {Array.from({ length: jumlahHariBulan }, (_, indeks) => {
            const tanggal = `${bulanIni}-${String(indeks + 1).padStart(2, "0")}`;
            const total = heatmap.get(tanggal) ?? 0;
            const intensitas =
              heatmapTerbesar === 0 ? 0 : total / heatmapTerbesar;
            return (
              <span
                key={tanggal}
                title={`${tanggal}: ${tampilRupiah(total)}`}
                className={`rounded-lg py-1.5 text-xs ${
                  tanggal === hariIni ? "ring-1 ring-emas" : ""
                }`}
                style={{
                  backgroundColor:
                    intensitas === 0
                      ? "transparent"
                      : `rgb(198 164 99 / ${0.15 + intensitas * 0.65})`,
                }}
              >
                {indeks + 1}
              </span>
            );
          })}
        </div>
        <p className="pt-2 text-xs text-teks/60">
          Makin emas, makin besar pengeluaran hari itu.
        </p>
      </Kartu>
    </div>
  );
}
