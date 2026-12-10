-- Calibrated Official VAR Lines (8 scenarios)

update public.var_rulings
set official_lines = '{"red":null,"blue":{"x1":0.6237,"y1":0.5494,"x2":0.6006,"y2":0.5878},"call":"onside","label":"OFFICIAL VAR LINE (ONSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 1;

update public.var_rulings
set official_lines = '{"red":{"x1":0.3288,"y1":0.4261,"x2":0.237,"y2":0.468},"blue":null,"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 2;

update public.var_rulings
set official_lines = '{"red":null,"blue":{"x1":0.2401,"y1":0.5145,"x2":0.2474,"y2":0.5777},"call":"onside","label":"OFFICIAL VAR LINE (ONSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 3;

update public.var_rulings
set official_lines = '{"red":null,"blue":{"x1":0.3612,"y1":0.4226,"x2":0.3412,"y2":0.3602},"call":"onside","label":"OFFICIAL VAR LINE (ONSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 4;

update public.var_rulings
set official_lines = '{"red":{"x1":0.7142,"y1":0.3148,"x2":0.6828,"y2":0.383},"blue":null,"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 6;

update public.var_rulings
set official_lines = '{"red":null,"blue":{"x1":0.6387,"y1":0.1555,"x2":0.5763,"y2":0.3902},"call":"onside","label":"OFFICIAL VAR LINE (ONSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 7;

update public.var_rulings
set official_lines = '{"red":{"x1":0.5282,"y1":0.4805,"x2":0.539,"y2":0.5866},"blue":null,"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 12;

update public.var_rulings
set official_lines = '{"red":{"x1":0.7553,"y1":0.2736,"x2":0.6976,"y2":0.5064},"blue":null,"call":"offside","label":"OFFICIAL VAR LINE (OFFSIDE)"}'::jsonb
where is_challenge = true and scenario_order = 13;
