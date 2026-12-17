import { ImageResponse } from "next/og";

// Ikon PNG ArNest untuk manifest PWA, digenerate dari logo yang
// sama dengan public/logo.svg (monogram N-sarang, telur emas,
// indigo) supaya repo tidak menyimpan aset biner.
export function responsIkonPng(ukuran: number): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#14122a",
        }}
      >
        <svg viewBox="0 0 512 512" width={ukuran} height={ukuran}>
          <path fill="#f4efe4" d="M108 96h54v320h-54z" />
          <path fill="#f4efe4" d="M354 96h54v174l-54 32z" />
          <path fill="#f4efe4" d="M108 96h54l178 196-58 44z" />
          <path
            fill="none"
            stroke="#f4efe4"
            strokeWidth="42"
            strokeLinecap="round"
            d="M278 302 C342 342 402 362 392 404 C382 450 298 464 246 432 C202 405 194 356 224 324"
          />
          <path
            fill="none"
            stroke="#f4efe4"
            strokeWidth="26"
            strokeLinecap="round"
            d="M250 384 C284 412 344 412 370 384"
          />
          <path
            fill="#c6a463"
            transform="rotate(-8 318 352)"
            d="M284 366a34 34 0 0 1 68 0z"
          />
        </svg>
      </div>
    ),
    { width: ukuran, height: ukuran },
  );
}
