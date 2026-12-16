-- ArNest migrasi 000002: pengaturan batas jajan dan mode tampilan.
-- Keputusan 16-12-2026: batas jajan otomatis memakai sisa hari
-- sampai tanggal pemasukan berikutnya; kosong/lewat berarti
-- fallback 30 hari dengan label jujur di UI. Mode tampilan
-- gelap/terang/sistem, bawaan gelap (tema Arutha).
-- Tabel profiles sudah punya RLS + policy per pengguna dari
-- migrasi 000001; migrasi ini hanya menambah kolom, jadi tidak
-- ada tabel baru. Penanda baseline versi 2 ada di
-- penanda-baseline.json.

alter table public.profiles
  add column tanggal_pemasukan_berikutnya date,
  add column mode_tampilan text not null default 'gelap'
    check (mode_tampilan in ('gelap', 'terang', 'sistem'));
