-- Crystal People (Lite): run this in the Supabase SQL editor.

create table if not exists public.reviews (
  id             uuid primary key default gen_random_uuid(),
  employee_id    text not null,
  employee_name  text not null,
  manager_id     text not null,
  manager_name   text not null,
  month          date not null,                       -- always the 1st of the month
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance     smallint not null check (attendance between 1 and 5),
  teamwork       smallint not null check (teamwork between 1 and 5),
  comment        text not null default '',
  ai_assisted    boolean not null default false,      -- was the comment drafted with the AI assistant?
  created_at     timestamptz not null default now(),
  -- one row per employee per month; resubmitting edits the review
  unique (employee_id, month)
);

create index if not exists reviews_month_idx on public.reviews (month);

-- Prototype access: the app uses hardcoded users, so there is no Supabase Auth.
-- The anon key is allowed to read/write this one table. For production, replace
-- with Supabase Auth + policies keyed on auth.uid() (see technical doc).
alter table public.reviews enable row level security;

create policy "prototype read"   on public.reviews for select to anon using (true);
create policy "prototype insert" on public.reviews for insert to anon with check (true);
create policy "prototype update" on public.reviews for update to anon using (true) with check (true);
