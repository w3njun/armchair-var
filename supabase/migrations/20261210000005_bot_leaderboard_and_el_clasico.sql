-- Add is_bot flag to var_leaderboard so seeded benchmark entries are clearly labeled
-- and replace the deleted coffee-queue demo ruling with the real El Clasico offside frame.

alter table public.var_leaderboard
  add column if not exists is_bot boolean not null default false;

update public.var_leaderboard
set is_bot = true
where player_name in (
  'The Sleeve Inspector',
  'No-Look Noel',
  'Exhibit B',
  'The Definitely Unbiased Ref',
  'Half-Time Pie'
);

do $$
begin
  lock table public.var_leaderboard in share row exclusive mode;

  insert into public.var_leaderboard (
    player_name, referee_persona, correct_calls, total_calls, accuracy_pct, total_score, is_bot
  )
  select seed.*
  from (values
    ('The Sleeve Inspector', 'stockley_park_pedant', 6, 6, 96, 1176, true),
    ('No-Look Noel', 'sunday_league_ref', 5, 6, 91, 1046, true),
    ('Exhibit B', 'club_conspiracy', 5, 6, 83, 998, true),
    ('The Definitely Unbiased Ref', 'club_conspiracy', 4, 6, 88, 928, true),
    ('Half-Time Pie', 'sunday_league_ref', 3, 6, 79, 774, true)
  ) as seed (player_name, referee_persona, correct_calls, total_calls, accuracy_pct, total_score, is_bot)
  where not exists (select 1 from public.var_leaderboard);
end;
$$;

do $$
begin
  lock table public.var_rulings in share row exclusive mode;

  update public.var_rulings
  set image_url = '/samples/el-clasico-offside.jpg',
      clean_image_url = '/samples/el-clasico-offside.jpg',
      team_name = 'El Clasico VAR Desk',
      persona = 'stockley_park_pedant',
      verdict = 'OFFSIDE - NO GOAL',
      millimeter_measurement = '0.6 mm — white striker shoulder ahead of the high defensive line.',
      official_explanation = 'Michael Olivar here. Following optical calibration across the Bernabeu turf stripes, the forward''s shoulder seam exceeds the penultimate defender by 0.6 mm. Goal ruled out pending a twelve-page memo.'
  where image_url = '/samples/coffee-queue-real.jpg'
    and not is_challenge;

  insert into public.var_rulings (
    image_url, clean_image_url, is_challenge, team_name, persona, verdict,
    millimeter_measurement, official_explanation, votes_robbery, votes_fair
  )
  select
    '/samples/el-clasico-offside.jpg',
    '/samples/el-clasico-offside.jpg',
    false,
    'El Clasico VAR Desk',
    'stockley_park_pedant',
    'OFFSIDE - NO GOAL',
    '0.6 mm — white striker shoulder ahead of the high defensive line.',
    'Michael Olivar here. Following optical calibration across the Bernabeu turf stripes, the forward''s shoulder seam exceeds the penultimate defender by 0.6 mm. Goal ruled out pending a twelve-page memo.',
    14,
    3
  where not exists (
    select 1 from public.var_rulings
    where image_url = '/samples/el-clasico-offside.jpg' and not is_challenge
  );
end;
$$;
