-- Run once in Supabase → SQL Editor. Ranks only trainers who ticked "Show me on the leaderboard".
-- security_invoker keeps the existing row level security in force; only name, team and counts are exposed here.
create or replace view public.leaderboard with (security_invoker = true) as
  select p.username, p.team,
         count(*) filter (where c.caught) as caught,
         count(*) filter (where c.shiny) as shiny
  from public.profiles p
  join public.collection c on c.user_id = p.id
  where p.is_public and p.username is not null
  group by p.id;

grant select on public.leaderboard to authenticated;
