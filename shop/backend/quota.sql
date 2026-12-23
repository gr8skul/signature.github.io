-- Apply only when Amazon access and the existing project plan/quota are confirmed.
-- Isolated schema and single atomic counter. No customer identities, queries or product data.
begin;
create schema if not exists findexactly_private;
revoke all on schema findexactly_private from public, anon, authenticated;
create table if not exists findexactly_private.search_budget(
 id boolean primary key default true check (id),
 utc_day date not null,
 used integer not null check (used >= 0),
 last_at timestamptz not null
);
alter table findexactly_private.search_budget enable row level security;
revoke all on findexactly_private.search_budget from public, anon, authenticated;
grant usage on schema findexactly_private to service_role;
grant select, insert, update on findexactly_private.search_budget to service_role;
create or replace function public.findexactly_reserve(daily_limit integer, min_interval_ms integer)
returns boolean language plpgsql security invoker set search_path = ''
as $$
declare
 now_at timestamptz := clock_timestamp();
 today date := (now_at at time zone 'UTC')::date;
 accepted boolean;
begin
 if daily_limit is null or daily_limit < 1 or daily_limit > 9999 or min_interval_ms is null or min_interval_ms < 1000 then
   return false;
 end if;
 insert into findexactly_private.search_budget as b (id,utc_day,used,last_at)
 values (true,today,1,now_at)
 on conflict (id) do update
 set utc_day = today, used = case when b.utc_day=today then b.used+1 else 1 end, last_at=now_at
 where (b.utc_day<>today or b.used<daily_limit)
   and b.last_at <= now_at - (min_interval_ms * interval '1 millisecond')
 returning true into accepted;
 return coalesce(accepted,false);
end;
$$;
revoke all on function public.findexactly_reserve(integer,integer) from public, anon, authenticated;
grant execute on function public.findexactly_reserve(integer,integer) to service_role;
commit;
