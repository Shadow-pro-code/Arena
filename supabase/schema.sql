-- Run this script once in your Supabase Dashboard -> SQL Editor
-- Enforces strict Row Level Security (RLS) so each signed-in account can only read/write its own save.

create table if not exists public.game_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  player_name text not null default 'بطل',
  profile_data jsonb not null,
  chat_history jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.game_saves enable row level security;

drop policy if exists "Users read own game_saves" on public.game_saves;
create policy "Users read own game_saves"
  on public.game_saves
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own game_saves" on public.game_saves;
create policy "Users insert own game_saves"
  on public.game_saves
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own game_saves" on public.game_saves;
create policy "Users update own game_saves"
  on public.game_saves
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Optional Cloud Leaderboard (replaces server.ts /api/leaderboard on static hosts like Itch.io)
create table if not exists public.leaderboard (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  rating integer not null check (rating between 800 and 4000),
  wins integer not null default 0 check (wins between 0 and 100000),
  weapon_id text not null default 'vanguard_sword',
  rank_title text not null default 'البرونزي',
  updated_at timestamptz not null default now()
);

alter table public.leaderboard enable row level security;

drop policy if exists "Anyone can view leaderboard" on public.leaderboard;
create policy "Anyone can view leaderboard"
  on public.leaderboard
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Users insert own leaderboard row" on public.leaderboard;
create policy "Users insert own leaderboard row"
  on public.leaderboard
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own leaderboard row" on public.leaderboard;
create policy "Users update own leaderboard row"
  on public.leaderboard
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
