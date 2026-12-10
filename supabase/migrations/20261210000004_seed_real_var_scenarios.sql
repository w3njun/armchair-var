-- Seed the 6 iconic real-match VAR offside challenge scenarios + initial crowd line clusters.
-- Idempotent: skips any scenario_order already present in public.var_rulings.

do $$
begin
  lock table public.var_rulings in share row exclusive mode;

  with scenarios (
    scenario_order, image_url, scenario_title, team_name, persona, verdict,
    millimeter_measurement, official_explanation, conspiracy_rant,
    official_lines, votes_robbery, votes_fair
  ) as (
    values
      (
        1,
        '/samples/scenario-1.jpg',
        '34'' · Luis Díaz "Check Complete" (TOT vs LIV)',
        'Liverpool FC',
        'stockley_park_pedant',
        'ONSIDE - GOAL SHOULD STAND',
        '142 mm ONSIDE — Cristian Romero''s trailing boot clearly plays Díaz onside.',
        'Michael Olivar here. Per Stockley Park Audio Annex 12(a), the attacker is unmistakably onside by a full boot length. Unfortunately, the booth uttered "Check complete, good process" while staring at the wrong on-field decision, and restart protocol forbids common sense.',
        null,
        '{"red":{"x1":0.685,"y1":0.35,"x2":0.51,"y2":0.85},"blue":{"x1":0.695,"y1":0.35,"x2":0.52,"y2":0.85},"call":"onside","label":"OFFICIAL VAR LINE (ONSIDE)"}'::jsonb,
        19, 2
      ),
      (
        2,
        '/samples/scenario-2.jpg',
        '17'' · Bamford''s Pointing Sleeve (CRY vs LEE)',
        'Leeds United',
        'club_conspiracy',
        'OFFSIDE - NO GOAL',
        '1.4 mm OFFSIDE — Patrick Bamford''s pointing shirt sleeve crosses the plane.',
        'Anthony Tailor reporting for the record. The striker had the audacity to point where he wanted the pass, which the calibrated ruler has reclassified as an illegal scoring appendage. Goal chalked off.',
        'Exhibit A: a man literally gesturing with his arm like a traffic warden. Exhibit B: Stockley Park measuring from the hem of his short sleeve while ignoring both feet. The committee has spoken.',
        '{"red":{"x1":0.408,"y1":0.34,"x2":0.011,"y2":0.52},"blue":{"x1":0.442,"y1":0.34,"x2":0.044,"y2":0.52},"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb,
        16, 3
      ),
      (
        3,
        '/samples/scenario-3.jpg',
        '90+2'' · Mané''s Merseyside Sleeve (EVE vs LIV)',
        'Liverpool FC',
        'stockley_park_pedant',
        'OFFSIDE - NO GOAL',
        '0.8 mm OFFSIDE — Sadio Mané''s shoulder-sleeve edges past the 18-yard plane.',
        'Michael Olivar. Jordan Henderson''s stoppage-time derby winner has been referred to the sub-millimetre audit desk. Under Law 11(b), Mané''s upper sleeve protrudes 0.8 mm beyond the Everton defender''s boot along the 18-yard line. No goal.',
        null,
        '{"red":{"x1":0.218,"y1":0.39,"x2":0.274,"y2":0.72},"blue":{"x1":0.226,"y1":0.39,"x2":0.282,"y2":0.72},"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb,
        14, 5
      ),
      (
        4,
        '/samples/scenario-4.jpg',
        '31'' · Harry Kane Micro-Margin (LEE vs TOT)',
        'Tottenham Hotspur',
        'sunday_league_ref',
        'OFFSIDE - FLAG UP',
        '2.1 mm OFFSIDE — Kane''s leaning shoulder pips the last Leeds defender.',
        'Mike Deano. Dele''s slid a lovely ball through and Harry''s dinked the keeper, only for some bloke in Uxbridge with a protractor to spot half a nostril past the mowing stripe. Flag''s up, stop moaning and get back onside.',
        null,
        '{"red":{"x1":0.319,"y1":0.24,"x2":0.409,"y2":0.65},"blue":{"x1":0.327,"y1":0.24,"x2":0.417,"y2":0.65},"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb,
        11, 7
      ),
      (
        5,
        '/samples/scenario-5.jpg',
        '90+3'' · Agüero / Sterling UCL Heartbreak (MCI vs TOT)',
        'Manchester City',
        'club_conspiracy',
        'OFFSIDE - NO GOAL',
        '34 mm OFFSIDE — Agüero ahead on Bernardo Silva''s deflected touch.',
        'Anthony Tailor. Ninety-third minute of a Champions League quarter-final. The Etihad is already in orbit, Pep is sprinting down the touchline, and the booth has spotted a shin-deflection off Bernardo Silva. Goal disallowed.',
        'You could hear the VAR van reverse-beeping all the way from Nyon. One tiny deflection off a shin and Spurs go through on away goals. Tell me that wasn''t scripted in Geneva.',
        '{"red":{"x1":0.166,"y1":0.2,"x2":0.14,"y2":0.75},"blue":{"x1":0.203,"y1":0.2,"x2":0.177,"y2":0.75},"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb,
        10, 9
      ),
      (
        6,
        '/samples/scenario-6.jpg',
        '80'' · Mbappé Nations League Final (FRA vs ESP)',
        'France NT',
        'stockley_park_pedant',
        'ONSIDE - GOAL STANDS',
        'DELIBERATE PLAY RESET — Eric García''s stretched touch plays Mbappé onside.',
        'Michael Olivar. Although Mbappé begins marginally beyond the blue plane when Theo Hernández releases the pass, Spain''s defender stretches intentionally to intercept, creating a new phase of play under IFAB Law 11.2. Goal stands, rules committee immediately panics.',
        null,
        '{"red":{"x1":0.742,"y1":0.15,"x2":0.613,"y2":0.8},"blue":{"x1":0.734,"y1":0.15,"x2":0.605,"y2":0.8},"call":"onside","label":"OFFICIAL UEFA VAR LINE (ONSIDE)"}'::jsonb,
        18, 4
      )
  )
  insert into public.var_rulings (
    image_url, clean_image_url, is_challenge, scenario_order, scenario_title,
    team_name, persona, verdict, millimeter_measurement, official_explanation,
    conspiracy_rant, official_lines, votes_robbery, votes_fair
  )
  select
    s.image_url, s.image_url, true, s.scenario_order, s.scenario_title,
    s.team_name, s.persona, s.verdict, s.millimeter_measurement, s.official_explanation,
    s.conspiracy_rant, s.official_lines, s.votes_robbery, s.votes_fair
  from scenarios s
  where not exists (
    select 1 from public.var_rulings r
    where r.is_challenge = true and r.scenario_order = s.scenario_order
  );
