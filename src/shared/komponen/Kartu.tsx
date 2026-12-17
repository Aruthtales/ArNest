import type { ReactNode } from "react";
import { AvatarIkon, type NamaIkon } from "./Ikon";

// Panel kaca shining ala Arutha (kelas .kartu-kaca di globals.css).
// Kepala kartu: ikon kecil + judul + keterangan, aksi opsional di
// kanan — hierarki sama di semua layar supaya tidak terasa acak.
export function Kartu({
  judul,
  keterangan,
  ikon,
  aksi,
  hero = false,
  className = "",
  children,
}: {
  judul?: string;
  keterangan?: string;
  ikon?: NamaIkon;
  aksi?: ReactNode;
  hero?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`kartu-kaca rounded-[1.75rem] p-5 sm:p-6 ${hero ? "panel-hero" : ""} ${className}`}
    >
      {judul ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {ikon ? <AvatarIkon nama={ikon} className="h-10 w-10" /> : null}
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold leading-snug tracking-tight">
                {judul}
              </h2>
              {keterangan ? (
                <p className="text-xs leading-snug text-redup">{keterangan}</p>
              ) : null}
            </div>
          </div>
          {aksi}
        </div>
      ) : null}
      {children}
    </section>
  );
}

// Kepala halaman: judul besar + subjudul tenang, sama di 5 tab.
export function JudulHalaman({
  judul,
  keterangan,
  aksi,
}: {
  judul: string;
  keterangan?: string;
  aksi?: ReactNode;
}) {
  return (
    <header className="naik-lembut flex items-end justify-between gap-4 px-1 pt-2">
      <div className="min-w-0">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight">
          {judul}
        </h1>
        {keterangan ? (
          <p className="pt-0.5 text-sm text-redup">{keterangan}</p>
        ) : null}
      </div>
      {aksi}
    </header>
  );
}

// Keadaan kosong yang hangat: ikon sarang + kalimat + ajakan,
// bukan teks hambar di kartu kosong.
export function KeadaanKosong({
  judul,
  keterangan,
  aksi,
}: {
  judul: string;
  keterangan: string;
  aksi?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <AvatarIkon nama="sarang" className="h-14 w-14" />
      <p className="pt-4 font-semibold">{judul}</p>
      <p className="max-w-xs pt-1 text-sm leading-relaxed text-redup">
        {keterangan}
      </p>
      {aksi ? <div className="pt-4">{aksi}</div> : null}
    </div>
  );
}
