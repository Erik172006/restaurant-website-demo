-- =====================================================================
--  Ember & Olive Kitchen & Bar — database (Supabase / PostgreSQL)
--  Safe to run more than once.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.settings (
  site       text primary key default 'ember',
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.slides (
  id         bigint generated always as identity primary key,
  title      text not null default '',
  subtitle   text not null default '',
  image_url  text not null default '',
  cta_label  text not null default '',
  cta_link   text not null default '',
  sort       int  not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_categories (
  id          bigint generated always as identity primary key,
  name        text not null,
  description text not null default '',
  sort        int  not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.menu_items (
  id          bigint generated always as identity primary key,
  category_id bigint not null references public.menu_categories(id) on delete cascade,
  name        text not null,
  description text not null default '',
  price       numeric(10,2),
  image_url   text not null default '',
  tags        text[] not null default '{}',
  sort        int  not null default 0,
  available   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  title       text not null,
  event_date  date,
  event_time  text not null default '',
  description text not null default '',
  image_url   text not null default '',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.gallery (
  id         bigint generated always as identity primary key,
  image_url  text not null,
  caption    text not null default '',
  sort       int  not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reservations (
  id         bigint generated always as identity primary key,
  name       text not null check (char_length(name) between 1 and 120),
  email      text not null default '' check (char_length(email) <= 200),
  phone      text not null check (char_length(phone) between 3 and 40),
  res_date   date not null,
  res_time   text not null check (char_length(res_time) <= 20),
  guests     int  not null check (guests between 1 and 30),
  notes      text not null default '' check (char_length(notes) <= 1000),
  status     text not null default 'new' check (status in ('new','confirmed','declined','done')),
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
alter table public.reservations add column if not exists notified_at timestamptz;

create table if not exists public.subscribers (
  id         bigint generated always as identity primary key,
  email      text not null unique check (char_length(email) between 5 and 200),
  created_at timestamptz not null default now()
);

-- Staff = people who can log in to the admin panel.
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text not null,
  full_name  text not null default '',
  role       text not null check (role in ('owner','manager','editor')),
  created_at timestamptz not null default now()
);

-- Invite links. The token is the secret part of the link.
create table if not exists public.invites (
  id         bigint generated always as identity primary key,
  token      text not null unique,
  role       text not null check (role in ('owner','manager','editor')),
  email      text not null default '',
  note       text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  used_by    uuid references auth.users(id) on delete set null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);


-- ---------- Several websites in one project (multi-site) ---------------
-- Every content row belongs to a website ("site"). Existing rows become site 'ember'.

create table if not exists public.sites (
  slug       text primary key check (slug ~ '^[a-z0-9-]{2,40}$'),
  name       text not null,
  url        text not null default '',
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['slides','menu_categories','menu_items','events','gallery','reservations','subscribers'] loop
    execute format('alter table public.%I add column if not exists site text not null default %L', t, 'ember');
    execute format('create index if not exists %I on public.%I (site)', t || '_site_idx', t);
  end loop;
end $$;

-- settings used to be a single row (id = 1); now one row per site
alter table public.settings add column if not exists site text not null default 'ember';
alter table public.settings drop constraint if exists settings_id_check;
alter table public.settings drop constraint if exists settings_pkey;
alter table public.settings add primary key (site);

-- the same email may subscribe to different websites
alter table public.subscribers drop constraint if exists subscribers_email_key;
create unique index if not exists subscribers_site_email_idx on public.subscribers (site, lower(email));

insert into public.sites(slug, name) values ('ember', 'Ember & Olive Kitchen & Bar') on conflict (slug) do nothing;

-- ---------- Helper functions -----------------------------------------

create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid()
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role in ('owner','manager'))
$$;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'owner')
$$;

-- First-time setup: the very first person to call this becomes Owner.
-- Works only while there is no staff at all.
create or replace function public.claim_owner(p_name text default '')
returns text language plpgsql security definer set search_path = public as $$
declare v_email text;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  perform pg_advisory_xact_lock(424242);
  if exists (select 1 from public.staff) then
    raise exception 'Setup is already finished. Ask the owner for an invite link.';
  end if;
  select email into v_email from auth.users where id = auth.uid();
  insert into public.staff(user_id, email, full_name, role)
  values (auth.uid(), coalesce(v_email,''), coalesce(p_name,''), 'owner');
  return 'owner';
end $$;

create or replace function public.setup_needed()
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.staff)
$$;

-- Create an invite link token. Owner: any role. Manager: editor only.
create or replace function public.create_invite(p_role text, p_email text default '', p_days int default 7, p_note text default '')
returns text language plpgsql security definer set search_path = public as $$
declare v_token text; v_my text;
begin
  v_my := public.my_role();
  if v_my is null or v_my = 'editor' then raise exception 'Not allowed'; end if;
  if p_role not in ('owner','manager','editor') then raise exception 'Bad role'; end if;
  if v_my = 'manager' and p_role <> 'editor' then
    raise exception 'Managers can only invite editors';
  end if;
  v_token := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  insert into public.invites(token, role, email, note, created_by, expires_at)
  values (v_token, p_role, lower(trim(coalesce(p_email,''))), coalesce(p_note,''), auth.uid(),
          now() + make_interval(days => greatest(1, least(coalesce(p_days,7), 30))));
  return v_token;
end $$;

-- Public: check an invite link before signing up.
create or replace function public.invite_info(p_token text)
returns table(role text, email text, valid boolean, reason text)
language plpgsql stable security definer set search_path = public as $$
declare r public.invites;
begin
  select * into r from public.invites where token = p_token;
  if not found then return query select null::text, null::text, false, 'This invite link is not valid.'; return; end if;
  if r.used_at is not null then return query select r.role, r.email, false, 'This invite link was already used.'; return; end if;
  if r.expires_at < now() then return query select r.role, r.email, false, 'This invite link has expired. Ask for a new one.'; return; end if;
  return query select r.role, r.email, true, ''::text;
end $$;

-- Logged-in user redeems the invite → becomes staff.
create or replace function public.accept_invite(p_token text, p_name text default '')
returns text language plpgsql security definer set search_path = public as $$
declare r public.invites; v_email text;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  select * into r from public.invites where token = p_token for update;
  if not found then raise exception 'This invite link is not valid.'; end if;
  if r.used_at is not null then raise exception 'This invite link was already used.'; end if;
  if r.expires_at < now() then raise exception 'This invite link has expired.'; end if;
  select email into v_email from auth.users where id = auth.uid();
  if r.email <> '' and lower(r.email) <> lower(v_email) then
    raise exception 'This invite is for %. Please sign up with that email.', r.email;
  end if;
  insert into public.staff(user_id, email, full_name, role)
  values (auth.uid(), v_email, coalesce(p_name,''), r.role)
  on conflict (user_id) do update set role = excluded.role,
    full_name = case when excluded.full_name <> '' then excluded.full_name else public.staff.full_name end;
  update public.invites set used_by = auth.uid(), used_at = now() where id = r.id;
  return r.role;
end $$;

-- ---------- Row Level Security ---------------------------------------

alter table public.settings        enable row level security;
alter table public.slides          enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items      enable row level security;
alter table public.events          enable row level security;
alter table public.gallery         enable row level security;
alter table public.reservations    enable row level security;
alter table public.subscribers     enable row level security;
alter table public.staff           enable row level security;
alter table public.invites         enable row level security;
alter table public.sites           enable row level security;

do $$
declare t text; p record;
begin
  -- drop old policies so this file can be re-run
  for p in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('settings','slides','menu_categories','menu_items','events','gallery','reservations','subscribers','staff','invites','sites')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Settings: everyone reads, owner/manager edit
create policy "settings read"  on public.settings for select using (true);
create policy "settings write" on public.settings for all using (public.is_manager()) with check (public.is_manager());

-- Content: public sees active rows, any staff member edits
create policy "slides read"  on public.slides for select using (active or public.is_staff());
create policy "slides write" on public.slides for all using (public.is_staff()) with check (public.is_staff());

create policy "cats read"  on public.menu_categories for select using (active or public.is_staff());
create policy "cats write" on public.menu_categories for all using (public.is_staff()) with check (public.is_staff());

create policy "items read"  on public.menu_items for select using (true);
create policy "items write" on public.menu_items for all using (public.is_staff()) with check (public.is_staff());

create policy "events read"  on public.events for select using (active or public.is_staff());
create policy "events write" on public.events for all using (public.is_staff()) with check (public.is_staff());

create policy "gallery read"  on public.gallery for select using (true);
create policy "gallery write" on public.gallery for all using (public.is_staff()) with check (public.is_staff());

-- Reservations: anyone can send one, only staff can see/update
create policy "res insert" on public.reservations for insert with check (status = 'new');
create policy "res read"   on public.reservations for select using (public.is_staff());
create policy "res update" on public.reservations for update using (public.is_staff()) with check (public.is_staff());
create policy "res delete" on public.reservations for delete using (public.is_manager());

-- Websites list: staff see it, owner manages it
create policy "sites read"  on public.sites for select using (public.is_staff());
create policy "sites write" on public.sites for all using (public.is_owner()) with check (public.is_owner());

-- Newsletter
create policy "subs insert" on public.subscribers for insert with check (true);
create policy "subs read"   on public.subscribers for select using (public.is_manager());
create policy "subs delete" on public.subscribers for delete using (public.is_manager());

-- Staff: staff can see the team; owner changes roles / removes people (not themselves)
create policy "staff read"   on public.staff for select using (public.is_staff());
create policy "staff update" on public.staff for update using (public.is_owner() or user_id = auth.uid())
  with check (public.is_owner() or (user_id = auth.uid() and role = public.my_role()));
create policy "staff delete" on public.staff for delete using (public.is_owner() and user_id <> auth.uid());

-- Invites: owner/manager see and revoke (creation goes through create_invite)
create policy "inv read"   on public.invites for select using (public.is_manager());
create policy "inv delete" on public.invites for delete using (public.is_manager());

-- Function permissions
revoke all on function public.claim_owner(text)                  from public, anon;
revoke all on function public.create_invite(text,text,int,text)  from public, anon;
revoke all on function public.accept_invite(text,text)           from public, anon;
grant execute on function public.claim_owner(text)                 to authenticated;
grant execute on function public.create_invite(text,text,int,text) to authenticated;
grant execute on function public.accept_invite(text,text)          to authenticated;
grant execute on function public.invite_info(text)                 to anon, authenticated;
grant execute on function public.setup_needed()                    to anon, authenticated;

-- ---------- Table permissions (needed on newer Supabase projects) ------
-- Row-level security above still decides who can do what.
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.slides, public.menu_categories, public.menu_items,
               public.events, public.gallery to anon, authenticated;
grant insert on public.reservations, public.subscribers to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- ---------- Image storage (free 1 GB) --------------------------------

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media read"   on storage.objects;
drop policy if exists "media insert" on storage.objects;
drop policy if exists "media update" on storage.objects;
drop policy if exists "media delete" on storage.objects;
create policy "media read"   on storage.objects for select using (bucket_id = 'media');
create policy "media insert" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_staff());
create policy "media update" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_staff());
create policy "media delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_staff());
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

-- starter content is not written to the activity history
select set_config('app.audit_off', '1', false);

-- =====================================================================
--  Starter content (only added when the tables are empty)
-- =====================================================================
insert into public.sites(slug, name) values ('ember', 'Ember & Olive Kitchen & Bar') on conflict (slug) do nothing;
insert into public.settings(site, data) values ('ember', '{"name":"Ember & Olive Kitchen & Bar","short_name":"Ember & Olive","tagline":"Fire-roasted. Olive-oiled. Made to share.","intro":"A Mediterranean kitchen and bar on the harbor — mezze for the table, wood-fired meats and fish, handmade pasta, and cocktails built around citrus and herbs.","about_title":"A little taste of the Mediterranean on Harbor Street","about_text":"Ember & Olive is a neighborhood kitchen where Greek, Lebanese, Turkish and Italian cooking meet an easy harbor-town pace. We bake our bread daily, roast over open flame, and pour wines and cocktails chosen to make every plate better.\n\nSettle in on the patio, catch live music on Fridays, and share a table of mezze with the people you love.","phone":"+1 555-010-0142","email":"hello@emberandolive.example","address":"250 Harbor Street, Bayview, FL 33000","maps_link":"","hours":"Tuesday – Sunday: 5:00 PM – 10:00 PM\nMonday: Closed","price_range":"$30–70 per person","features":"Patio seating\nLive music Fridays\nFull bar\nHigh chairs & children''s menu","announcement":"Demo restaurant · Open Tuesday – Sunday, 5–10 PM · Reservations 555-010-0142","announcement_active":true,"google_rating":"","google_reviews":"","facebook_rating":"","facebook_reviews":"","facebook_url":"","tripadvisor_url":"","instagram_url":"","award":"","menu_notes":"An 18% gratuity may be added to parties of 6 or more.\nChildren''s menu available.\nPlease tell us about any allergies.","reservation_url":"","reservation_embed":false,"reservation_note":"Reservations are confirmed by email or phone. For parties larger than 8, please call us."}'::jsonb)
  on conflict (site) do nothing;

do $seed$
declare c bigint;
begin
  if not exists (select 1 from public.slides where site = 'ember') then
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('ember', 'Fire-roasted. Olive-oiled.', 'A Mediterranean kitchen and bar made for sharing — on Harbor Street.', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1600&q=75', 'Reserve a table', '#reserve', 1, true);
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('ember', 'Citrus, herbs & good cocktails', 'Spritzes, small-batch spirits and a short, well-chosen wine list.', 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1600&q=75', 'See the menu', '#menu', 2, true);
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('ember', 'Baked daily, grilled to order', 'Fresh flatbread, wood-fired meats and the catch of the day.', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1600&q=75', 'Explore the menu', '#menu', 3, true);
    insert into public.slides(site, title, subtitle, image_url, cta_label, cta_link, sort, active) values ('ember', 'Patio nights & live music', 'Outdoor tables, good company and live music every Friday.', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=75', 'Plan your visit', '#visit', 4, true);
  end if;

  if not exists (select 1 from public.menu_categories where site = 'ember') then
    insert into public.menu_categories(site, name, description, sort) values ('ember', 'Mezze', 'Made for sharing.', 1) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Hummus & Warm Pita', 'Chickpea, tahini, lemon, smoked paprika, olive oil.', 11, array['vegan','house-made']::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Baba Ghanoush', 'Fire-roasted eggplant, garlic, tahini, pomegranate.', 12, array['vegan']::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Whipped Feta', 'Honey, chili flakes, toasted pistachio, grilled flatbread.', 13, array['vegetarian']::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Grilled Halloumi', 'Charred lemon, mint, honey-thyme drizzle.', 14, array['vegetarian']::text[], 4, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Crispy Calamari', 'Lemon aioli, pickled peppers, parsley.', 16, array[]::text[], 5, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Lamb Meatballs', 'Spiced lamb, tomato-cumin sauce, yogurt, herbs.', 16, array[]::text[], 6, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Mezze Board', 'Hummus, baba ghanoush, olives, dolmas, feta, flatbread.', 24, array['signature']::text[], 7, '');
    insert into public.menu_categories(site, name, description, sort) values ('ember', 'Salads & Soup', '', 2) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Soup of the Day', 'Ask your server for today''s soup.', 8, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Greek Salad', 'Tomato, cucumber, red onion, olives, feta, oregano, olive oil.', 12, array['vegetarian']::text[], 2, 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=400&q=75');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Fattoush', 'Romaine, radish, mint, sumac, crisp pita, pomegranate dressing.', 12, array['vegan']::text[], 3, 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=400&q=75');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Roasted Beet & Citrus', 'Orange, goat cheese, pistachio, arugula, honey vinaigrette.', 13, array['vegetarian']::text[], 4, '');
    insert into public.menu_categories(site, name, description, sort) values ('ember', 'From the Fire', 'Grilled over open flame.', 3) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Chicken Souvlaki', 'Marinated chicken skewers, tzatziki, lemon potatoes.', 24, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Lamb Kofta', 'Spiced ground lamb, grilled onions, herb salad, garlic yogurt.', 27, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Ember Rib Eye', '14 oz. rib eye, rosemary butter, charred broccolini.', 46, array['signature']::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Whole Branzino', 'Wood-grilled, lemon, capers, olive oil, fennel salad.', 38, array[]::text[], 4, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Catch of the Day', 'Ask your server — grilled, with charred lemon and herbs.', 36, array[]::text[], 5, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Grilled Vegetable Platter', 'Seasonal vegetables, romesco, almonds, herb oil.', 22, array['vegan']::text[], 6, '');
    insert into public.menu_categories(site, name, description, sort) values ('ember', 'Pasta & Rice', '', 4) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Handmade Pappardelle', 'Slow-braised lamb ragù, mint, Pecorino.', 26, array[]::text[], 1, 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=400&q=75');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Lemon Orzo with Shrimp', 'Garlic, white wine, lemon, dill, feta.', 27, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Saffron Seafood Rice', 'Shrimp, mussels, calamari, saffron, peppers.', 32, array[]::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Mushroom Spanakorizo', 'Spinach rice, wild mushrooms, dill, lemon.', 21, array['vegan']::text[], 4, '');
    insert into public.menu_categories(site, name, description, sort) values ('ember', 'Sides', '', 5) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Lemon Potatoes', '', 8, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Charred Broccolini', '', 9, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Herbed Rice', '', 7, array[]::text[], 3, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Warm Pita', '', 5, array[]::text[], 4, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Marinated Olives', '', 7, array[]::text[], 5, '');
    insert into public.menu_categories(site, name, description, sort) values ('ember', 'Desserts', '', 6) returning id into c;
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Baklava', 'Pistachio, honey, orange blossom.', 10, array[]::text[], 1, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Greek Yogurt Panna Cotta', 'Thyme honey, berries.', 10, array[]::text[], 2, '');
    insert into public.menu_items(site, category_id, name, description, price, tags, sort, image_url) values ('ember', c, 'Olive Oil Cake', 'Citrus glaze, whipped mascarpone.', 10, array[]::text[], 3, '');
  end if;

  if not exists (select 1 from public.events where site = 'ember') then
    insert into public.events(site, title, event_date, event_time, description, image_url) values ('ember', 'Live Music Fridays', null, 'Fridays, evening', 'Live music on the patio every Friday night. Call us for this week''s lineup.', 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=900&q=75');
    insert into public.events(site, title, event_date, event_time, description, image_url) values ('ember', 'Private Parties & Groups', null, 'Tue – Sun', 'Celebrating something? We host birthdays, rehearsal dinners and group dinners. Call us to plan your menu.', 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=75');
  end if;

  if not exists (select 1 from public.gallery where site = 'ember') then
    insert into public.gallery(site, image_url, caption, sort) values ('ember', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=75', 'Dinner at Ember & Olive', 1);
    insert into public.gallery(site, image_url, caption, sort) values ('ember', 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=900&q=75', 'The bar', 2);
    insert into public.gallery(site, image_url, caption, sort) values ('ember', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=75', 'From the fire', 3);
    insert into public.gallery(site, image_url, caption, sort) values ('ember', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=75', 'The dining room', 4);
    insert into public.gallery(site, image_url, caption, sort) values ('ember', 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=75', 'Fresh pasta', 5);
    insert into public.gallery(site, image_url, caption, sort) values ('ember', 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=900&q=75', 'Garden-fresh salads', 6);
  end if;
end $seed$;

select set_config('app.audit_off', '', false);
