-- Daily usage counters for the AI endpoint (per user, per hashed IP, and global).
-- Only the service role (the edge function) can touch this; RLS is on with no policies.
create table public.usage_counters (
  key   text    not null,
  day   date    not null default ((now() at time zone 'utc')::date),
  count integer not null default 0,
  primary key (key, day)
);
alter table public.usage_counters enable row level security;
revoke all on public.usage_counters from anon, authenticated;
grant all on public.usage_counters to service_role;

-- Atomically takes one unit of quota. Returns true if allowed, false if the limit is reached.
-- A single INSERT ... ON CONFLICT statement, so concurrent requests cannot overshoot the limit.
create or replace function public.consume_quota(p_key text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  insert into usage_counters as u (key, day, count)
  values (p_key, (now() at time zone 'utc')::date, 1)
  on conflict (key, day) do update set count = u.count + 1 where u.count < p_limit
  returning u.count into v_count;

  -- Cheap housekeeping: roughly 1 call in 100 deletes rows older than a week.
  if random() < 0.01 then
    delete from usage_counters where day < (now() at time zone 'utc')::date - 7;
  end if;

  return v_count is not null;
end;
$$;

-- Gives a unit back (used when the AI call fails, so users never lose a reflection to our errors).
create or replace function public.refund_quota(p_key text)
returns void
language sql
security definer
set search_path = public
as $$
  update usage_counters
     set count = greatest(count - 1, 0)
   where key = p_key and day = (now() at time zone 'utc')::date;
$$;

revoke all on function public.consume_quota(text, integer) from public, anon, authenticated;
revoke all on function public.refund_quota(text) from public, anon, authenticated;
grant execute on function public.consume_quota(text, integer) to service_role;
grant execute on function public.refund_quota(text) to service_role;
