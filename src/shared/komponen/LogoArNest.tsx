// Logo ArNest (pilihan Zennn 2026-12-16, konsep ketiga):
// monogram N ivory, diagonalnya melengkung menjadi sarang
// berisi telur emas redup. Digambar ulang sebagai vektor
// bersih dari konsep terpilih; warna mengikuti token mode
// tampilan supaya terbaca di gelap maupun terang.
// Sumber statis: public/logo.svg.
export function LogoArNest({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" role="img" aria-label="Logo ArNest" className={className}>
  <path fill="var(--arnest-teks)" d="M108 96h54v320h-54z"/>
  <path fill="var(--arnest-teks)" d="M354 96h54v174l-54 32z"/>
  <path fill="var(--arnest-teks)" d="M108 96h54l178 196-58 44z"/>
  <path fill="none" stroke="var(--arnest-teks)" stroke-width="42" stroke-linecap="round" d="M278 302 C342 342 402 362 392 404 C382 450 298 464 246 432 C202 405 194 356 224 324"/>
  <path fill="none" stroke="var(--arnest-teks)" stroke-width="26" stroke-linecap="round" d="M250 384 C284 412 344 412 370 384"/>
  <path fill="var(--arnest-emas)" transform="rotate(-8 318 352)" d="M284 366a34 34 0 0 1 68 0z"/>
    </svg>
  );
}
