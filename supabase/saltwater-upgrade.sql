-- Saltwater upgrade: new website features (team, reviews, private dining & gift cards).
-- Run once in the Supabase SQL Editor. Safe to run again.

-- =====================================================================
--  New website features: team & chef profiles, guest reviews,
--  private-dining / gift-card requests.   (safe to run more than once)
-- =====================================================================
create table if not exists public.team_members (
  id         bigint generated always as identity primary key,
  site       text not null default 'ember',
  name       text not null check (char_length(name) between 1 and 120),
  role       text not null default '' check (char_length(role) <= 120),
  bio        text not null default '' check (char_length(bio) <= 1200),
  image_url  text not null default '',
  sort       int  not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id         bigint generated always as identity primary key,
  site       text not null default 'ember',
  name       text not null check (char_length(name) between 1 and 80),
  rating     int  not null check (rating between 1 and 5),
  body       text not null check (char_length(body) between 1 and 1000),
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id         bigint generated always as identity primary key,
  site       text not null default 'ember',
  kind       text not null check (kind in ('private','gift')),
  name       text not null check (char_length(name) between 1 and 120),
  email      text not null default '' check (char_length(email) <= 200),
  phone      text not null default '' check (char_length(phone) <= 60),
  event_date date,
  guests     int,
  amount     numeric(10,2),
  recipient  text not null default '' check (char_length(recipient) <= 120),
  message    text not null default '' check (char_length(message) <= 2000),
  status     text not null default 'new' check (status in ('new','contacted','done')),
  created_at timestamptz not null default now()
);

create index if not exists team_members_site_idx on public.team_members (site);
create index if not exists reviews_site_idx      on public.reviews (site);
create index if not exists inquiries_site_idx    on public.inquiries (site);

alter table public.team_members enable row level security;
alter table public.reviews      enable row level security;
alter table public.inquiries    enable row level security;

drop policy if exists "team read"     on public.team_members;
drop policy if exists "team write"    on public.team_members;
drop policy if exists "reviews read"  on public.reviews;
drop policy if exists "reviews send"  on public.reviews;
drop policy if exists "reviews edit"  on public.reviews;
drop policy if exists "inq insert"    on public.inquiries;
drop policy if exists "inq read"      on public.inquiries;
drop policy if exists "inq update"    on public.inquiries;
drop policy if exists "inq delete"    on public.inquiries;

create policy "team read"  on public.team_members for select using (active or public.is_staff());
create policy "team write" on public.team_members for all using (public.is_staff()) with check (public.is_staff());

-- Reviews: guests can send one (it stays hidden until staff approve it)
create policy "reviews read" on public.reviews for select using (approved or public.is_staff());
create policy "reviews send" on public.reviews for insert with check (approved = false);
create policy "reviews edit" on public.reviews for all using (public.is_staff()) with check (public.is_staff());

-- Private dining & gift card requests: anyone can send, only staff can read
create policy "inq insert" on public.inquiries for insert with check (status = 'new');
create policy "inq read"   on public.inquiries for select using (public.is_staff());
create policy "inq update" on public.inquiries for update using (public.is_staff()) with check (public.is_staff());
create policy "inq delete" on public.inquiries for delete using (public.is_manager());

grant select on public.team_members, public.reviews to anon, authenticated;
grant insert on public.reviews, public.inquiries to anon;
grant select, insert, update, delete on public.team_members, public.reviews, public.inquiries to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- Two buttons per home slide (the second one is optional)
alter table public.slides add column if not exists cta2_label text not null default '';
alter table public.slides add column if not exists cta2_link  text not null default '';

-- ============================================================================
--  Activity history + rollback, mailing campaigns, unsubscribe link.
--  Run once in the Supabase SQL Editor. Safe to run again.
-- ============================================================================

-- ---------- Activity history (one list per website: every row has its own "site") ----------
create table if not exists public.audit_log (
  id             bigint generated always as identity primary key,
  site           text not null default 'ember',
  table_name     text not null,
  row_id         text,
  action         text not null check (action in ('insert','update','delete')),
  old_data       jsonb,
  new_data       jsonb,
  actor          uuid,
  actor_email    text not null default '',
  note           text not null default '',
  rolled_back_at timestamptz,
  created_at     timestamptz not null default now()
);
create index if not exists audit_log_site_idx on public.audit_log (site, id desc);
alter table public.audit_log enable row level security;
drop policy if exists "audit read" on public.audit_log;
create policy "audit read" on public.audit_log for select using (public.is_manager());
grant select on public.audit_log to authenticated;

