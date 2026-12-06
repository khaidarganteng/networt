-- Jalankan di Supabase > SQL Editor
create table if not exists snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month text not null,
  cutoff_day int not null default 25,
  unique (user_id, month)
);
create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month text not null,
  kind text not null check (kind in ('asset','liability')),
  name text not null default '',
  amount numeric not null default 0,
  created_at timestamptz default now()
);
create table if not exists treasures (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  pos int not null default 1,
  title text not null default '',
  done boolean not null default false
);
alter table snapshots enable row level security;
alter table entries enable row level security;
alter table treasures enable row level security;
create policy "milik sendiri" on snapshots for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "milik sendiri" on entries   for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "milik sendiri" on treasures for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
