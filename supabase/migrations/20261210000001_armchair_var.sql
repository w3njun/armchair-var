create extension if not exists pgcrypto;

create table if not exists public.var_rulings (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  team_name text not null,
  persona text not null,
  verdict text not null,
  millimeter_measurement text not null,
  official_explanation text not null,
  conspiracy_rant text,
  votes_robbery integer not null default 0 check (votes_robbery >= 0),
  votes_fair integer not null default 0 check (votes_fair >= 0),
  created_at timestamptz not null default now()
);

create index if not exists var_rulings_created_at_idx on public.var_rulings (created_at desc);

alter table public.var_rulings enable row level security;
revoke all on table public.var_rulings from public, anon, authenticated;
grant select on table public.var_rulings to anon, authenticated;
grant select, insert on table public.var_rulings to service_role;

drop policy if exists "Read VAR rulings" on public.var_rulings;
create policy "Read VAR rulings"
  on public.var_rulings for select to anon, authenticated using (true);

alter table public.var_rulings replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'var_rulings'
  ) then
    alter publication supabase_realtime add table public.var_rulings;
  end if;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('var-frames', 'var-frames', true, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Read VAR frames" on storage.objects;
create policy "Read VAR frames"
  on storage.objects for select to anon, authenticated using (bucket_id = 'var-frames');

drop policy if exists "Upload VAR frames" on storage.objects;
create policy "Upload VAR frames"
  on storage.objects for insert to anon, authenticated with check (bucket_id = 'var-frames');

create or replace function public.vote_var_ruling(ruling_id uuid, vote_type text)
returns public.var_rulings
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_ruling public.var_rulings;
begin
  if vote_type is null or vote_type not in ('robbery', 'fair') then
    raise exception 'Invalid vote type. Expected robbery or fair.' using errcode = '22023';
  end if;

  update public.var_rulings
  set votes_robbery = votes_robbery + case when vote_type = 'robbery' then 1 else 0 end,
      votes_fair = votes_fair + case when vote_type = 'fair' then 1 else 0 end
  where id = ruling_id
  returning * into updated_ruling;

  if not found then
    raise exception 'VAR ruling not found.' using errcode = 'P0002';
  end if;

  return updated_ruling;
end;
$$;

revoke execute on function public.vote_var_ruling(uuid, text) from public;
grant execute on function public.vote_var_ruling(uuid, text) to anon, authenticated;
