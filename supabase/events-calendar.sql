-- Events: per-event switch for the "Add to calendar" button (default on). Run once in the Supabase SQL editor.
alter table public.events add column if not exists show_calendar boolean not null default true;
