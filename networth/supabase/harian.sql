-- Jalankan sekali di Supabase > SQL Editor (tambahan untuk Target Harian)
create table if not exists daily_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  goal_id uuid not null references treasures on delete cascade,
  day text not null,
  unique (goal_id, day)
);
alter table daily_checks enable row level security;
create policy "milik sendiri" on daily_checks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
