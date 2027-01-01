-- =====================================================================
--  Security hardening (safe to run more than once)
--  1) the public (anon) role can only do what the websites need
--  2) sites must exist in `sites` (no made-up site names)
--  3) size limits + a flood brake on the public forms
--  4) image uploads: size + type limit, no public file listing
--  5) staff permissions require two-step login (aal2) when it is turned on
-- =====================================================================

-- ---------- 1) what the public role may touch -------------------------
revoke all on all tables in schema public from anon;
grant select on public.settings, public.slides, public.menu_categories, public.menu_items,
               public.events, public.gallery, public.team_members, public.reviews to anon;
grant insert on public.reservations, public.subscribers, public.inquiries, public.reviews to anon;

-- staff-only functions: not for visitors (is_* / my_role stay open: the row rules call them)
revoke execute on function public.audit_trigger() from public, anon, authenticated;
revoke execute on function public.claim_owner(text) from public, anon;
revoke execute on function public.create_invite(text, text, integer, text) from public, anon;
revoke execute on function public.rollback_audit(text, bigint[]) from public, anon;
revoke execute on function public.accept_invite(text, text) from public, anon;
grant execute on function public.claim_owner(text) to authenticated;
grant execute on function public.create_invite(text, text, integer, text) to authenticated;
grant execute on function public.rollback_audit(text, bigint[]) to authenticated;
grant execute on function public.accept_invite(text, text) to authenticated;

-- ---------- 2) site names must be real -------------------------------
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reservations_site_fk') then
    alter table public.reservations add constraint reservations_site_fk foreign key (site) references public.sites(slug) on update cascade; end if;
  if not exists (select 1 from pg_constraint where conname = 'subscribers_site_fk') then
    alter table public.subscribers  add constraint subscribers_site_fk  foreign key (site) references public.sites(slug) on update cascade; end if;
  if not exists (select 1 from pg_constraint where conname = 'inquiries_site_fk') then
    alter table public.inquiries    add constraint inquiries_site_fk    foreign key (site) references public.sites(slug) on update cascade; end if;
  if not exists (select 1 from pg_constraint where conname = 'reviews_site_fk') then
    alter table public.reviews      add constraint reviews_site_fk      foreign key (site) references public.sites(slug) on update cascade; end if;
  if not exists (select 1 from pg_constraint where conname = 'campaigns_site_fk') then
    alter table public.campaigns    add constraint campaigns_site_fk    foreign key (site) references public.sites(slug) on update cascade; end if;
end $$;

-- ---------- 3) size limits + flood brake -----------------------------
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'reservations_len') then
    alter table public.reservations add constraint reservations_len check
      (char_length(name) <= 120 and char_length(email) <= 200 and char_length(phone) <= 40
       and char_length(res_time) <= 20 and char_length(notes) <= 1000) not valid; end if;
  if not exists (select 1 from pg_constraint where conname = 'subscribers_len') then
    alter table public.subscribers add constraint subscribers_len check
      (char_length(email) between 5 and 200 and email like '%_@_%.__%') not valid; end if;
  if not exists (select 1 from pg_constraint where conname = 'inquiries_len') then
    alter table public.inquiries add constraint inquiries_len check
      (char_length(name) <= 120 and char_length(email) <= 200 and char_length(phone) <= 40
       and char_length(recipient) <= 200 and char_length(message) <= 2000) not valid; end if;
  if not exists (select 1 from pg_constraint where conname = 'reviews_len') then
    alter table public.reviews add constraint reviews_len check
      (char_length(name) <= 120 and char_length(body) <= 2000) not valid; end if;
end $$;

-- visitors (anon) may not send more than 40 entries per site per 10 minutes into one form
create or replace function public.flood_brake() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if coalesce(auth.role(), 'anon') = 'anon' then
    execute format('select count(*) from public.%I where site = $1 and created_at > now() - interval ''10 minutes''', tg_table_name)
      into n using new.site;
    if n >= 40 then
      raise exception 'Too many requests right now. Please try again in a few minutes.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.flood_brake() from public, anon, authenticated;

drop trigger if exists flood_brake on public.reservations;
create trigger flood_brake before insert on public.reservations for each row execute function public.flood_brake();
drop trigger if exists flood_brake on public.subscribers;
create trigger flood_brake before insert on public.subscribers for each row execute function public.flood_brake();
drop trigger if exists flood_brake on public.inquiries;
create trigger flood_brake before insert on public.inquiries for each row execute function public.flood_brake();
drop trigger if exists flood_brake on public.reviews;
create trigger flood_brake before insert on public.reviews for each row execute function public.flood_brake();

-- ---------- 4) image uploads -----------------------------------------
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif']
 where id = 'media';
drop policy if exists "media read" on storage.objects;     -- pictures stay public by link, but nobody can list the folder
create policy "media staff list" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_staff());

-- ---------- 5) two-step login enforced by the database ----------------
-- true when the session finished the 2FA code, or when the person has no 2FA turned on yet
create or replace function public._aal_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
grant execute on function public._aal_ok() to anon, authenticated;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public._aal_ok() and exists (select 1 from public.staff where user_id = auth.uid())
$$;
create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = public as $$
  select public._aal_ok() and exists (select 1 from public.staff where user_id = auth.uid() and role in ('owner','manager'))
$$;
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select public._aal_ok() and exists (select 1 from public.staff where user_id = auth.uid() and role = 'owner')
$$;
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid() and public._aal_ok()
$$;

revoke execute on function public._aal_ok() from public, anon, authenticated;
alter table public.campaigns add column if not exists started_at timestamptz;
