-- Learn-It PC Tools Roadmap schema (Phases 1-6).
-- Extends existing public.pc_parts and public.pc_builds without duplicating them.

-- 1. Extend existing public.pc_parts with normalized identity & provenance fields.
alter table public.pc_parts
  add column if not exists sku text,
  add column if not exists msrp_usd numeric(10, 2),
  add column if not exists specs_verified_at date not null default '2026-12-22';

update public.pc_parts
set msrp_usd = price_usd
where msrp_usd is null;

-- 2. Extend existing public.pc_builds with market, currency, budget, and selected offers.
alter table public.pc_builds
  add column if not exists market_code text not null default 'US',
  add column if not exists currency_code text not null default 'USD',
  add column if not exists target_budget numeric(12, 2),
  add column if not exists selected_offers jsonb not null default '{}'::jsonb;

-- 3. Markets & currency display configuration (public read).
create table if not exists public.markets (
  country_code text primary key
    check (country_code ~ '^[A-Z]{2}$'),
  name text not null,
  currency_code text not null
    check (currency_code ~ '^[A-Z]{3}$'),
  currency_symbol text not null,
  tax_display_mode text not null
    check (tax_display_mode in ('tax_excluded', 'tax_included')),
  tax_label text not null,
  regional_price_factor numeric(6, 4) not null default 1.0000
    check (regional_price_factor > 0),
  default_kwh_rate numeric(8, 4) not null
    check (default_kwh_rate >= 0),
  enabled boolean not null default true,
  sort_order integer not null default 0
);

alter table public.markets enable row level security;
revoke all privileges on table public.markets from public, anon, authenticated;
grant select on table public.markets to anon, authenticated;

drop policy if exists "Anyone can read markets" on public.markets;
create policy "Anyone can read markets"
  on public.markets for select
  to anon, authenticated
  using (true);

-- 4. Supported retailers directory per market (public read).
create table if not exists public.retailers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 1 and 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  market_code text not null references public.markets (country_code) on delete cascade,
  base_url text not null,
  search_url_template text not null,
  integration_type text not null
    check (integration_type in ('reference_directory', 'partner_feed', 'api')),
  shipping_note text not null,
  enabled boolean not null default true,
  sort_order integer not null default 0
);

create index if not exists retailers_market_sort_idx
  on public.retailers (market_code, sort_order);

alter table public.retailers enable row level security;
revoke all privileges on table public.retailers from public, anon, authenticated;
grant select on table public.retailers to anon, authenticated;

drop policy if exists "Anyone can read retailers" on public.retailers;
create policy "Anyone can read retailers"
  on public.retailers for select
  to anon, authenticated
  using (true);

-- 5. Exchange rates with source attribution & observation timestamp (public read).
create table if not exists public.exchange_rates (
  base_currency text not null
    check (base_currency ~ '^[A-Z]{3}$'),
  quote_currency text not null
    check (quote_currency ~ '^[A-Z]{3}$'),
  rate numeric(14, 6) not null check (rate > 0),
  source text not null,
  observed_at timestamptz not null default now(),
  primary key (base_currency, quote_currency)
);

alter table public.exchange_rates enable row level security;
revoke all privileges on table public.exchange_rates from public, anon, authenticated;
grant select on table public.exchange_rates to anon, authenticated;

drop policy if exists "Anyone can read exchange rates" on public.exchange_rates;
create policy "Anyone can read exchange rates"
  on public.exchange_rates for select
  to anon, authenticated
  using (true);

-- 6. Product offers per part, retailer, market, and condition (public read).
create table if not exists public.product_offers (
  id uuid primary key default gen_random_uuid(),
  part_id uuid not null references public.pc_parts (id) on delete cascade,
  retailer_id uuid not null references public.retailers (id) on delete cascade,
  market_code text not null references public.markets (country_code) on delete cascade,
  variant_label text not null,
  is_exact_match boolean not null default true,
  condition text not null default 'new'
    check (condition in ('new', 'used', 'refurbished')),
  price numeric(12, 2) check (price is null or price >= 0),
  currency_code text not null check (currency_code ~ '^[A-Z]{3}$'),
  shipping_cost numeric(10, 2) check (shipping_cost is null or shipping_cost >= 0),
  stock_status text not null default 'unknown'
    check (stock_status in ('in_stock', 'limited', 'out_of_stock', 'unknown')),
  price_status text not null
    check (price_status in ('verified_offer', 'cached_offer', 'estimate', 'unavailable')),
  source_url text not null,
  source_note text not null,
  checked_at timestamptz not null default now()
);

create unique index if not exists product_offers_unique_idx
  on public.product_offers (part_id, retailer_id, market_code, condition);

create index if not exists product_offers_market_part_idx
  on public.product_offers (market_code, part_id);