-- writes one history line after every insert / update / delete on the website content tables
create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; s text; rid text; em text;
begin
  if coalesce(current_setting('app.audit_off', true), '') = '1' then return coalesce(new, old); end if;   -- bulk fixes done by this script itself
  if tg_op = 'DELETE' then o := to_jsonb(old); n := null;
  elsif tg_op = 'INSERT' then o := null; n := to_jsonb(new);
  else o := to_jsonb(old); n := to_jsonb(new);
    if (o - 'updated_at') = (n - 'updated_at') then return new; end if;   -- nothing really changed
  end if;
  s := coalesce(n->>'site', o->>'site', 'ember');
  rid := coalesce(n->>'id', o->>'id', s);                                    -- "settings" has no id: its key is the site
  select email into em from auth.users where id = auth.uid();
  insert into public.audit_log (site, table_name, row_id, action, old_data, new_data, actor, actor_email, note)
  values (s, tg_table_name, rid, lower(tg_op), o, n, auth.uid(), coalesce(em, ''), coalesce(current_setting('app.audit_note', true), ''));
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['settings','slides','menu_categories','menu_items','events','gallery','team_members','reviews'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists audit_%1$s on public.%1$I', t);
      execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I for each row execute function public.audit_trigger()', t);
    end if;
  end loop;
end $$;

-- Undo the given history lines of one website (newest first). Managers only.
create or replace function public.rollback_audit(p_site text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare e record; keycol text; cols text; n int := 0; pass int; pend bigint[]; cur bigint[]; fin bool;
begin
  if not public.is_manager() then raise exception 'Only the owner or a manager can roll back changes.'; end if;
  cur := p_ids;
  for pass in 1..3 loop
    pend := '{}';
    for e in select * from public.audit_log where site = p_site and id = any(cur) and rolled_back_at is null order by id desc loop
      keycol := case when e.table_name = 'settings' then 'site' else 'id' end;
      select string_agg(quote_ident(column_name), ',') into cols
        from information_schema.columns where table_schema = 'public' and table_name = e.table_name and column_name <> keycol;
      perform set_config('app.audit_note', 'Rollback of change #' || e.id, true);
      begin
        if e.action = 'insert' then
          execute format('delete from public.%I where %I::text = $1', e.table_name, keycol) using e.row_id;
        elsif e.action = 'update' and e.table_name = 'settings' then
          -- put back only the settings this change touched, so later edits of other settings stay
          update public.settings set updated_at = now(), data = (
              data - coalesce((select array_agg(c.k) from (
                  select k from jsonb_object_keys(coalesce(e.old_data->'data', '{}'::jsonb) || coalesce(e.new_data->'data', '{}'::jsonb)) k
                  where (e.old_data->'data'->k) is distinct from (e.new_data->'data'->k)) c), '{}'::text[])
            ) || coalesce((select jsonb_object_agg(c.k, e.old_data->'data'->c.k) from (
                  select k from jsonb_object_keys(coalesce(e.old_data->'data', '{}'::jsonb) || coalesce(e.new_data->'data', '{}'::jsonb)) k
                  where (e.old_data->'data'->k) is distinct from (e.new_data->'data'->k)) c
                  where (e.old_data->'data') ? c.k), '{}'::jsonb)
          where site = e.row_id;
        elsif e.action = 'update' then
          execute format('update public.%1$I t set (%2$s) = (select %2$s from jsonb_populate_record(null::public.%1$I, $1)) where t.%3$I::text = $2', e.table_name, cols, keycol) using e.old_data, e.row_id;
        else
          if e.table_name = 'settings' then
            execute format('insert into public.%1$I select * from jsonb_populate_record(null::public.%1$I, $1) on conflict (site) do update set data = excluded.data, updated_at = now()', e.table_name) using e.old_data;
          else
            execute format('insert into public.%1$I overriding system value select * from jsonb_populate_record(null::public.%1$I, $1) on conflict (id) do nothing', e.table_name) using e.old_data;
          end if;
        end if;
        update public.audit_log set rolled_back_at = now() where id = e.id;
        n := n + 1;
      exception when foreign_key_violation then
        pend := pend || e.id;                                               -- try again after the others (e.g. category before its dishes)
      end;
    end loop;
    exit when pend = '{}';
    cur := pend;
  end loop;
  perform set_config('app.audit_note', '', true);
  return n;
end $$;
revoke all on function public.rollback_audit(text, bigint[]) from public, anon;
grant execute on function public.rollback_audit(text, bigint[]) to authenticated;

-- ---------- Mailing campaigns (messages to the mailing list) ----------
create table if not exists public.campaigns (
  id           bigint generated always as identity primary key,
  site         text not null default 'ember',
  subject      text not null check (char_length(subject) between 1 and 200),
  body         text not null default '',
  button_label text not null default '',
  button_link  text not null default '',
  audience     text not null default 'subscribers' check (audience in ('subscribers','all')),
  recipients   int  not null default 0,
  sent         int  not null default 0,
  failed       int  not null default 0,
  status       text not null default 'draft' check (status in ('draft','sending','sent','failed')),
  error        text not null default '',
  created_by   text not null default '',
  created_at   timestamptz not null default now(),
  sent_at      timestamptz
);
create index if not exists campaigns_site_idx on public.campaigns (site, id desc);
alter table public.campaigns enable row level security;
drop policy if exists "campaigns manage" on public.campaigns;
create policy "campaigns manage" on public.campaigns for all using (public.is_manager()) with check (public.is_manager());
grant select, insert, update, delete on public.campaigns to authenticated;

-- ---------- "Unsubscribe" link in every message ----------
create or replace function public.unsubscribe(p_id bigint, p_email text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from public.subscribers where id = p_id and lower(email) = lower(p_email);
  return found;
end $$;
grant execute on function public.unsubscribe(bigint, text) to anon, authenticated;

-- Ember & Olive: second hero button used to be fixed "View menu"; now it is editable like on Saltwater
do $$ begin
  perform set_config('app.audit_off', '1', true);
  update public.slides set cta2_label = 'View menu', cta2_link = '#menu' where site = 'ember' and coalesce(cta2_label, '') = '' and coalesce(cta2_link, '') = '';
  perform set_config('app.audit_off', '', true);
end $$;

select set_config('app.audit_off', '1', false);   -- starter content below is not written to the activity history

-- new text settings for the Saltwater site (keeps anything you already changed)
update public.settings set data = '{"private_title":"Your celebration, on the water","private_text":"Our covered deck seats up to 40 guests and our raw bar can be reserved for cocktail parties of 60. Tell us about your birthday, rehearsal dinner or company dinner and we will build a menu around it.","private_capacity":"Seats 40 · Cocktails for 60","gift_text":"Give someone an evening of oysters, grilled fish and a table by the water. Gift cards never expire and can be used on food and drinks.","gift_amounts":"50, 100, 150, 250","stat1_number":"12","stat1_label":"Years on the pier","stat2_number":"6","stat2_label":"Boats we buy from","stat3_number":"40","stat3_label":"Seats on the deck"}'::jsonb || data where site = 'saltwater';

-- second button on each Saltwater home slide (only where it is still empty)
update public.slides set cta2_label = 'Reserve a table', cta2_link = '#reserve' where site = 'saltwater' and cta2_label = '' and cta_link = '#menu';
update public.slides set cta2_label = 'See the menu', cta2_link = '#menu' where site = 'saltwater' and cta2_label = '' and cta_link <> '#menu';

-- website addresses (used by "View site" in the admin panel); only filled in where empty
update public.sites set url = 'https://erik172006.github.io/saltwater-demo/' where slug = 'saltwater' and coalesce(url, '') = '';
update public.sites set url = 'https://erik172006.github.io/restaurant-website-demo/' where slug = 'ember' and coalesce(url, '') = '';

do $seed$
begin
  if not exists (select 1 from public.team_members where site = 'saltwater') then
    insert into public.team_members(site, name, role, bio, image_url, sort) values ('saltwater', 'Marisol Vega', 'Executive Chef', 'Raised on the Gulf coast, Marisol builds the menu around whatever the boats bring in that morning. She keeps every dish short, bright and well seasoned.', 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=700&q=75', 1);
    insert into public.team_members(site, name, role, bio, image_url, sort) values ('saltwater', 'Theo Lindqvist', 'Raw Bar Master', 'Theo has shucked more than a quarter of a million oysters. Ask him which ones are best tonight.', 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=700&q=75', 2);
    insert into public.team_members(site, name, role, bio, image_url, sort) values ('saltwater', 'Priya Nair', 'Head of Bar', 'Priya writes the cocktail list with citrus, herbs and sea salt, and picks wines that love shellfish.', 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=700&q=75', 3);
    insert into public.team_members(site, name, role, bio, image_url, sort) values ('saltwater', 'Daniel Okafor', 'General Manager', 'Daniel makes sure every table feels looked after, from the first drink to the last bite of key lime pie.', 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=700&q=75', 4);
  end if;
  if not exists (select 1 from public.reviews where site = 'saltwater') then
    insert into public.reviews(site, name, rating, body, approved) values ('saltwater', 'Hannah R.', 5, 'The best oysters we have had on this coast. We sat on the deck as the sun went down and did not want to leave.', true);
    insert into public.reviews(site, name, rating, body, approved) values ('saltwater', 'Marcus T.', 5, 'Perfectly grilled snapper and a very kind team. We booked a private dinner for twelve and it was effortless.', true);
    insert into public.reviews(site, name, rating, body, approved) values ('saltwater', 'Elena & Paul', 5, 'Our anniversary dinner. The seafood tower, the key lime pie, the view. Everything was lovely.', true);
    insert into public.reviews(site, name, rating, body, approved) values ('saltwater', 'Josh B.', 4, 'Great lobster roll and cold beer. Come early on Saturdays, the live music fills the deck.', true);
  end if;
  if (select count(*) from public.gallery where site = 'saltwater') <= 4 then
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=75', 'Inside', 5);
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=75', 'Grilled salmon', 6);
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=75', 'Catch of the day', 7);
    insert into public.gallery(site, image_url, caption, sort) values ('saltwater', 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=75', 'Evening service', 8);
  end if;
end $seed$;

select set_config('app.audit_off', '', false);
