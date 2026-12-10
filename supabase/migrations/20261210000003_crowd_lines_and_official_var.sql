alter table public.var_rulings
  add column if not exists clean_image_url text,
  add column if not exists official_lines jsonb,
  add column if not exists is_challenge boolean not null default false,
  add column if not exists scenario_order integer,
  add column if not exists scenario_title text;

create table if not exists public.var_line_submissions (
  id uuid primary key default gen_random_uuid(),
  ruling_id uuid not null references public.var_rulings(id) on delete cascade,
  red_line jsonb,
  blue_line jsonb,
  user_call text not null check (user_call in ('offside', 'onside')),
  created_at timestamptz not null default now()
);

create index if not exists var_line_submissions_ruling_created_at_idx
  on public.var_line_submissions (ruling_id, created_at desc);

alter table public.var_line_submissions enable row level security;
revoke all on table public.var_line_submissions from public, anon, authenticated;
grant select, insert on table public.var_line_submissions to anon, authenticated;

drop policy if exists "Read crowd lines" on public.var_line_submissions;
create policy "Read crowd lines"
  on public.var_line_submissions for select to anon, authenticated using (true);

drop policy if exists "Submit crowd lines" on public.var_line_submissions;
create policy "Submit crowd lines"
  on public.var_line_submissions for insert to anon, authenticated with check (true);

alter table public.var_line_submissions replica identity full;

create table if not exists public.var_leaderboard (
  id uuid primary key default gen_random_uuid(),
  player_name text not null,
  referee_persona text not null,
  correct_calls integer not null check (correct_calls >= 0),
  total_calls integer not null default 6 check (total_calls > 0),
  accuracy_pct integer not null check (accuracy_pct >= 0 and accuracy_pct <= 100),
  total_score integer not null check (total_score >= 0),
  created_at timestamptz not null default now()
);

create index if not exists var_leaderboard_score_accuracy_idx
  on public.var_leaderboard (total_score desc, accuracy_pct desc);

alter table public.var_leaderboard enable row level security;
revoke all on table public.var_leaderboard from public, anon, authenticated;
grant select, insert on table public.var_leaderboard to anon, authenticated;

drop policy if exists "Read VAR leaderboard" on public.var_leaderboard;
create policy "Read VAR leaderboard"
  on public.var_leaderboard for select to anon, authenticated using (true);

drop policy if exists "Submit VAR leaderboard scores" on public.var_leaderboard;
create policy "Submit VAR leaderboard scores"
  on public.var_leaderboard for insert to anon, authenticated with check (true);

alter table public.var_leaderboard replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename = 'var_line_submissions'
  ) then
    alter publication supabase_realtime add table public.var_line_submissions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public'
      and tablename = 'var_leaderboard'
  ) then
    alter publication supabase_realtime add table public.var_leaderboard;
  end if;
end;
$$;

do $$
begin
  lock table public.var_rulings in share row exclusive mode;

  with coffee as (
    select
      '/samples/coffee-queue-real.jpg' as image_url,
      'Morning Coffee Queue FC' as team_name,
      'stockley_park_pedant' as persona,
      'OFFSIDE - NO COFFEE' as verdict,
      '0.2 mm between the leading trainer and the back of the coffee queue.' as millimeter_measurement,
      'Michael Olivar here. Beverage Protocol 4(b) puts the line at the last customer''s heel, and the replay has a leading trainer 0.2 mm ahead of it. The flat white has been disallowed after a calibration check on the card reader.' as official_explanation
  )
  insert into public.var_rulings (
    image_url, clean_image_url, is_challenge, team_name, persona, verdict,
    millimeter_measurement, official_explanation, votes_robbery, votes_fair
  )
  select
    image_url, image_url, false, team_name, persona, verdict,
    millimeter_measurement, official_explanation, 11, 2
  from coffee
  where not exists (
    select 1 from public.var_rulings as ruling
    where ruling.image_url = coffee.image_url and not ruling.is_challenge
  );
end;
$$;

do $$
begin
  lock table public.var_leaderboard in share row exclusive mode;

  insert into public.var_leaderboard (
    player_name, referee_persona, correct_calls, accuracy_pct, total_score
  )
  select seed.*
  from (values
    ('The Sleeve Inspector', 'stockley_park_pedant', 6, 96, 1176),
    ('No-Look Noel', 'sunday_league_ref', 5, 91, 1046),
    ('Exhibit B', 'club_conspiracy', 5, 83, 998),
    ('The Definitely Unbiased Ref', 'club_conspiracy', 4, 88, 928),
    ('Half-Time Pie', 'sunday_league_ref', 3, 79, 774)
  ) as seed (player_name, referee_persona, correct_calls, accuracy_pct, total_score)
  where not exists (select 1 from public.var_leaderboard);
end;
$$;
