-- Run once in the Supabase SQL editor.
create table if not exists public.rooms (
  code text primary key,
  version integer not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists rooms_updated_at on public.rooms (updated_at);

-- Browsers never touch this table: row level security is on with no policies,
-- so only the server's secret key can read or write rooms.
alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;
grant select, insert, update, delete on public.rooms to service_role;
