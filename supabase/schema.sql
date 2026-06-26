-- Feynman Method — sessions table.
-- Run this in the Supabase SQL Editor (Dashboard → SQL → New query).

create extension if not exists "pgcrypto";

create table if not exists public.sessions (
  id          uuid primary key default gen_random_uuid(),
  topic       text not null default '',
  ideas       jsonb not null default '[]'::jsonb,
  answers     jsonb not null default '{}'::jsonb,
  reports     jsonb,
  locks       jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- keep updated_at fresh on upsert/update
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists trg_sessions_touch on public.sessions;
create trigger trg_sessions_touch
  before update on public.sessions
  for each row execute function public.touch_updated_at();

-- Row Level Security.
-- This is a single-user personal app with no auth, so we allow the public
-- (anon) role full access. If you later add Supabase Auth, replace these
-- policies with per-user ones keyed on auth.uid().
alter table public.sessions enable row level security;

drop policy if exists "anon full access" on public.sessions;
create policy "anon full access" on public.sessions
  for all
  to anon
  using (true)
  with check (true);
