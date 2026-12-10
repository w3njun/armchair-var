do $$
begin
  -- Keep the empty-table check and insert together if seed runs overlap.
  lock table public.var_rulings in share row exclusive mode;

  insert into public.var_rulings (
    image_url, team_name, persona, verdict, millimeter_measurement,
    official_explanation, conspiracy_rant, votes_robbery, votes_fair, created_at
  )
  select demo.*
  from (values
    (
      '/samples/coffee-line-offside.svg',
      'Morning Coffee Queue FC',
      'stockley_park_pedant',
      'OFFSIDE - NO GOAL',
      '0.2 mm beyond the blue No. 4''s leading toe after correcting for the queue rope''s sag.',
      'Under PGMOL Beverage Protocol 4(b), a customer is deemed to have played the ball when their phone reaches the card reader. We excluded the handset as an extension of the arm and measured the red No. 9''s sleeve. The flat white is disallowed.',
      null,
      11, 2, now()
    ),
    (
      '/samples/penalty-box-drama.svg',
      'Armchair United',
      'club_conspiracy',
      'NO PENALTY - PLAY ON',
      '3.6 mm of contact inside the box, pending the league''s appeal against millimeters.',
      'Blue No. 5 lunges inside the box with the ball already on the far side of the line. Stockley Park has classified the lunge as an attempt to underline the penalty area.',
      'Exhibit 17 establishes that the PGMOL calibration ruler is missing its first 3.6 millimeters, all of them inside the box when Armchair United attack. Exhibit 18 shows the fourth official entering “natural position” into a spreadsheet whose only other cell reads “check their shirt first.”',
      8, 1, now() - interval '1 minute'
    ),
    (
      '/samples/fridge-raid-foul.svg',
      'Office Pantry Wanderers',
      'sunday_league_ref',
      'RED CARD - SERIOUS FOUL PLAY',
      '14 mm of unlawful reach past the keeper''s lunch shelf.',
      'It''s nine in the morning, my whistle tastes of lager, and that tub has somebody else''s name on it. Straight red for the fridge raid. Whoever just sighed can hold the door for him.',
      null,
      2, 7, now() - interval '2 minutes'
    )
  ) as demo (
    image_url, team_name, persona, verdict, millimeter_measurement,
    official_explanation, conspiracy_rant, votes_robbery, votes_fair, created_at
  )
  where not exists (select 1 from public.var_rulings);
end;
$$;
