-- =====================================================================
--  Visitor statistics for the admin Dashboard (already applied to the live project)
--  * no cookies, no IP address stored: only a random id made in the visitor's browser,
--    the country (from the network, by the "track" edge function), the page, where they came from and the device type
--  * rows are deleted after 120 days
-- =====================================================================
create table if not exists public.page_views (
  id         bigint generated always as identity primary key,
  site       text not null,
  path       text not null default '/',
  ref        text not null default '',       -- website the visitor came from ('' = direct)
  country    text not null default '',       -- 2 letters, '' = unknown
  device     text not null default 'desktop' check (device in ('mobile','tablet','desktop')),
  visitor    text not null,
  created_at timestamptz not null default now()
);
create index if not exists page_views_site_time on public.page_views (site, created_at desc);
create index if not exists page_views_visitor on public.page_views (site, visitor, created_at desc);
alter table public.page_views enable row level security;   -- no policies: nobody reads or writes the table directly

-- called only by the "track" edge function (and works for anyone, but is validated and rate limited)
create or replace function public.track_view(p_site text, p_path text, p_ref text, p_country text, p_device text, p_visitor text)
returns void language plpgsql security definer set search_path = public as $$
declare v_path text := left(coalesce(nullif(p_path, ''), '/'), 200);
begin
  if p_visitor is null or char_length(p_visitor) not between 8 and 64 then return; end if;
  if not exists (select 1 from public.sites where slug = p_site) then return; end if;
  -- the same person opening the same page again within 30 minutes counts once
  if exists (select 1 from public.page_views where site = p_site and visitor = p_visitor and path = v_path and created_at > now() - interval '30 minutes') then return; end if;
  -- nobody can flood the numbers: at most 40 pages an hour per visitor
  if (select count(*) from public.page_views where site = p_site and visitor = p_visitor and created_at > now() - interval '1 hour') >= 40 then return; end if;
  insert into public.page_views (site, path, ref, country, device, visitor)
  values (p_site, v_path, left(coalesce(p_ref, ''), 120),
          case when upper(coalesce(p_country, '')) ~ '^[A-Z]{2}$' and upper(p_country) not in ('XX','T1') then upper(p_country) else '' end,
          case when p_device in ('mobile','tablet') then p_device else 'desktop' end, p_visitor);
  if random() < 0.01 then delete from public.page_views where created_at < now() - interval '120 days'; end if;
end $$;
revoke all on function public.track_view(text, text, text, text, text, text) from public;
grant execute on function public.track_view(text, text, text, text, text, text) to anon, authenticated;

-- numbers for the Dashboard (staff only)
create or replace function public.dash_stats(p_site text, p_days int default 30, p_tz text default 'UTC')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  n int := least(greatest(coalesce(p_days, 30), 1), 90);
  tz text := case when p_tz in (select name from pg_timezone_names) then p_tz else 'UTC' end;
  d0 date := (now() at time zone (case when p_tz in (select name from pg_timezone_names) then p_tz else 'UTC' end))::date - (least(greatest(coalesce(p_days, 30), 1), 90) - 1);
  t0 timestamptz;
  tp timestamptz;
  res jsonb;
begin
  if not public.is_staff() then raise exception 'Staff only.'; end if;
  t0 := (d0::timestamp) at time zone tz;
  tp := ((d0 - n)::timestamp) at time zone tz;
  select jsonb_build_object(
    'days', n,
    'views',     (select count(*) from page_views where site = p_site and created_at >= t0),
    'visitors',  (select count(distinct visitor) from page_views where site = p_site and created_at >= t0),
    'prev_views',    (select count(*) from page_views where site = p_site and created_at >= tp and created_at < t0),
    'prev_visitors', (select count(distinct visitor) from page_views where site = p_site and created_at >= tp and created_at < t0),
    'live',      (select count(distinct visitor) from page_views where site = p_site and created_at > now() - interval '5 minutes'),
    'today',     (select count(distinct visitor) from page_views where site = p_site and created_at >= ((now() at time zone tz)::date::timestamp at time zone tz)),
    'returning', (select count(distinct v.visitor) from page_views v where v.site = p_site and v.created_at >= t0
                    and exists (select 1 from page_views o where o.site = p_site and o.visitor = v.visitor and o.created_at < t0)),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('d', g.d, 'views', coalesce(x.views, 0), 'visitors', coalesce(x.visitors, 0)) order by g.d), '[]')
              from generate_series(d0, (now() at time zone tz)::date, interval '1 day') g(d)
              left join (select (created_at at time zone tz)::date d, count(*) views, count(distinct visitor) visitors
                         from page_views where site = p_site and created_at >= t0 group by 1) x on x.d = g.d::date),
    'countries', (select coalesce(jsonb_agg(r), '[]') from (select country c, count(distinct visitor) visitors, count(*) views from page_views
                  where site = p_site and created_at >= t0 group by 1 order by 2 desc, 3 desc limit 15) r),
    'pages',     (select coalesce(jsonb_agg(r), '[]') from (select path p, count(*) views, count(distinct visitor) visitors from page_views
                  where site = p_site and created_at >= t0 group by 1 order by 2 desc limit 10) r),
    'sources',   (select coalesce(jsonb_agg(r), '[]') from (select ref s, count(distinct visitor) visitors from page_views
                  where site = p_site and created_at >= t0 group by 1 order by 2 desc limit 8) r),
    'devices',   (select coalesce(jsonb_agg(r), '[]') from (select device d, count(distinct visitor) visitors from page_views
                  where site = p_site and created_at >= t0 group by 1 order by 2 desc) r),
    'hours',     (select coalesce(jsonb_agg(jsonb_build_object('h', h, 'views', coalesce(c, 0)) order by h), '[]')
                  from generate_series(0, 23) h left join (select extract(hour from created_at at time zone tz)::int hh, count(*) c from page_views
                       where site = p_site and created_at >= t0 group by 1) z on z.hh = h)
  ) into res;
  return res;
end $$;
revoke all on function public.dash_stats(text, int, text) from public, anon;
grant execute on function public.dash_stats(text, int, text) to authenticated;
