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
