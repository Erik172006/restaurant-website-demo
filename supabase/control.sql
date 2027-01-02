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
  is_html      boolean not null default false,   -- true: the body is HTML written by the owner (cleaned by send-campaign)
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
