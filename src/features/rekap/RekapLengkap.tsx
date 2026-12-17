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
import type { JenisTransaksi } from "@/domain/tipe";
import { useArNest } from "@/features/keadaan";
import { tampilRupiah } from "@/shared/format-rupiah";
import { AvatarIkon, type NamaIkon } from "@/shared/komponen/Ikon";
import { Kartu, KeadaanKosong } from "@/shared/komponen/Kartu";
import { PilihanSegmen } from "@/shared/komponen/formulir";

type Periode = "harian" | "mingguan" | "bulanan";

const PILIHAN_PERIODE: { nilai: Periode; label: string }[] = [
  { nilai: "harian", label: "Harian" },
  { nilai: "mingguan", label: "Mingguan" },
  { nilai: "bulanan", label: "Bulanan" },
];

const NAMA_HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const BARIS_RINGKASAN: {
  jenis: JenisTransaksi;
  label: string;
  ikon: NamaIkon;
  kelas: string;
}[] = [
  { jenis: "masuk", label: "Masuk", ikon: "masuk", kelas: "text-masuk" },
  { jenis: "keluar", label: "Keluar", ikon: "keluar", kelas: "text-keluar" },
  { jenis: "jajan", label: "Jajan", ikon: "jajan", kelas: "text-jajan" },
];

function labelRentang(mulai: string, selesai: string): string {
  const format = (tanggal: string) =>
    new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      timeZone: "Asia/Jakarta",
    }).format(new Date(`${tanggal}T12:00:00+07:00`));
  return mulai === selesai
    ? format(mulai)
    : `${format(mulai)} – ${format(selesai)}`;
}

