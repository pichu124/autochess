-- Online saves and the daily board of "Cờ Tự Động". Safe to run again.
--
-- The tables live in a schema of their own that the web API does not show. Players reach them only
-- through the eight functions at the end. A save belongs to whoever knows its sync code; the server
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

-- Boards that last longer than a day: `tower` for ever, `hunt` for a week.
create table if not exists autochess.ranks (
  board text not null check (board in ('tower', 'hunt')),
  period date not null,
  owner text not null,
  name text not null check (length(name) between 2 and 16),
  score integer not null check (score between 1 and 100000000),
  updated_at timestamptz not null default now(),
  primary key (board, period, owner)
);
create index if not exists ranks_board on autochess.ranks (board, period, score desc, updated_at);

-- Totals of all players together: how many runs were begun, won, lost or left, and where. Nothing says whose.
create table if not exists autochess.counts (
  day date not null,
  key text not null check (length(key) <= 48),
  n bigint not null,
  primary key (day, key)
);

alter table autochess.counts enable row level security;
alter table autochess.ranks enable row level security;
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
  select pg_total_relation_size('autochess.saves') + pg_total_relation_size('autochess.scores') + pg_total_relation_size('autochess.ranks') + pg_total_relation_size('autochess.counts')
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
  delete from autochess.ranks where owner = v_owner;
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

create or replace function public.autochess_rank_put(p_code text, p_board text, p_period date, p_name text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
  v_today date := (now() at time zone 'utc')::date;
begin
  if p_period is null
    or not ((p_board = 'tower' and p_period = date '2026-01-01' and p_score between 1 and 2000)
      or (p_board = 'hunt' and extract(isodow from p_period) = 1 and v_today - p_period between -1 and 7)) then
    raise exception 'bad board' using errcode = '22023';
  end if;
  if not exists (select 1 from autochess.ranks where board = p_board and period = p_period and owner = v_owner)
    and ((select count(*) from autochess.ranks where board = p_board and period = p_period) >= 20000 or autochess.used() >= 100000000) then
    raise exception 'busy' using errcode = '53400';
  end if;
  insert into autochess.ranks as r (board, period, owner, name, score) values (p_board, p_period, v_owner, p_name, p_score)
  on conflict (board, period, owner) do update set
    name = excluded.name,
    score = greatest(r.score, excluded.score),
    updated_at = case when excluded.score > r.score then now() else r.updated_at end;
  delete from autochess.ranks where board = 'hunt' and period < v_today - 60;
end $$;

create or replace function public.autochess_ranks(p_code text, p_board text, p_period date) returns json
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select row_number() over (order by score desc, updated_at) as rank, name, score, owner = autochess.owner_of(p_code) as "isMe"
    from autochess.ranks where board = p_board and period = p_period
  )
  select json_build_object(
    'rows', coalesce((select json_agg(r order by r.rank) from ranked r where r.rank <= 20), '[]'::json),
    'mine', (select row_to_json(r) from ranked r where r."isMe"),
    'total', (select count(*) from ranked)
  )
$$;

-- Numbers that make no sense are left out rather than refused, so the rest still counts.
create or replace function public.autochess_count(p_counts jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'utc')::date;
begin
  if p_counts is null or jsonb_typeof(p_counts) <> 'object' or length(p_counts::text) > 4000 then
    raise exception 'bad counts' using errcode = '22023';
  end if;
  if (select count(*) from autochess.counts where day = v_today) >= 1000 or autochess.used() >= 100000000 then
    raise exception 'busy' using errcode = '53400';
  end if;
  insert into autochess.counts as c (day, key, n)
  select v_today, e.key, (e.value #>> '{}')::numeric::bigint
  from jsonb_each(p_counts) e
  where e.key ~ '^(step|start|win|loss|quit)\.(stage_[1-9]|first|quick|tower|challenge|journey|match|hunt|workshop)(\.(boss|camp_[0-9]{1,3}|[a-z]{3,10}))?$'
    and jsonb_typeof(e.value) = 'number' and (e.value #>> '{}')::numeric between 1 and 200
  order by e.key
  on conflict (day, key) do update set n = c.n + excluded.n;
  delete from autochess.counts where day < v_today - 400;
end $$;

revoke all on function autochess.owner_of(text) from public;
revoke all on function public.autochess_count(jsonb) from public;
revoke all on function public.autochess_rank_put(text, text, date, text, integer) from public;
revoke all on function public.autochess_ranks(text, text, date) from public;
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
grant execute on function public.autochess_rank_put(text, text, date, text, integer) to anon;
grant execute on function public.autochess_ranks(text, text, date) to anon;
grant execute on function public.autochess_count(jsonb) to anon;
