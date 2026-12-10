-- Seed 10 more iconic real-match VAR offside/onside challenge scenarios (#7–#16).
-- Brings the live Matchday Bank from 6 -> 16 real controversies (10 OFFSIDE, 6 ONSIDE).
-- Idempotent: skips any scenario_order already present in public.var_rulings.
-- Leaves var_line_submissions empty for real live player crowds.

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
        7,
        '/samples/scenario-7.jpg',
        '30'' · El Clásico Barça High Line (RMA vs BAR)',
        'Real Madrid',
        'stockley_park_pedant',
        'OFFSIDE - NO GOAL',
        '310 mm OFFSIDE — Mbappé springs too early against Flick''s ruthless offside trap.',
        'Michael Olivar here. Barcelona''s back four stepped up in synchronised military formation while Real Madrid''s forward line wandered into a different postcode. Textbook offside per Law 11.1.',
        null,
        '{"red":{"x1":0.635,"y1":0.08,"x2":0.565,"y2":0.78},"blue":{"x1":0.585,"y1":0.08,"x2":0.515,"y2":0.78},"call":"offside","label":"OFFICIAL LA LIGA VAR LINE (OFFSIDE)"}'::jsonb,
        8, 14
      ),
      (
        8,
        '/samples/scenario-8.jpg',
        '88'' · Garnacho Millimeter Break (ARS vs MUN)',
        'Manchester United',
        'club_conspiracy',
        'OFFSIDE - NO GOAL',
        '1.9 mm OFFSIDE — Garnacho''s shoulder creeps past Gabriel Magalhães''s boot.',
        'Anthony Tailor reporting. Eighty-eighth minute at the Emirates, away end already losing their shirts, and the booth selects the one camera angle positioned in Hertfordshire. Goal ruled out.',
        'Erik ten Hag has already commissioned a 40-page geometric dossier on the Emirates camera gantry. Notice how Gabriel leans back 0.4 degrees right as the frame freezes. Totally normal. Nothing to see here.',
        '{"red":{"x1":0.565,"y1":0.22,"x2":0.675,"y2":0.77},"blue":{"x1":0.548,"y1":0.22,"x2":0.658,"y2":0.77},"call":"offside","label":"OFFICIAL STOCKLEY PARK LINE (OFFSIDE)"}'::jsonb,
        17, 6
      ),
      (
        9,
        '/samples/scenario-9.jpg',
        '78'' · Rashford "Not Interfering" Derby (MUN vs MCI)',
        'Manchester United',
        'sunday_league_ref',
        'ONSIDE - GOAL STANDS',
        '0 TOUCHES — Rashford escorts the ball 20 yards without touching it; Bruno is ONSIDE.',
        'Mike Deano. Look, lad ran alongside the ball like a bodyguard at a nightclub without ever kicking it, then Bruno steamed in from his own postcode and buried it. Strictly speaking he didn''t touch it — goal stands, Pep''s head has left orbit.',
        null,
        '{"red":{"x1":0.245,"y1":0.18,"x2":0.215,"y2":0.8},"blue":{"x1":0.125,"y1":0.18,"x2":0.095,"y2":0.8},"call":"onside","label":"OFFICIAL VAR LINE (BRUNO ONSIDE)"}'::jsonb,
        21, 5
      ),
      (
        10,
        '/samples/scenario-10.jpg',
        '90+5'' · John Stones Stoppage-Time Header (WOL vs MCI)',
        'Manchester City',
        'stockley_park_pedant',
        'ONSIDE - GOAL STANDS',
        '0 mm OBSTRUCTION — Bernardo Silva ducks clear before Stones''s header arrives.',
        'Michael Olivar. Following an on-field monitor review, Bernardo Silva moved out of the goalkeeper''s line of vision approximately 0.14 seconds prior to contact. Per Annex 9(d), ducking politely does not constitute interference. Goal stands.',
        null,
        '{"red":{"x1":0.48,"y1":0.46,"x2":0.18,"y2":0.62},"blue":{"x1":0.44,"y1":0.45,"x2":0.14,"y2":0.61},"call":"onside","label":"OFFICIAL STOCKLEY PARK LINE (ONSIDE)"}'::jsonb,
        15, 7
      ),
      (
        11,
        '/samples/scenario-11.jpg',
        '53'' · Sterling''s First-Ever PL VAR Armpit (WHU vs MCI)',
        'Manchester City',
        'stockley_park_pedant',
        'OFFSIDE - NO GOAL',
        '2.4 mm OFFSIDE — The historic opening-weekend armpit that launched the VAR era.',
        'Michael Olivar. Opening Saturday of the Premier League VAR era, and we are proud to unveil our pixel-level armpit caliper. Raheem Sterling''s shoulder protrudes 2.4 mm ahead of the West Ham back line. Welcome to the future.',
        null,
        '{"red":{"x1":0.55,"y1":0.32,"x2":0.85,"y2":0.53},"blue":{"x1":0.52,"y1":0.33,"x2":0.82,"y2":0.54},"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb,
        13, 6
      ),
      (
        12,
        '/samples/scenario-12.jpg',
        '75'' · Sterling VAR Redemption (WHU vs MCI)',
        'Manchester City',
        'sunday_league_ref',
        'ONSIDE - GOAL STANDS',
        '6 mm ONSIDE — Twenty-two minutes later, the lines finally forgive Raheem Sterling.',
        'Mike Deano. Same stadium, same bloke, same razor-thin line on the 18-yard paint — except this time the defender''s back heel plays him on by a thumbnail. Let the lad have his hat-trick and get on with it.',
        null,
        '{"red":{"x1":0.515,"y1":0.36,"x2":0.55,"y2":0.72},"blue":{"x1":0.525,"y1":0.36,"x2":0.56,"y2":0.72},"call":"onside","label":"OFFICIAL VAR LINE (ONSIDE)"}'::jsonb,
        4, 12
      ),
      (
        13,
        '/samples/scenario-13.jpg',
        '27'' · Lautaro Martínez World Cup Shock (ARG vs KSA)',
        'Argentina NT',
        'stockley_park_pedant',
        'OFFSIDE - NO GOAL',
        '1.1 mm OFFSIDE — Semi-automated limb tracking catches Lautaro''s sleeve in Lusail.',
        'Michael Olivar. FIFA''s 12-camera skeletal mesh has identified a 1.1 mm shoulder protrusion against Saudi Arabia''s outrageously brave high line. Goal disallowed — greatest World Cup upset incoming.',
        null,
        '{"red":{"x1":0.42,"y1":0.15,"x2":0.14,"y2":0.9},"blue":{"x1":0.432,"y1":0.15,"x2":0.152,"y2":0.9},"call":"offside","label":"OFFICIAL FIFA SAOT LINE (OFFSIDE)"}'::jsonb,
        14, 9
      ),
      (
        14,
        '/samples/scenario-14.jpg',
        '64'' · Son Heung-min 1.6cm Armpit (LEI vs TOT)',
        'Tottenham Hotspur',
        'club_conspiracy',
        'OFFSIDE - NO GOAL',
        '16 mm OFFSIDE — Serge Aurier''s rocket erased by Son''s 1.6 cm shoulder margin.',
        'Anthony Tailor. Serge Aurier hits a screamer into the bottom corner and Stockley Park spends four minutes zooming into Son Heung-min''s jersey seam until they find 1.6 centimetres of alleged treason.',
        'Notice how the dashed blue line mysteriously bends 0.3 degrees around Leicester''s centre-back. They literally invented sub-centimetre armpit trigonometry just to deny Spurs a 2-0 lead.',
        '{"red":{"x1":0.4,"y1":0.32,"x2":0.75,"y2":0.55},"blue":{"x1":0.38,"y1":0.33,"x2":0.73,"y2":0.56},"call":"offside","label":"OFFICIAL STOCKLEY PARK LINE (OFFSIDE)"}'::jsonb,
        16, 4
      ),
      (
        15,
        '/samples/scenario-15.jpg',
        '74'' · Nørgaard / Toney "Forgot The Lines!" (ARS vs BRE)',
        'Arsenal FC',
        'club_conspiracy',
        'OFFSIDE - SHOULD BE DISALLOWED',
        'LINES MISSING — Stockley Park literally forgot to draw the offside line on Nørgaard.',
        'Anthony Tailor. In an all-time hall-of-fame clerical triumph, VAR checked Ethan Pinnock''s screen, nodded sagely, and completely forgot to draw the offside line on Christian Nørgaard before he crossed for Ivan Toney''s equaliser.',
        'PGMOL later issued an apology explaining that the operator forgot to click the line tool. You cannot make this up. Arsenal dropped two title-race points to an unclicked mouse button.',
        '{"red":{"x1":0.45,"y1":0.39,"x2":0.82,"y2":0.62},"blue":{"x1":0.42,"y1":0.4,"x2":0.79,"y2":0.63},"call":"offside","label":"THE LINE VAR FORGOT TO DRAW (OFFSIDE)"}'::jsonb,
        22, 2
      ),
      (
        16,
        '/samples/scenario-16.jpg',
        '64'' · Anthony Gordon Triple-Check Chaos (NEW vs ARS)',
        'Newcastle United',
        'sunday_league_ref',
        'ONSIDE - GOAL STANDS',
        'INCONCLUSIVE ANGLE — Ball in, no foul, and Gordon cleared on the triple VAR check.',
        'Mike Deano. Four minutes checking whether the ball went out, whether Joelinton gave Gabriel a cuddle, AND whether Gordon was offside. Couldn''t find a camera angle that proved it, so goal stands. Mikel Arteta is currently drafting a press conference.',
        null,
        '{"red":{"x1":0.35,"y1":0.4,"x2":0.75,"y2":0.73},"blue":{"x1":0.42,"y1":0.35,"x2":0.82,"y2":0.68},"call":"onside","label":"OFFICIAL STOCKLEY PARK LINE (ONSIDE)"}'::jsonb,
        19, 8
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
