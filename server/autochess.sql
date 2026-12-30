-- Online saves and the daily board of "Cờ Tự Động". Safe to run again.
--
-- The tables live in a schema of their own that the web API does not show. Players reach them only
-- through the `autochess_*` functions at the end. A save belongs to whoever knows its sync code; the server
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

-- One week of ranked fights. `army` is the squad others fight while its owner is away.
create table if not exists autochess.ladder (
  week date not null,
  owner text not null,
  name text not null check (length(name) between 2 and 16),
  army text not null check (length(army) <= 120),
  points integer not null default 1000,
  wins integer not null default 0,
  losses integer not null default 0,
  -- How the squad did on its own.
  held integer not null default 0,
  fallen integer not null default 0,
  day date not null default (now() at time zone 'utc')::date,
  tries integer not null default 0,
  -- The fight that is going on: it counts as lost until it is won.
  foe text,
  stake integer not null default 0,
  prize integer not null default 0,
  begun_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (week, owner)
);
create index if not exists ladder_board on autochess.ladder (week, points desc, updated_at);

-- Maps players made. There is no text in them but the name of who made it.
create table if not exists autochess.maps (
  map text primary key check (length(map) <= 80),
  owner text not null,
  name text not null check (length(name) between 2 and 16),
  plays integer not null default 0,
  wins integer not null default 0,
  likes integer not null default 0,
  reports integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists maps_new on autochess.maps (created_at desc);
create index if not exists maps_top on autochess.maps (likes desc, created_at desc);
create index if not exists maps_owner on autochess.maps (owner);

-- What a player did with a map; each only counts once.
create table if not exists autochess.map_notes (
  map text not null references autochess.maps on delete cascade,
  owner text not null,
  kind text not null check (kind in ('play', 'win', 'like', 'report')),
  primary key (map, owner, kind)
);
create index if not exists map_notes_owner on autochess.map_notes (owner);

-- Groups of up to five friends who wear down the boss of the week together. `done` is what a member did to their
-- own boss, in thousandths. Whoever knows the six letters may join.
create table if not exists autochess.packs (
  week date not null,
  pack text not null check (pack ~ '^[2-9A-HJ-NP-Z]{6}$'),
  owner text not null,
  name text not null check (length(name) between 2 and 16),
  done integer not null default 0 check (done between 0 and 1000),
  joined_at timestamptz not null default now(),
  primary key (week, pack, owner)
);
create index if not exists packs_owner on autochess.packs (owner);

alter table autochess.packs enable row level security;
alter table autochess.ladder enable row level security;
alter table autochess.maps enable row level security;
alter table autochess.map_notes enable row level security;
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
    + pg_total_relation_size('autochess.ladder') + pg_total_relation_size('autochess.maps') + pg_total_relation_size('autochess.map_notes')
    + pg_total_relation_size('autochess.packs')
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

-- Removes everything of its owner.
create or replace function public.autochess_forget(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
begin
  delete from autochess.saves where owner = v_owner;
  delete from autochess.scores where owner = v_owner;
  delete from autochess.ranks where owner = v_owner;
  delete from autochess.ladder where owner = v_owner;
  delete from autochess.packs where owner = v_owner;
  delete from autochess.map_notes where owner = v_owner;
  delete from autochess.maps where owner = v_owner;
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
  where e.key ~ '^(step|start|win|loss|quit|ask)\.(stage_[1-9]|first|quick|tower|challenge|journey|match|hunt|coop|workshop)(\.(boss|camp_[0-9]{1,3}|[a-z]{3,10}))?$'
    and jsonb_typeof(e.value) = 'number' and (e.value #>> '{}')::numeric between 1 and 200
  order by e.key
  on conflict (day, key) do update set n = c.n + excluded.n;
  delete from autochess.counts where day < v_today - 400;
end $$;

-- What others see instead of the owner.
create or replace function autochess.ladder_id(p_week date, p_owner text) returns text
language sql immutable set search_path = '' as $$
  select left(md5(p_owner || p_week::text), 12)
$$;

create or replace function autochess.check_week(p_week date) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_week is null or extract(isodow from p_week) <> 1 or (now() at time zone 'utc')::date - p_week not between -1 and 7 then
    raise exception 'bad week' using errcode = '22023';
  end if;
end $$;

-- Joins the week, or changes the name and the squad.
create or replace function public.autochess_ladder_join(p_code text, p_week date, p_name text, p_army text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
begin
  perform autochess.check_week(p_week);
  if p_army is null or length(p_army) > 120 or p_army !~ '^D[0-9A-Z]{4}(-[0-9A-Z]{1,5})+$' then
    raise exception 'bad army' using errcode = '22023';
  end if;
  if not exists (select 1 from autochess.ladder where week = p_week and owner = v_owner)
    and ((select count(*) from autochess.ladder where week = p_week) >= 20000 or autochess.used() >= 100000000) then
    raise exception 'busy' using errcode = '53400';
  end if;
  insert into autochess.ladder (week, owner, name, army) values (p_week, v_owner, p_name, p_army)
  on conflict (week, owner) do update set name = excluded.name, army = excluded.army;
  delete from autochess.ladder where week < p_week - 28;
end $$;

-- The table, the player's own line, a few squads close to it, and how last week ended.
create or replace function public.autochess_ladder(p_code text, p_week date) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
  v_points integer;
begin
  perform autochess.check_week(p_week);
  select points into v_points from autochess.ladder where week = p_week and owner = v_owner;
  return (
    with ranked as (
      select row_number() over (order by points desc, updated_at) as rank, name, points as score, owner = v_owner as "isMe"
      from autochess.ladder where week = p_week
    ), near as (
      select * from autochess.ladder where week = p_week and owner <> v_owner
      order by abs(points - coalesce(v_points, 1000)), updated_at desc limit 12
    ), foes as (
      select autochess.ladder_id(week, owner) as id, name, army, points from near order by random() limit 3
    )
    select json_build_object(
      'rows', coalesce((select json_agg(r order by r.rank) from ranked r where r.rank <= 20), '[]'::json),
      'mine', (select row_to_json(r) from ranked r where r."isMe"),
      'total', (select count(*) from ranked),
      'me', (select json_build_object('army', army, 'wins', wins, 'losses', losses, 'held', held, 'fallen', fallen,
          'triesToday', case when day = (now() at time zone 'utc')::date then tries else 0 end)
        from autochess.ladder where week = p_week and owner = v_owner),
      'foes', coalesce((select json_agg(f) from foes f), '[]'::json),
      'lastPoints', (select points from autochess.ladder where week = p_week - 7 and owner = v_owner and wins + losses > 0)
    )
  );
end $$;

-- `p_foe` is an id from the table, or `h` and the points of a squad the game itself brings.
-- The fight counts as lost at once, so leaving it halfway gains nothing.
create or replace function public.autochess_ladder_start(p_code text, p_week date, p_foe text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
  v_today date := (now() at time zone 'utc')::date;
  v_me autochess.ladder;
  v_foe integer;
  v_even numeric;
  v_stake integer;
begin
  perform autochess.check_week(p_week);
  select * into v_me from autochess.ladder where week = p_week and owner = v_owner for update;
  if v_me.owner is null then
    raise exception 'not joined' using errcode = '22023';
  end if;
  if v_me.day <> v_today then
    v_me.tries := 0;
  end if;
  if v_me.tries >= 10 then
    raise exception 'no tries' using errcode = '53400';
  end if;
  if p_foe ~ '^h[0-9]{3,4}$' then
    v_foe := least(1600, greatest(700, substr(p_foe, 2)::integer));
  else
    select points into v_foe from autochess.ladder where week = p_week and owner <> v_owner and autochess.ladder_id(week, owner) = p_foe;
  end if;
  if v_foe is null then
    raise exception 'bad foe' using errcode = '22023';
  end if;
  v_even := 1 / (1 + power(10, (v_foe - v_me.points) / 400.0));
  v_stake := least(v_me.points - 600, greatest(4, round(32 * v_even)));
  update autochess.ladder set day = v_today, tries = v_me.tries + 1, foe = p_foe, stake = v_stake,
    prize = greatest(6, round(32 * (1 - v_even))), points = points - v_stake, losses = losses + 1, begun_at = now(), updated_at = now()
  where week = p_week and owner = v_owner;
  update autochess.ladder set held = held + 1, points = points + 2
  where week = p_week and owner <> v_owner and autochess.ladder_id(week, owner) = p_foe;
  return json_build_object('points', v_me.points - v_stake);
end $$;

-- Only a fight that has begun can be won, once, and not at once.
create or replace function public.autochess_ladder_win(p_code text, p_week date) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
  v_me autochess.ladder;
begin
  perform autochess.check_week(p_week);
  select * into v_me from autochess.ladder where week = p_week and owner = v_owner for update;
  if v_me.foe is null or now() - v_me.begun_at not between interval '3 seconds' and interval '2 hours' then
    raise exception 'no fight' using errcode = '22023';
  end if;
  update autochess.ladder set points = points + stake + prize, wins = wins + 1, losses = losses - 1, foe = null, updated_at = now()
  where week = p_week and owner = v_owner;
  update autochess.ladder set held = held - 1, fallen = fallen + 1, points = points - 2
  where week = p_week and owner <> v_owner and autochess.ladder_id(week, owner) = v_me.foe;
  return json_build_object('points', v_me.points + v_me.stake + v_me.prize, 'gained', v_me.prize);
end $$;

create or replace function public.autochess_map_share(p_code text, p_map text, p_name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
begin
  if p_map is null or length(p_map) > 80 or p_map !~ '^M[0-9A-Z]{4}(-[0-9A-Z]{1,5})+$' then
    raise exception 'bad map' using errcode = '22023';
  end if;
  if (select count(*) from autochess.maps where owner = v_owner and created_at > now() - interval '1 day') >= 5
    or (select count(*) from autochess.maps where owner = v_owner) >= 30
    or (select count(*) from autochess.maps) >= 20000 or autochess.used() >= 100000000 then
    raise exception 'busy' using errcode = '53400';
  end if;
  insert into autochess.maps (map, owner, name) values (p_map, v_owner, p_name) on conflict (map) do nothing;
  return found;
end $$;

-- Five different players are enough to take a map off the list.
create or replace function public.autochess_maps(p_code text, p_sort text, p_page integer) returns json
language sql stable security definer set search_path = '' as $$
  with me as (select autochess.owner_of(p_code) as owner), shown as (
    select m.*, m.owner = me.owner as "isMine" from autochess.maps m, me
    where case when p_sort = 'mine' then m.owner = me.owner
      else m.reports < 5 and not exists (select 1 from autochess.map_notes n where n.map = m.map and n.owner = me.owner and n.kind = 'report') end
  )
  select json_build_object(
    'rows', coalesce((
      select json_agg(json_build_object('map', s.map, 'name', s.name, 'plays', s.plays, 'wins', s.wins, 'likes', s.likes, 'isMine', s."isMine",
        'isLiked', exists (select 1 from autochess.map_notes n, me where n.map = s.map and n.owner = me.owner and n.kind = 'like')) order by s.place)
      from (
        select shown.*, row_number() over (order by case when p_sort = 'top' then likes end desc nulls last, created_at desc) as place
        from shown order by place limit 10 offset 10 * least(100, greatest(0, coalesce(p_page, 0)))
      ) s), '[]'::json),
    'total', (select count(*) from shown)
  )
$$;

-- Notes that a player played, beat, liked (again: no longer likes) or reported a map.
create or replace function public.autochess_map_note(p_code text, p_map text, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
  v_by integer := 1;
begin
  if p_kind is null or p_kind not in ('play', 'win', 'like', 'report') then
    raise exception 'bad kind' using errcode = '22023';
  end if;
  -- Nobody votes for their own map.
  perform 1 from autochess.maps where map = p_map and owner <> v_owner for update;
  if not found then return; end if;
  if autochess.used() >= 100000000 then
    raise exception 'busy' using errcode = '53400';
  end if;
  insert into autochess.map_notes (map, owner, kind) values (p_map, v_owner, p_kind) on conflict do nothing;
  if not found then
    if p_kind <> 'like' then return; end if;
    delete from autochess.map_notes where map = p_map and owner = v_owner and kind = 'like';
    v_by := -1;
  end if;
  update autochess.maps set
    plays = plays + case when p_kind = 'play' then 1 else 0 end,
    wins = wins + case when p_kind = 'win' then 1 else 0 end,
    likes = likes + case when p_kind = 'like' then v_by else 0 end,
    reports = reports + case when p_kind = 'report' then 1 else 0 end
  where map = p_map;
end $$;

create or replace function public.autochess_map_remove(p_code text, p_map text) returns void
language sql security definer set search_path = '' as $$
  delete from autochess.maps where map = p_map and owner = autochess.owner_of(p_code)
$$;

-- Joins a group or hands in one's share, and tells who is in it. `members` is null when there is no place left.
-- A player is in one group a week.
create or replace function public.autochess_pack_put(p_code text, p_week date, p_pack text, p_name text, p_done integer) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := autochess.owner_of(p_code);
begin
  perform autochess.check_week(p_week);
  -- One at a time per group, so two who join at once cannot both take the last place.
  perform pg_advisory_xact_lock(hashtext('autochess_pack' || p_week::text || p_pack));
  if not exists (select 1 from autochess.packs where week = p_week and pack = p_pack and owner = v_owner) then
    if (select count(*) from autochess.packs where week = p_week and pack = p_pack) >= 5 then
      return json_build_object('members', null);
    end if;
    if (select count(*) from autochess.packs where week = p_week) >= 20000 or autochess.used() >= 100000000 then
      raise exception 'busy' using errcode = '53400';
    end if;
    delete from autochess.packs where week = p_week and owner = v_owner;
    delete from autochess.packs where week < p_week - 28;
  end if;
  insert into autochess.packs as mine (week, pack, owner, name, done) values (p_week, p_pack, v_owner, p_name, p_done)
  on conflict (week, pack, owner) do update set name = excluded.name, done = greatest(mine.done, excluded.done);
  return (
    select json_build_object('members', json_agg(json_build_object('name', name, 'done', done, 'isMe', owner = v_owner) order by done desc, joined_at),
      'last', (select json_agg(json_build_object('name', name, 'done', done, 'isMe', owner = v_owner)) from autochess.packs
        where week = p_week - 7 and pack = (select pack from autochess.packs where week = p_week - 7 and owner = v_owner)))
    from autochess.packs where week = p_week and pack = p_pack
  );
end $$;

create or replace function public.autochess_pack_leave(p_code text, p_week date, p_pack text) returns void
language sql security definer set search_path = '' as $$
  delete from autochess.packs where week = p_week and pack = p_pack and owner = autochess.owner_of(p_code)
$$;

revoke all on function public.autochess_pack_put(text, date, text, text, integer) from public;
grant execute on function public.autochess_pack_put(text, date, text, text, integer) to anon;
revoke all on function public.autochess_pack_leave(text, date, text) from public;
grant execute on function public.autochess_pack_leave(text, date, text) to anon;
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

revoke all on function autochess.ladder_id(date, text) from public;
revoke all on function autochess.check_week(date) from public;
revoke all on function public.autochess_ladder_join(text, date, text, text) from public;
grant execute on function public.autochess_ladder_join(text, date, text, text) to anon;
revoke all on function public.autochess_ladder(text, date) from public;
grant execute on function public.autochess_ladder(text, date) to anon;
revoke all on function public.autochess_ladder_start(text, date, text) from public;
grant execute on function public.autochess_ladder_start(text, date, text) to anon;
revoke all on function public.autochess_ladder_win(text, date) from public;
grant execute on function public.autochess_ladder_win(text, date) to anon;
revoke all on function public.autochess_map_share(text, text, text) from public;
grant execute on function public.autochess_map_share(text, text, text) to anon;
revoke all on function public.autochess_maps(text, text, integer) from public;
grant execute on function public.autochess_maps(text, text, integer) to anon;
revoke all on function public.autochess_map_note(text, text, text) from public;
grant execute on function public.autochess_map_note(text, text, text) to anon;
revoke all on function public.autochess_map_remove(text, text) from public;
grant execute on function public.autochess_map_remove(text, text) to anon;
