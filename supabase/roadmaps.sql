-- Run once in Supabase → SQL Editor. Each trainer's private goals list; nobody else can read it.
create table if not exists public.roadmaps (
  user_id uuid primary key references auth.users on delete cascade,
  body text not null check (length(body) <= 100000),
  updated_at timestamptz not null default now()
);
alter table public.roadmaps enable row level security;
drop policy if exists "own roadmap" on public.roadmaps;
create policy "own roadmap" on public.roadmaps for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.roadmaps to authenticated;
