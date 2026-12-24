-- Dated US market prices per PC part, written daily by /api/cron/refresh-prices.
-- pc_parts.price_usd stays the launch MSRP; the app prefers the newest row here.
create table if not exists public.part_price_snapshots (
  part_id uuid not null references public.pc_parts (id) on delete cascade,
  observed_on date not null default current_date,
  price_usd numeric(10, 2) not null check (price_usd > 0),
  retailer_name text not null,
  observed_at timestamptz not null default now(),
  primary key (part_id, observed_on)
);

alter table public.part_price_snapshots enable row level security;
revoke all privileges on table public.part_price_snapshots from public, anon, authenticated;
grant select on table public.part_price_snapshots to anon, authenticated;

drop policy if exists "Anyone can read part prices" on public.part_price_snapshots;
create policy "Anyone can read part prices"
  on public.part_price_snapshots for select
  to anon, authenticated
  using (true);

-- Newest price per part, plus the one before it so the UI can show up/down.
create or replace view public.current_part_prices
with (security_invoker = true) as
select distinct on (part_id)
  part_id,
  price_usd,
  retailer_name,
  observed_at,
  lag(price_usd) over (partition by part_id order by observed_on) as previous_price_usd
from public.part_price_snapshots
order by part_id, observed_on desc;

revoke all privileges on table public.current_part_prices from public, anon, authenticated;
grant select on table public.current_part_prices to anon, authenticated;

-- The refresh job runs server-side with the service role.
grant select, insert, update on table public.part_price_snapshots to service_role;
grant select, insert, update on table public.product_offers to service_role;
grant select on table public.pc_parts, public.retailers to service_role;
