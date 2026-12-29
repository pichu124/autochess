-- Online saves and the daily board of "Cờ Tự Động". Safe to run again.
--
-- The tables live in a schema of their own that the web API does not show. Players reach them only
-- through the five functions at the end. A save belongs to whoever knows its sync code; the server
-- keeps a fingerprint of the code, never the code itself. No e-mail, no password, no personal data.

create schema if not exists autochess;
revoke all on schema autochess from public;

create table if not exists autochess.saves (
  owner text primary key,
  save text not null check (length(save) <= 60000),
  rev integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists saves_created on autochess.saves (created_at);

create table if not exists autochess.scores (
  day date not null,
  owner text not null,
  name text not null check (length(name) between 2 and 16),
  score integer not null check (score between 1 and 5000),
  updated_at timestamptz not null default now(),
  primary key (day, owner)
);
create index if not exists scores_board on autochess.scores (day, score desc, updated_at);

alter table autochess.saves enable row level security;
alter table autochess.scores enable row level security;

create or replace function autochess.owner_of(p_code text) returns text
language plpgsql immutable set search_path = '' as $$
begin
  if p_code is null or p_code !~ '^([2-9A-HJ-NP-Z]{4}-){3}[2-9A-HJ-NP-Z]{4}$' then
    raise exception 'bad code' using errcode = '22023';
  end if;
  return encode(sha256(convert_to(p_code, 'UTF8')), 'hex');
end $$;

-- Bytes on disk, so the game never uses up the project's quota.
create or replace function autochess.used() returns bigint
language sql volatile set search_path = '' as $$
  select pg_total_relation_size('autochess.saves') + pg_total_relation_size('autochess.scores')
$$;

-- `p_base` is the revision the device last saw; null writes over whatever is there.
create or replace function public.autochess_save_put(p_code text, p_save text, p_base integer) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
  v_rev integer;
begin
  if p_save is null or p_save !~ '^AC1\.[A-Za-z0-9_-]+\.[a-z0-9]+$' or length(p_save) > 60000 then
    raise exception 'bad save' using errcode = '22023';
  end if;
  select rev into v_rev from autochess.saves where owner = v_owner for update;
  if v_rev is null then
    if p_base is not null and p_base <> 0 then
      return json_build_object('ok', false, 'rev', 0);
    end if;
    -- A brake on anyone filling the database.
    if (select count(*) from autochess.saves where created_at > now() - interval '1 hour') >= 300 or autochess.used() >= 100000000 then
      raise exception 'busy' using errcode = '53400';
    end if;
    insert into autochess.saves (owner, save) values (v_owner, p_save) on conflict (owner) do nothing;
    if not found then
      return json_build_object('ok', false, 'rev', 1);
    end if;
    return json_build_object('ok', true, 'rev', 1);
  end if;
  if p_base is not null and p_base <> v_rev then
    return json_build_object('ok', false, 'rev', v_rev);
  end if;
  -- Players who already save go on doing so past the first limit; past the second a save may not grow.
  if autochess.used() >= 200000000 and length(p_save) > (select length(save) from autochess.saves where owner = v_owner) then
    raise exception 'busy' using errcode = '53400';
  end if;
  update autochess.saves set save = p_save, rev = v_rev + 1, updated_at = now() where owner = v_owner;
  return json_build_object('ok', true, 'rev', v_rev + 1);
end $$;

create or replace function public.autochess_save_get(p_code text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('save', save, 'rev', rev) from autochess.saves where owner = autochess.owner_of(p_code)
$$;

-- Removes the save and every score of its owner.
create or replace function public.autochess_forget(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
begin
  delete from autochess.saves where owner = v_owner;
  delete from autochess.scores where owner = v_owner;
end $$;

create or replace function public.autochess_score_put(p_code text, p_day date, p_name text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
begin
  -- A day lasts longer than a day around the world.
  if p_day is null or abs(p_day - (now() at time zone 'utc')::date) > 1 then
    raise exception 'bad day' using errcode = '22023';
  end if;
  if not exists (select 1 from autochess.scores where day = p_day and owner = v_owner)
    and ((select count(*) from autochess.scores where day = p_day) >= 20000 or autochess.used() >= 100000000) then
    raise exception 'busy' using errcode = '53400';
  end if;
  insert into autochess.scores as s (day, owner, name, score) values (p_day, v_owner, p_name, p_score)
  on conflict (day, owner) do update set
    name = excluded.name,
    score = greatest(s.score, excluded.score),
    updated_at = case when excluded.score > s.score then now() else s.updated_at end;
  delete from autochess.scores where day < (now() at time zone 'utc')::date - 60;
end $$;

create or replace function public.autochess_board(p_code text, p_day date) returns json
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select row_number() over (order by score desc, updated_at) as rank, name, score, owner = autochess.owner_of(p_code) as "isMe"
    from autochess.scores where day = p_day
  )
  select json_build_object(
    'rows', coalesce((select json_agg(r order by r.rank) from ranked r where r.rank <= 20), '[]'::json),
    'mine', (select row_to_json(r) from ranked r where r."isMe"),
    'total', (select count(*) from ranked)
  )
$$;

revoke all on function autochess.owner_of(text) from public;
revoke all on function autochess.used() from public;
revoke all on function public.autochess_save_put(text, text, integer) from public;
revoke all on function public.autochess_save_get(text) from public;
revoke all on function public.autochess_forget(text) from public;
revoke all on function public.autochess_score_put(text, date, text, integer) from public;
revoke all on function public.autochess_board(text, date) from public;
grant execute on function public.autochess_save_put(text, text, integer) to anon;
grant execute on function public.autochess_save_get(text) to anon;
grant execute on function public.autochess_forget(text) to anon;
grant execute on function public.autochess_score_put(text, date, text, integer) to anon;
grant execute on function public.autochess_board(text, date) to anon;
