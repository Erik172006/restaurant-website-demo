-- Mailing list: allow HTML messages (already applied to the live project)
alter table public.campaigns add column if not exists is_html boolean not null default false;
alter table public.campaigns add constraint campaigns_body_len check (char_length(body) <= 100000) not valid;
