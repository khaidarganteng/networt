-- Jalankan sekali di Supabase > SQL Editor (tambahan untuk tab Perusahaan)
create table if not exists biz_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  month text not null,
  kind text not null check (kind in ('revenue','cogs','opex','tax','cash_in','cash_out')),
  name text not null default '',
  amount numeric not null default 0,
  created_at timestamptz default now()
);
alter table biz_entries enable row level security;
create policy "milik sendiri" on biz_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
