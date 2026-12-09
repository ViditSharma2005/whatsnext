create table if not exists public.quote_generation_control (
  id smallint primary key default 1 check (id = 1),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.quote_generation_control (id, enabled) values (1, true) on conflict (id) do nothing;
alter table public.quote_generation_control enable row level security;
revoke all on public.quote_generation_control from anon, authenticated;
grant all on public.quote_generation_control to service_role;
