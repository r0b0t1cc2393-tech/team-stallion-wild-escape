-- Wild Escape — Supabase (Postgres) schema. Idempotent: safe to re-run.
-- Run this in the Supabase dashboard SQL editor FIRST, then:
--   npm run setup-keys     (SUPABASE_URL / ANON / SERVICE_ROLE keys)
--   npm run seed:supabase  (upserts real species/habitats/datasets/pins)

create table if not exists public.species (
  name    text primary key,
  payload jsonb not null
);
create table if not exists public.habitats (
  name    text primary key,
  payload jsonb not null
);
create table if not exists public.datasets (
  key     text primary key,
  payload jsonb not null
);
create table if not exists public.board_pins (
  id      text primary key,
  payload jsonb not null
);
create table if not exists public.predictions (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  species         text,
  habitat         text,
  status          text,
  risk_score      numeric,
  scenario        jsonb,
  top_alternative text,
  match_pct       numeric
);
create table if not exists public.chat_messages (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  question         text,
  provider         text,
  attachment_types text[] not null default '{}',
  attachment_count integer not null default 0
);

alter table public.species       enable row level security;
alter table public.habitats      enable row level security;
alter table public.datasets      enable row level security;
alter table public.board_pins    enable row level security;
alter table public.predictions   enable row level security;
alter table public.chat_messages enable row level security;

-- Public read for reference data only. No public INSERT/UPDATE/DELETE
-- anywhere: predictions + chat_messages are written by the server with
-- the service-role key, which bypasses RLS.
drop policy if exists "public read species"    on public.species;
drop policy if exists "public read habitats"   on public.habitats;
drop policy if exists "public read datasets"   on public.datasets;
drop policy if exists "public read board_pins" on public.board_pins;

create policy "public read species"    on public.species    for select to anon, authenticated using (true);
create policy "public read habitats"   on public.habitats   for select to anon, authenticated using (true);
create policy "public read datasets"   on public.datasets   for select to anon, authenticated using (true);
create policy "public read board_pins" on public.board_pins for select to anon, authenticated using (true);

grant usage on schema public to anon, authenticated, service_role;
grant select on public.species, public.habitats, public.datasets, public.board_pins to anon, authenticated;
grant all privileges on public.species, public.habitats, public.datasets, public.board_pins, public.predictions, public.chat_messages to service_role;
drop policy if exists "service role all species" on public.species; create policy "service role all species" on public.species for all to service_role using(true) with check(true);
drop policy if exists "service role all habitats" on public.habitats; create policy "service role all habitats" on public.habitats for all to service_role using(true) with check(true);
drop policy if exists "service role all datasets" on public.datasets; create policy "service role all datasets" on public.datasets for all to service_role using(true) with check(true);
drop policy if exists "service role all board_pins" on public.board_pins; create policy "service role all board_pins" on public.board_pins for all to service_role using(true) with check(true);
drop policy if exists "service role all predictions" on public.predictions; create policy "service role all predictions" on public.predictions for all to service_role using(true) with check(true);
drop policy if exists "service role all chat_messages" on public.chat_messages; create policy "service role all chat_messages" on public.chat_messages for all to service_role using(true) with check(true);
