-- Reset the original six challenge crowds before manual submissions rebuild them.
delete from public.var_line_submissions as submission
using public.var_rulings as ruling
where submission.ruling_id = ruling.id
  and ruling.is_challenge
  and ruling.scenario_order between 1 and 6
  and submission.created_at < timestamptz '2026-12-10 12:18:00+00';
