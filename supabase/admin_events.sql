-- Run after schema.sql in the Supabase SQL Editor.
create table if not exists public.scheduled_events (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  category text not null check (category in ('assessment', 'hackathon', 'other')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  link text,
  description text check (description is null or char_length(description) <= 2000),
  venue text check (venue is null or char_length(venue) <= 200),
  organizer text check (organizer is null or char_length(organizer) <= 200),
  banner boolean not null default false,
  purge_after timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint scheduled_events_end_after_start check (end_at > start_at),
  constraint scheduled_events_purge_after_end check (purge_after >= end_at)
);

create index if not exists scheduled_events_start_end_idx
  on public.scheduled_events (start_at, end_at);
create index if not exists scheduled_events_purge_after_idx
  on public.scheduled_events (purge_after);

create table if not exists public.admin_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  action text not null check (char_length(action) between 1 and 80),
  ip_address text not null,
  details jsonb not null default '{}'::jsonb
);

create index if not exists admin_logs_created_at_idx
  on public.admin_logs (created_at desc);

alter table public.scheduled_events enable row level security;
alter table public.admin_logs enable row level security;

revoke all on public.scheduled_events, public.admin_logs from anon, authenticated;
grant all on public.scheduled_events, public.admin_logs to service_role;
grant usage, select on sequence public.admin_logs_id_seq to service_role;
