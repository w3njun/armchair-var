-- Remove the 6 challenge scenarios that were not clean ball-kick offside moments (#8, #9, #10, #11, #14, #15).
-- Leaves the curated, calibrated offside scenarios active in the live Matchday Bank.

delete from public.var_rulings
where is_challenge = true
  and scenario_order in (8, 9, 10, 11, 14, 15);
