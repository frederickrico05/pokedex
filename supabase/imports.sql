-- Run once in Supabase → SQL Editor. Stores each trainer's last CSV import.
create table imports (
  user_id uuid primary key references auth.users on delete cascade,
  mons jsonb not null check (jsonb_typeof(mons) = 'array' and pg_column_size(mons) < 1000000),
  updated_at timestamptz not null default now()
);
alter table imports enable row level security;
create policy "own import" on imports for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update on public.imports to authenticated;