end;
$$;

-- Seed initial realistic crowd lines around each scenario's real offside plane
-- (only for challenge rulings that do not yet have any crowd submissions).
do $$
begin
  lock table public.var_line_submissions in share row exclusive mode;

  with seed_crowd (scenario_order, red_line, blue_line, user_call) as (
    values
      -- Scenario 1: Luis Diaz (ONSIDE — strong crowd consensus onside)
      (1, null, '{"x1":0.698,"y1":0.35,"x2":0.522,"y2":0.85}', 'onside'),
      (1, null, '{"x1":0.692,"y1":0.35,"x2":0.517,"y2":0.85}', 'onside'),
      (1, null, '{"x1":0.703,"y1":0.35,"x2":0.528,"y2":0.85}', 'onside'),
      (1, null, '{"x1":0.688,"y1":0.35,"x2":0.514,"y2":0.85}', 'onside'),
      (1, null, '{"x1":0.696,"y1":0.35,"x2":0.521,"y2":0.85}', 'onside'),
      (1, null, '{"x1":0.690,"y1":0.35,"x2":0.516,"y2":0.85}', 'onside'),
      (1, '{"x1":0.682,"y1":0.35,"x2":0.506,"y2":0.85}', null, 'offside'),

      -- Scenario 2: Patrick Bamford pointing arm (OFFSIDE — split controversial crowd)
      (2, '{"x1":0.412,"y1":0.34,"x2":0.015,"y2":0.52}', null, 'offside'),
      (2, '{"x1":0.404,"y1":0.34,"x2":0.008,"y2":0.52}', null, 'offside'),
      (2, '{"x1":0.418,"y1":0.34,"x2":0.022,"y2":0.52}', null, 'offside'),
      (2, '{"x1":0.409,"y1":0.34,"x2":0.012,"y2":0.52}', null, 'offside'),
      (2, null, '{"x1":0.436,"y1":0.34,"x2":0.039,"y2":0.52}', 'onside'),
      (2, null, '{"x1":0.445,"y1":0.34,"x2":0.048,"y2":0.52}', 'onside'),
      (2, null, '{"x1":0.428,"y1":0.34,"x2":0.031,"y2":0.52}', 'onside'),

      -- Scenario 3: Sadio Mane Merseyside sleeve (OFFSIDE — razor-tight 50/50 split)
      (3, '{"x1":0.217,"y1":0.39,"x2":0.273,"y2":0.72}', null, 'offside'),
      (3, '{"x1":0.221,"y1":0.39,"x2":0.277,"y2":0.72}', null, 'offside'),
      (3, '{"x1":0.214,"y1":0.39,"x2":0.270,"y2":0.72}', null, 'offside'),
      (3, '{"x1":0.220,"y1":0.39,"x2":0.276,"y2":0.72}', null, 'offside'),
      (3, null, '{"x1":0.227,"y1":0.39,"x2":0.283,"y2":0.72}', 'onside'),
      (3, null, '{"x1":0.224,"y1":0.39,"x2":0.280,"y2":0.72}', 'onside'),
      (3, null, '{"x1":0.230,"y1":0.39,"x2":0.286,"y2":0.72}', 'onside'),

      -- Scenario 4: Harry Kane vs Leeds (OFFSIDE — tight lean)
      (4, '{"x1":0.317,"y1":0.24,"x2":0.407,"y2":0.65}', null, 'offside'),
      (4, '{"x1":0.322,"y1":0.24,"x2":0.412,"y2":0.65}', null, 'offside'),
      (4, '{"x1":0.315,"y1":0.24,"x2":0.405,"y2":0.65}', null, 'offside'),
      (4, '{"x1":0.320,"y1":0.24,"x2":0.410,"y2":0.65}', null, 'offside'),
      (4, '{"x1":0.324,"y1":0.24,"x2":0.414,"y2":0.65}', null, 'offside'),
      (4, null, '{"x1":0.329,"y1":0.24,"x2":0.419,"y2":0.65}', 'onside'),
      (4, null, '{"x1":0.326,"y1":0.24,"x2":0.416,"y2":0.65}', 'onside'),

      -- Scenario 5: Aguero / Sterling 90+3 UCL QF (OFFSIDE — clear consensus offside)
      (5, '{"x1":0.165,"y1":0.20,"x2":0.139,"y2":0.75}', null, 'offside'),
      (5, '{"x1":0.170,"y1":0.20,"x2":0.144,"y2":0.75}', null, 'offside'),
      (5, '{"x1":0.162,"y1":0.20,"x2":0.136,"y2":0.75}', null, 'offside'),
      (5, '{"x1":0.168,"y1":0.20,"x2":0.142,"y2":0.75}', null, 'offside'),
      (5, '{"x1":0.173,"y1":0.20,"x2":0.147,"y2":0.75}', null, 'offside'),
      (5, '{"x1":0.160,"y1":0.20,"x2":0.134,"y2":0.75}', null, 'offside'),
      (5, null, '{"x1":0.200,"y1":0.20,"x2":0.174,"y2":0.75}', 'onside'),

      -- Scenario 6: Mbappe Nations League Final (ONSIDE deliberate play — fierce debate!)
      (6, null, '{"x1":0.735,"y1":0.15,"x2":0.606,"y2":0.80}', 'onside'),
      (6, null, '{"x1":0.731,"y1":0.15,"x2":0.602,"y2":0.80}', 'onside'),
      (6, null, '{"x1":0.738,"y1":0.15,"x2":0.609,"y2":0.80}', 'onside'),
      (6, null, '{"x1":0.733,"y1":0.15,"x2":0.604,"y2":0.80}', 'onside'),
      (6, '{"x1":0.744,"y1":0.15,"x2":0.615,"y2":0.80}', null, 'offside'),
      (6, '{"x1":0.740,"y1":0.15,"x2":0.611,"y2":0.80}', null, 'offside'),
      (6, '{"x1":0.747,"y1":0.15,"x2":0.618,"y2":0.80}', null, 'offside')
  )
  insert into public.var_line_submissions (ruling_id, red_line, blue_line, user_call)
  select r.id, sc.red_line::jsonb, sc.blue_line::jsonb, sc.user_call
  from seed_crowd sc
  join public.var_rulings r
    on r.is_challenge = true and r.scenario_order = sc.scenario_order
  where not exists (
    select 1 from public.var_line_submissions existing
    where existing.ruling_id = r.id
  );
end;
$$;
