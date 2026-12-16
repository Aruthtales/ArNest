-- ArNest migrasi 000001: skema inti.
-- Keputusan 16-12-2026: pribadi dulu, skema siap publik — setiap
-- tabel punya user_id + RLS per pengguna sejak migrasi pertama.
-- Checklist SECURITY.md: RLS aktif di migrasi yang sama dengan
-- pembuatan tabel, policy eksplisit, penanda baseline versi 1 ada
-- di penanda-baseline.json. Nominal selalu integer rupiah.
-- saldo_awal null berarti belum diisi, bukan Rp0 yang pasti.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  jam_notifikasi_rekap time not null default '06:00',
  batas_jajan_override bigint check (batas_jajan_override is null or batas_jajan_override >= 0),
  created_at timestamptz not null default now(),
  check (id = user_id)
);
alter table public.profiles enable row level security;
create policy profiles_select_sendiri on public.profiles
  for select using (user_id = auth.uid());
create policy profiles_insert_sendiri on public.profiles
  for insert with check (user_id = auth.uid());
create policy profiles_update_sendiri on public.profiles
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy profiles_delete_sendiri on public.profiles
  for delete using (user_id = auth.uid());

create table public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nama text not null check (length(trim(nama)) > 0),
  saldo_awal bigint,
  urutan integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.wallets enable row level security;
create policy wallets_select_sendiri on public.wallets
  for select using (user_id = auth.uid());
create policy wallets_insert_sendiri on public.wallets
  for insert with check (user_id = auth.uid());
create policy wallets_update_sendiri on public.wallets
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy wallets_delete_sendiri on public.wallets
  for delete using (user_id = auth.uid());

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nama text not null check (length(trim(nama)) > 0),
  jenis text not null check (jenis in ('masuk', 'keluar', 'jajan')),
  warna text,
  created_at timestamptz not null default now()
);
alter table public.categories enable row level security;
create policy categories_select_sendiri on public.categories
  for select using (user_id = auth.uid());
create policy categories_insert_sendiri on public.categories
  for insert with check (user_id = auth.uid());
create policy categories_update_sendiri on public.categories
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy categories_delete_sendiri on public.categories
  for delete using (user_id = auth.uid());

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  category_id uuid references public.categories (id) on delete set null,
  jenis text not null check (jenis in ('masuk', 'keluar', 'jajan')),
  nominal bigint not null check (nominal > 0),
  keterangan text not null default '',
  terjadi_pada timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.transactions enable row level security;
create policy transactions_select_sendiri on public.transactions
  for select using (user_id = auth.uid());
create policy transactions_insert_sendiri on public.transactions
  for insert with check (user_id = auth.uid());
create policy transactions_update_sendiri on public.transactions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy transactions_delete_sendiri on public.transactions
  for delete using (user_id = auth.uid());

create table public.transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  wallet_asal_id uuid not null references public.wallets (id) on delete restrict,
  wallet_tujuan_id uuid not null references public.wallets (id) on delete restrict,
  nominal bigint not null check (nominal > 0),
  terjadi_pada timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (wallet_asal_id <> wallet_tujuan_id)
);
alter table public.transfers enable row level security;
create policy transfers_select_sendiri on public.transfers
  for select using (user_id = auth.uid());
create policy transfers_insert_sendiri on public.transfers
  for insert with check (user_id = auth.uid());
create policy transfers_update_sendiri on public.transfers
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy transfers_delete_sendiri on public.transfers
  for delete using (user_id = auth.uid());

create table public.savings_allocations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  wallet_id uuid not null references public.wallets (id) on delete restrict,
  arah text not null check (arah in ('setor', 'tarik')),
  nominal bigint not null check (nominal > 0),
  terjadi_pada timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.savings_allocations enable row level security;
create policy savings_allocations_select_sendiri on public.savings_allocations
  for select using (user_id = auth.uid());
create policy savings_allocations_insert_sendiri on public.savings_allocations
  for insert with check (user_id = auth.uid());
create policy savings_allocations_update_sendiri on public.savings_allocations
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy savings_allocations_delete_sendiri on public.savings_allocations
  for delete using (user_id = auth.uid());

create table public.daily_recaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tanggal date not null,
  total_masuk bigint not null default 0 check (total_masuk >= 0),
  total_keluar bigint not null default 0 check (total_keluar >= 0),
  total_jajan bigint not null default 0 check (total_jajan >= 0),
  diperbarui boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, tanggal)
);
alter table public.daily_recaps enable row level security;
create policy daily_recaps_select_sendiri on public.daily_recaps
  for select using (user_id = auth.uid());
create policy daily_recaps_insert_sendiri on public.daily_recaps
  for insert with check (user_id = auth.uid());
create policy daily_recaps_update_sendiri on public.daily_recaps
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy daily_recaps_delete_sendiri on public.daily_recaps
  for delete using (user_id = auth.uid());

create index wallets_user_id_idx on public.wallets (user_id);
create index categories_user_id_idx on public.categories (user_id);
create index transactions_user_id_terjadi_idx on public.transactions (user_id, terjadi_pada desc);
create index transfers_user_id_idx on public.transfers (user_id);
create index savings_allocations_user_id_idx on public.savings_allocations (user_id);
create index daily_recaps_user_id_tanggal_idx on public.daily_recaps (user_id, tanggal desc);