alter table public.product_offers enable row level security;
revoke all privileges on table public.product_offers from public, anon, authenticated;
grant select on table public.product_offers to anon, authenticated;

drop policy if exists "Anyone can read product offers" on public.product_offers;
create policy "Anyone can read product offers"
  on public.product_offers for select
  to anon, authenticated
  using (true);

-- 7. Curated benchmark results with test-rig and publisher provenance (public read).
create table if not exists public.benchmark_results (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 1 and 140 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  workload_type text not null
    check (workload_type in ('game', 'creator', 'productivity')),
  app_version text not null,
  gpu_slug text not null,
  test_cpu text not null,
  test_ram text not null,
  resolution text not null
    check (resolution in ('1080p', '1440p', '4K', 'Workstation')),
  preset text not null,
  upscaling text not null default 'Native',
  avg_fps numeric(7, 1) check (avg_fps is null or avg_fps >= 0),
  low_1pct_fps numeric(7, 1) check (low_1pct_fps is null or low_1pct_fps >= 0),
  metric_unit text not null default 'FPS',
  vram_usage_gb numeric(5, 1) check (vram_usage_gb is null or vram_usage_gb >= 0),
  driver_version text not null,
  source_publisher text not null,
  source_url text not null,
  tested_at date not null,
  sample_count integer not null default 1 check (sample_count >= 1),
  notes text
);

create index if not exists benchmark_results_lookup_idx
  on public.benchmark_results (gpu_slug, title, resolution);

alter table public.benchmark_results enable row level security;
revoke all privileges on table public.benchmark_results from public, anon, authenticated;
grant select on table public.benchmark_results to anon, authenticated;

drop policy if exists "Anyone can read benchmark results" on public.benchmark_results;
create policy "Anyone can read benchmark results"
  on public.benchmark_results for select
  to anon, authenticated
  using (true);

-- 8. Existing PC profiles for Upgrade Assistant (private per user).
create table if not exists public.existing_pc_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null
    check (char_length(btrim(name)) between 1 and 120),
  parts jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_existing_pc_profiles_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_existing_pc_profiles_updated_at on public.existing_pc_profiles;
create trigger set_existing_pc_profiles_updated_at
  before update on public.existing_pc_profiles
  for each row execute function public.set_existing_pc_profiles_updated_at();

create index if not exists existing_pc_profiles_user_idx
  on public.existing_pc_profiles (user_id, updated_at desc);

alter table public.existing_pc_profiles enable row level security;
revoke all privileges on table public.existing_pc_profiles from public, anon, authenticated;
grant select, insert, update, delete on table public.existing_pc_profiles to authenticated;

drop policy if exists "Users can read their own existing PC profiles" on public.existing_pc_profiles;
create policy "Users can read their own existing PC profiles"
  on public.existing_pc_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own existing PC profiles" on public.existing_pc_profiles;
create policy "Users can insert their own existing PC profiles"
  on public.existing_pc_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own existing PC profiles" on public.existing_pc_profiles;
create policy "Users can update their own existing PC profiles"
  on public.existing_pc_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own existing PC profiles" on public.existing_pc_profiles;
create policy "Users can delete their own existing PC profiles"
  on public.existing_pc_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 9. Guided troubleshooting sessions (private per user).
create table if not exists public.troubleshooting_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  flow_slug text not null,
  category text not null,
  device_notes text,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'resolved', 'escalated_safety', 'technician_handoff')),
  answers jsonb not null default '[]'::jsonb,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_troubleshooting_sessions_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists set_troubleshooting_sessions_updated_at on public.troubleshooting_sessions;
create trigger set_troubleshooting_sessions_updated_at
  before update on public.troubleshooting_sessions
  for each row execute function public.set_troubleshooting_sessions_updated_at();

create index if not exists troubleshooting_sessions_user_idx
  on public.troubleshooting_sessions (user_id, updated_at desc);

alter table public.troubleshooting_sessions enable row level security;
revoke all privileges on table public.troubleshooting_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.troubleshooting_sessions to authenticated;

drop policy if exists "Users can read their own troubleshooting sessions" on public.troubleshooting_sessions;
create policy "Users can read their own troubleshooting sessions"
  on public.troubleshooting_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own troubleshooting sessions" on public.troubleshooting_sessions;
create policy "Users can insert their own troubleshooting sessions"
  on public.troubleshooting_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own troubleshooting sessions" on public.troubleshooting_sessions;
create policy "Users can update their own troubleshooting sessions"
  on public.troubleshooting_sessions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own troubleshooting sessions" on public.troubleshooting_sessions;
create policy "Users can delete their own troubleshooting sessions"
  on public.troubleshooting_sessions for delete
  to authenticated
  using ((select auth.uid()) = user_id);
