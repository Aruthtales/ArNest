// Ikon garis ArNest: digambar sendiri, stroke seragam 1.8,
// ujung membulat — satu bahasa visual di semua layar, tanpa
// emoji dan tanpa aset ikon berlisensi dari aplikasi lain.

export type NamaIkon =
  | "beranda"
  | "transaksi"
  | "rekap"
  | "tabungan"
  | "lainnya"
  | "tambah"
  | "cari"
  | "dompet"
  | "masuk"
  | "keluar"
  | "jajan"
  | "transfer"
  | "kunci"
  | "terbuka"
  | "unduh"
  | "unggah"
  | "bulan"
  | "matahari"
  | "sistem"
  | "sampah"
  | "pensil"
  | "tutup"
  | "centang"
  | "kalender"
  | "label"
  | "pengaturan"
  | "akun"
  | "sarang"
  | "panah-kanan"
  | "kilat";

const JALUR: Record<NamaIkon, React.ReactNode> = {
  beranda: (
    <>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6.5 10v9h11v-9" />
      <path d="M10 19v-5h4v5" />
    </>
  ),
  transaksi: (
    <>
      <path d="M6 3.5h12V21l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  rekap: (
    <>
      <path d="M4 4v16h16" />
      <path d="M8 16v-5M12 16V8M16 16v-8" />
    </>
  ),
  tabungan: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M9.5 6.2c.8-.9 1.6-1.4 2.5-1.4s1.7.5 2.5 1.4" />
      <path d="M12 10v6M9.8 12.2c.6-.7 1.4-1 2.2-1 1.2 0 2.2.7 2.2 1.7 0 2.3-4.4 1.2-4.4 3.4 0 1 1 1.7 2.2 1.7.8 0 1.6-.3 2.2-1" />
    </>
  ),
  lainnya: (
    <>
      <circle cx="5" cy="12" r="1.6" />
      <circle cx="12" cy="12" r="1.6" />
      <circle cx="19" cy="12" r="1.6" />
    </>
  ),
  tambah: <path d="M12 5v14M5 12h14" />,
  cari: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  dompet: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 16.5z" />
      <path d="M4 8.5h13.5A2.5 2.5 0 0 1 20 11v2.5a2.5 2.5 0 0 1-2.5 2.5H4" />
      <circle cx="16.4" cy="12.2" r="0.6" fill="currentColor" />
    </>
  ),
  masuk: (
    <>
      <path d="M12 19V6" />
      <path d="m6 11 6-6 6 6" />
    </>
  ),
  keluar: (
    <>
      <path d="M12 5v13" />
      <path d="m6 13 6 6 6-6" />
    </>
  ),
  jajan: (
    <>
      <path d="M6 9h12l-1.6 11H7.6z" />
      <path d="M5 9h14" />
      <path d="M13.5 9 15 3.5" />
    </>
  ),
  transfer: (
    <>
      <path d="M4 8h13" />
      <path d="m13.5 4.5 3.5 3.5-3.5 3.5" />
      <path d="M20 16H7" />
      <path d="m10.5 12.5-3.5 3.5 3.5 3.5" />
    </>
  ),
  kunci: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <circle cx="12" cy="15.2" r="1.3" />
    </>
  ),
  terbuka: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.9-.9" />
      <circle cx="12" cy="15.2" r="1.3" />
    </>
  ),
  unduh: (
    <>
      <path d="M12 4v11" />
      <path d="m6.5 10.5 5.5 5.5 5.5-5.5" />
      <path d="M4.5 20h15" />
    </>
  ),
  unggah: (
    <>
      <path d="M12 15V4" />
      <path d="m6.5 9.5 5.5-5.5 5.5 5.5" />
      <path d="M4.5 20h15" />
    </>
  ),
  bulan: <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />,
  matahari: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
    </>
  ),
  sistem: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none" />
    </>
  ),
  sampah: (
    <>
      <path d="M4.5 6.5h15" />
      <path d="M9.5 6V4.5A1.5 1.5 0 0 1 11 3h2a1.5 1.5 0 0 1 1.5 1.5V6" />
      <path d="M6.5 6.5 7.4 19a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-12.5" />
      <path d="M10 10.5v6M14 10.5v6" />
    </>
  ),
  pensil: (
    <>
      <path d="M16.8 4.2a2.1 2.1 0 0 1 3 3L8.5 18.5 4 20l1.5-4.5z" />
      <path d="m14.5 6.5 3 3" />
    </>
  ),
  tutup: <path d="m6 6 12 12M18 6 6 18" />,
  centang: <path d="m4.5 12.5 5 5 10-11" />,
  kalender: (
    <>
      <rect x="4" y="5.5" width="16" height="15" rx="2.5" />
      <path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  label: (
    <>
      <path d="M4 4h7l9 9-7 7-9-9z" />
      <circle cx="8.5" cy="8.5" r="1.4" />
    </>
  ),
  pengaturan: (
    <>
      <path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" />
      <circle cx="16" cy="7" r="2.2" />
      <circle cx="10" cy="12" r="2.2" />
      <circle cx="18" cy="17" r="2.2" />
    </>
  ),
  akun: (
    <>
      <circle cx="12" cy="8.5" r="3.8" />
      <path d="M5 20c1.2-3.4 3.8-5 7-5s5.8 1.6 7 5" />
    </>
  ),
  sarang: (
    <>
      <path d="M4 14c2.5 3.5 5.5 5.5 8 5.5S17.5 17.5 20 14" />
      <path d="M6.5 17.5c1.8 2 3.6 3 5.5 3s3.7-1 5.5-3" />
      <path d="M9 11.5a3 3.4 0 0 1 6 0c0 1.7-1.3 2.8-3 2.8s-3-1.1-3-2.8z" />
    </>
  ),
  "panah-kanan": (
    <>
      <path d="M5 12h14" />
      <path d="m13.5 6 6 6-6 6" />
    </>
  ),
  kilat: <path d="M13 2.5 5 13.5h5.5L9.5 21.5 19 10h-5.5z" />,
};

export function Ikon({
  nama,
  className = "h-5 w-5",
}: {
  nama: NamaIkon;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {JALUR[nama]}
    </svg>
  );
}

// Avatar ikon dalam lingkaran bertint warna kategori/jenis:
// penanda visual cepat saat memindai daftar transaksi.
export function AvatarIkon({
  nama,
  warna,
  className = "h-11 w-11",
}: {
  nama: NamaIkon;
  warna?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-2xl ${className}`}
      style={{
        backgroundColor: warna
          ? `color-mix(in srgb, ${warna} 18%, transparent)`
          : "var(--arnest-emas-lembut)",
        color: warna ?? "var(--arnest-emas)",
      }}
    >
      <Ikon nama={nama} className="h-5 w-5" />
    </span>
  );
}
