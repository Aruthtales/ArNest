import type { ReactNode } from "react";

// Panel matte glass ala Arutha: transparan, blur halus, tanpa glow.
export function Kartu({
  judul,
  children,
}: {
  judul?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
      {judul ? (
        <h2 className="mb-2 text-sm font-medium tracking-wide text-emas">
          {judul}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
