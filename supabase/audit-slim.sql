-- =====================================================================
--  Slimmer change history ("Activity & rollback")
--  * keeps only what changed (not the whole row / whole settings blob)
--  * merges quick edits of the same item by the same person (10 min) into ONE line
--  * a new item that is edited right after being added stays ONE "added" line
--  * edits that end up changing nothing leave no trace
--  * guest reviews are no longer logged (guests write them, not staff)
--  * old lines are removed automatically: older than 60 days, or beyond the newest 500 per website
-- =====================================================================
alter table public.audit_log add column if not exists label text not null default '';

drop trigger if exists audit_reviews on public.reviews;
delete from public.audit_log where table_name = 'reviews';

-- merge one flat "changed columns" pair into an earlier pair for the same item
create or replace function public._audit_merge(ex_old jsonb, ex_new jsonb, o jsonb, n jsonb, out r_old jsonb, out r_new jsonb)
language plpgsql immutable as $$
declare k text;
begin
  r_old := coalesce(ex_old, '{}'); r_new := coalesce(ex_new, '{}');
  for k in select jsonb_object_keys(coalesce(o, '{}') || coalesce(n, '{}')) loop
    if not ((r_old ? k) or (r_new ? k)) and (o ? k) then r_old := r_old || jsonb_build_object(k, o->k); end if;
    if n ? k then r_new := r_new || jsonb_build_object(k, n->k);
    elsif o ? k then r_new := r_new - k;            -- the key was removed by this change
    end if;
  end loop;
  for k in select jsonb_object_keys(r_old || r_new) loop
    if (r_old->k) is not distinct from (r_new->k) then r_old := r_old - k; r_new := r_new - k; end if;
  end loop;
end $$;
revoke all on function public._audit_merge(jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;

create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare o jsonb; n jsonb; fo jsonb; fn jsonb; s text; rid text; em text; lbl text; k text;
        od jsonb; nd jsonb; ex public.audit_log; m record; is_set boolean := (tg_table_name = 'settings');
begin
  if coalesce(current_setting('app.audit_off', true), '') = '1' then return coalesce(new, old); end if;
  if tg_op = 'DELETE' then o := to_jsonb(old); n := null;
  elsif tg_op = 'INSERT' then o := null; n := to_jsonb(new);
  else o := to_jsonb(old); n := to_jsonb(new); end if;
  fo := o; fn := n;
  s := coalesce(n->>'site', o->>'site', 'ember');
  rid := coalesce(n->>'id', o->>'id', s);
  lbl := left(coalesce(n->>'title', n->>'name', n->>'caption', o->>'title', o->>'name', o->>'caption', ''), 80);
  select email into em from auth.users where id = auth.uid();

  if tg_op = 'UPDATE' then
    -- keep only what really changed
    if is_set then
      od := '{}'; nd := '{}';
      for k in select jsonb_object_keys(coalesce(fo->'data', '{}') || coalesce(fn->'data', '{}')) loop
        if (fo->'data'->k) is distinct from (fn->'data'->k) then
          if (fo->'data') ? k then od := od || jsonb_build_object(k, fo->'data'->k); end if;
          if (fn->'data') ? k then nd := nd || jsonb_build_object(k, fn->'data'->k); end if;
        end if;
      end loop;
    else
      od := '{}'; nd := '{}';
      for k in select jsonb_object_keys(fo) loop
        if k in ('updated_at', 'created_at') then continue; end if;
        if (fo->k) is distinct from (fn->k) then od := od || jsonb_build_object(k, fo->k); nd := nd || jsonb_build_object(k, fn->k); end if;
      end loop;
    end if;
    if od = '{}' and nd = '{}' then return new; end if;          -- nothing really changed

    -- same person, same item, last 10 minutes: fold into that line
    select * into ex from public.audit_log
     where site = s and table_name = tg_table_name and row_id = rid and actor is not distinct from auth.uid()
       and rolled_back_at is null and note = '' and created_at > now() - interval '10 minutes'
     order by id desc limit 1;
    if found and coalesce(current_setting('app.audit_note', true), '') = '' then
      if ex.action = 'insert' then
        if is_set then
          update public.audit_log set new_data = jsonb_set(ex.new_data, '{data}', coalesce(ex.new_data->'data', '{}') || nd), created_at = now() where id = ex.id;
        else
          update public.audit_log set new_data = ex.new_data || nd, created_at = now() where id = ex.id;
        end if;
        return new;
      elsif ex.action = 'update' then
        if is_set then
          select * into m from public._audit_merge(ex.old_data->'data', ex.new_data->'data', od, nd);
          if m.r_old = '{}' and m.r_new = '{}' then delete from public.audit_log where id = ex.id;
          else update public.audit_log set old_data = jsonb_build_object('site', s, 'data', m.r_old), new_data = jsonb_build_object('site', s, 'data', m.r_new), created_at = now() where id = ex.id; end if;
        else
          select * into m from public._audit_merge(ex.old_data, ex.new_data, od, nd);
          if m.r_old = '{}' and m.r_new = '{}' then delete from public.audit_log where id = ex.id;
          else update public.audit_log set old_data = m.r_old, new_data = m.r_new, label = coalesce(nullif(lbl, ''), label), created_at = now() where id = ex.id; end if;
        end if;
        return new;
      end if;
    end if;
    if is_set then o := jsonb_build_object('site', s, 'data', od); n := jsonb_build_object('site', s, 'data', nd);
    else o := od; n := nd; end if;
  end if;

  insert into public.audit_log (site, table_name, row_id, action, old_data, new_data, actor, actor_email, note, label)
  values (s, tg_table_name, rid, lower(tg_op), o, n, auth.uid(), coalesce(em, ''), coalesce(current_setting('app.audit_note', true), ''), lbl);

  -- housekeeping (now and then): 60 days, newest 500 per website
  if random() < 0.05 then
    delete from public.audit_log where site = s and created_at < now() - interval '60 days';
    delete from public.audit_log where site = s and id < coalesce((select id from public.audit_log where site = s order by id desc offset 499 limit 1), 0);
  end if;
  return coalesce(new, old);
end $$;

-- rollback: an "update" line now holds only the changed columns, so put back only those
create or replace function public.rollback_audit(p_site text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = public as $$
declare e record; keycol text; cols text; n int := 0; pass int; pend bigint[]; cur bigint[];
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
          select string_agg(quote_ident(column_name), ',') into cols
            from information_schema.columns where table_schema = 'public' and table_name = e.table_name and column_name <> keycol and e.old_data ? column_name;
          if cols is not null then
            execute format('update public.%1$I t set (%2$s) = (select %2$s from jsonb_populate_record(null::public.%1$I, $1)) where t.%3$I::text = $2', e.table_name, cols, keycol) using e.old_data, e.row_id;
          end if;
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
        pend := pend || e.id;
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
