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
