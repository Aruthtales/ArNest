-- ArNest migrasi 000004: keterangan transfer + template catat kilat.
-- Paket harian 17-12-2026: form transfer mendapat kolom keterangan
-- opsional (mis. "Isi DANA") dan template catat kilat tersinkron
-- antar perangkat. Checklist SECURITY.md: tabel baru templates
-- mengaktifkan RLS + policy per pengguna di migrasi yang sama,
-- penanda baseline versi 4 ada di penanda-baseline.json.
-- Nominal selalu integer rupiah.

alter table public.transfers
  add column keterangan text not null default '';

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  jenis text not null check (jenis in ('masuk', 'keluar', 'jajan')),
  nominal bigint not null check (nominal > 0),
  keterangan text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
alter table public.templates enable row level security;
create policy templates_select_sendiri on public.templates
  for select using (user_id = auth.uid());
create policy templates_insert_sendiri on public.templates
  for insert with check (user_id = auth.uid());
create policy templates_update_sendiri on public.templates
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy templates_delete_sendiri on public.templates
  for delete using (user_id = auth.uid());

create index templates_user_updated_idx
  on public.templates (user_id, updated_at);
