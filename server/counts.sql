-- Where players stop: how many runs of each place were begun, won, lost or left in the last 30 days.
with totals as (
  select split_part(key, '.', 1) as kind, split_part(key, '.', 2) as place, split_part(key, '.', 3) as spot, sum(n) as n
  from autochess.counts where day > (now() at time zone 'utc')::date - 30 group by 1, 2, 3
)
select place,
  coalesce(sum(n) filter (where kind = 'start'), 0) as begun,
  coalesce(sum(n) filter (where kind = 'win'), 0) as won,
  coalesce(sum(n) filter (where kind = 'loss'), 0) as lost,
  coalesce(sum(n) filter (where kind = 'quit'), 0) as left_halfway,
  string_agg(kind || ' ' || spot || ': ' || n, ', ' order by n desc) filter (where spot <> '') as where_to
from totals group by place order by place;

-- Who comes back: first visits, visits on a later day, visits after a week.
select key, sum(n) as devices from autochess.counts
where key in ('step.first.opened', 'step.first.nextday', 'step.first.nextweek') group by key order by devices desc;
