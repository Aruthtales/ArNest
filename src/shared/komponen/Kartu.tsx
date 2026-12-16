import type { ReactNode } from "react";

// Panel kaca shining ala Arutha (kelas .kartu-kaca di globals.css):
// kilau diagonal ivory tipis, tepi terang halus, tanpa glow neon.
export function Kartu({
  judul,
  children,
}: {
  judul?: string;
  children: ReactNode;
}) {
  return (
    <section className="kartu-kaca rounded-2xl p-4">
      {judul ? (
        <h2 className="mb-2 text-sm font-medium tracking-wide text-emas">
          {judul}
        </h2>
      ) : null}
      {children}
    </section>
  );
}