// Rekap hidup dari data nyata: ringkasan periode, grafik batang
// 7 hari dengan garis bantu, kategori berpersentase, dan kalender
// heatmap bulan berjalan. Satu aksen emas untuk sorotan.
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
  const nominal: Record<JenisTransaksi, number> = {
    masuk: ringkasan.totalMasuk,
    keluar: ringkasan.totalKeluar,
    jajan: ringkasan.totalJajan,
  };
  const neto =
    ringkasan.totalMasuk - ringkasan.totalKeluar - ringkasan.totalJajan;

  const [tahunBulan, bulanAngka] = bulanIni.split("-").map(Number);
  const jumlahHariBulan = new Date(
    Date.UTC(tahunBulan, bulanAngka, 0),
  ).getUTCDate();
  const geserAwalBulan = new Date(
    Date.UTC(tahunBulan, bulanAngka - 1, 1),
  ).getUTCDay();
  const namaBulan = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(sekarang);

  return (
    <div className="space-y-5">
      <PilihanSegmen
        label="Periode rekap"
        pilihan={PILIHAN_PERIODE}
        nilai={periode}
        onPilih={setPeriode}
      />

      <Kartu
        judul={`Ringkasan ${periode}`}
        keterangan={`${labelRentang(rentang.mulai, rentang.selesai)} · ${ringkasan.jumlahTransaksi} transaksi`}
        ikon="rekap"
      >
        <dl className="grid grid-cols-3 gap-3">
          {BARIS_RINGKASAN.map((baris) => (
            <div
              key={baris.jenis}
              className="min-w-0 rounded-3xl border border-garis bg-kanvas/30 p-3 sm:p-3.5"
            >
              <dt className="flex items-center gap-1.5 text-xs text-redup">
                <span className={baris.kelas}>
                  <AvatarIkon nama={baris.ikon} className="h-7 w-7 rounded-lg" />
                </span>
                {baris.label}
              </dt>
              <dd className="truncate pt-2 text-[15px] font-bold tracking-tight sm:text-base">
                {tampilRupiah(nominal[baris.jenis])}
              </dd>
            </div>
          ))}
        </dl>
        <p className="pt-4 text-sm text-redup">
          Arus bersih periode ini{" "}
          <span
            className={`font-bold ${neto >= 0 ? "text-masuk" : "text-keluar"}`}
          >
            {neto >= 0 ? "+" : "−"}
            {tampilRupiah(Math.abs(neto))}
          </span>{" "}
          · transfer antar dompet tidak dihitung.
        </p>
      </Kartu>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Kartu
          judul="Pengeluaran 7 hari terakhir"
          keterangan={
            terbesar > 0
              ? `Terbesar ${tampilRupiah(terbesar)} dalam sehari`
              : "Belum ada pengeluaran minggu ini"
          }
          ikon="rekap"
        >
          <div
            className="relative flex h-44 items-end gap-2.5 sm:gap-3"
            role="img"
            aria-label={`Grafik pengeluaran 7 hari, terbesar ${tampilRupiah(terbesar)}`}
          >
            {[0.25, 0.5, 0.75].map((garis) => (
              <span
                key={garis}
                aria-hidden="true"
                className="absolute inset-x-0 border-t border-dashed border-garis/70"
                style={{ bottom: `${garis * 100}%` }}
              />
            ))}
            {deret.map((item) => {
              const tinggi =
                terbesar === 0
                  ? 3
                  : Math.max(3, (item.total / terbesar) * 82);
              const disorot = item.total === terbesar && terbesar > 0;
              const hariIniBar = item.tanggal === hariIni;
              return (
                <div
                  key={item.tanggal}
                  className="relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  title={`${item.tanggal}: ${tampilRupiah(item.total)}`}
                >
                  <span
                    className={`text-[10px] font-medium ${
                      disorot ? "text-emas" : "text-redup"
                    }`}
                  >
                    {item.total > 0
                      ? `${Math.round(item.total / 1000)}rb`
                      : ""}
                  </span>
                  <div
                    className={`w-full max-w-10 rounded-t-xl transition-[height] duration-500 ${
                      disorot
                        ? "bg-emas"
                        : hariIniBar
                          ? "bg-teks/45"
                          : "bg-teks/20"
                    }`}
                    style={{ height: `${tinggi}%` }}
                  />
                  <span
                    className={`text-[11px] ${
                      hariIniBar ? "font-bold text-emas" : "text-redup"
                    }`}
                  >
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

        <Kartu
          judul="Pengeluaran per kategori"
          keterangan={`Periode ${periode}`}
          ikon="label"
        >
          {perKategori.length === 0 ? (
            <KeadaanKosong
              judul="Belum ada pengeluaran"
              keterangan="Kategori pengeluaranmu akan muncul di sini setelah ada catatan keluar atau jajan."
            />
          ) : (
            <ul className="space-y-4">
              {perKategori.map((item) => {
                const kategori = item.kategoriId
                  ? kategoriById.get(item.kategoriId)
                  : undefined;
                return (
                  <li key={item.kategoriId ?? "tanpa-kategori"}>
                    <div className="flex items-center gap-3">
                      <AvatarIkon
                        nama="label"
                        warna={kategori?.warna ?? "#a8a29a"}
                        className="h-10 w-10"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="truncate font-medium">
                            {kategori?.nama ?? "Tanpa kategori"}
                          </span>
                          <span className="shrink-0 font-semibold">
                            {tampilRupiah(item.total)}
                            <span className="pl-1.5 text-xs font-normal text-redup">
                              {item.persen}%
                            </span>
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-teks/10">
                          <div
                            className="h-full rounded-full transition-[width] duration-500"
                            style={{
                              width: `${item.persen}%`,
                              backgroundColor: kategori?.warna ?? "#a8a29a",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Kartu>
      </div>

      <Kartu
        judul={`Kalender pengeluaran`}
        keterangan={namaBulan}
        ikon="kalender"
      >
        <div className="mx-auto max-w-md">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {NAMA_HARI.map((hari) => (
              <span key={hari} className="pb-1 text-[11px] font-medium text-redup">
                {hari}
              </span>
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
                  className={`flex aspect-square items-center justify-center rounded-xl text-[13px] ${
                    tanggal === hariIni
                      ? "font-bold ring-2 ring-emas"
                      : intensitas > 0.55
                        ? "font-semibold text-kanvas"
                        : ""
                  }`}
                  style={{
                    backgroundColor:
                      intensitas === 0
                        ? "rgb(127 127 127 / 0.07)"
                        : `rgb(198 164 99 / ${0.18 + intensitas * 0.72})`,
                  }}
                >
                  {indeks + 1}
                </span>
              );
            })}
          </div>
          <div className="flex items-center justify-between pt-4 text-[11px] text-redup">
            <span>Sedikit</span>
            <span className="flex gap-1" aria-hidden="true">
              {[0.15, 0.35, 0.55, 0.8, 1].map((tingkat) => (
                <span
                  key={tingkat}
                  className="h-2.5 w-6 rounded-full"
                  style={{
                    backgroundColor: `rgb(198 164 99 / ${0.18 + tingkat * 0.72})`,
                  }}
                />
              ))}
            </span>
            <span>Banyak</span>
          </div>
        </div>
      </Kartu>
    </div>
  );
}
