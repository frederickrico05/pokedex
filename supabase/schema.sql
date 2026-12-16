-- Run once in Supabase → SQL Editor.
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique check (username ~ '^[a-zA-Z0-9_]{3,20}$'),
  team text check (team in ('mystic','valor','instinct')),
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table collection (
  user_id uuid references auth.users on delete cascade,
  dex_id int not null check (dex_id between 1 and 2000),
  caught boolean not null default false,
  shiny boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, dex_id)
);

alter table profiles enable row level security;
alter table collection enable row level security;

create policy "own or public profile" on profiles for select
  using (id = auth.uid() or is_public);
create policy "insert own profile" on profiles for insert with check (id = auth.uid());
create policy "update own profile" on profiles for update using (id = auth.uid());

create policy "own or public collection" on collection for select
  using (user_id = auth.uid()
    or exists (select 1 from profiles p where p.id = user_id and p.is_public));
create policy "insert own rows" on collection for insert with check (user_id = auth.uid());
create policy "update own rows" on collection for update using (user_id = auth.uid());

-- Table-level grants (newer Supabase projects don't grant these by default).
-- RLS policies above still decide which rows each role can touch.
grant select, insert, update on public.profiles, public.collection to authenticated;
grant select on public.profiles, public.collection to anon; -- public profiles only, via RLS
