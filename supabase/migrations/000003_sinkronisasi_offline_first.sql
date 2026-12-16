-- ArNest migrasi 000003: sinkronisasi offline-first.
-- Keputusan 16-12-2026 malam: aplikasi wajib bisa dipakai penuh
-- tanpa internet; data lokal di perangkat adalah sumber utama,
-- Supabase hanya lapisan sinkronisasi + cadangan saat online,
-- login Google (Supabase Auth) tanpa email/password.
-- Setiap tabel yang disinkronkan mendapat updated_at (dasar
-- last-write-wins antar perangkat) dan deleted_at (tombstone:
-- penghapusan ditandai, bukan baris dihapus, supaya salinan lama
-- dari perangkat lain tidak menghidupkan data yang sudah dihapus).
-- daily_recaps tidak disinkronkan: rekap adalah turunan yang
-- dihitung lokal dari transaksi.
-- Semua tabel di bawah sudah punya RLS + policy per pengguna dari
-- migrasi 000001; migrasi ini hanya menambah kolom dan indeks,
-- jadi tidak ada tabel baru. Penanda baseline versi 3 ada di
-- penanda-baseline.json.

alter table public.profiles
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz;

alter table public.wallets
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz;

alter table public.categories
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz;

alter table public.transactions
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz;

alter table public.transfers
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz;

alter table public.savings_allocations
  add column updated_at timestamptz not null default now(),
  add column deleted_at timestamptz;

create index wallets_user_updated_idx
  on public.wallets (user_id, updated_at);
create index categories_user_updated_idx
  on public.categories (user_id, updated_at);
create index transactions_user_updated_idx
  on public.transactions (user_id, updated_at);
create index transfers_user_updated_idx
  on public.transfers (user_id, updated_at);
create index savings_allocations_user_updated_idx
  on public.savings_allocations (user_id, updated_at);
