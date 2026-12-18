-- 0011_rate_limits.sql: fixed-window request counter for /publish and connection tests.
create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table rate_limits enable row level security;  -- no policies: only the function below writes
revoke all on rate_limits from anon, authenticated;

-- Returns true when the caller is still under the limit. Keys are namespaced to auth.uid().
create function hit_rate_limit(bucket text, max_hits integer, window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  k text := coalesce(auth.uid()::text, 'anon') || ':' || bucket;
  n integer;
begin
  insert into rate_limits (key, window_start, hits) values (k, w, 1)
  on conflict (key, window_start) do update set hits = rate_limits.hits + 1
  returning hits into n;
  delete from rate_limits where window_start < now() - interval '1 day';
  return n <= max_hits;
end $$;
revoke all on function hit_rate_limit(text, integer, integer) from anon;
grant execute on function hit_rate_limit(text, integer, integer) to authenticated;
