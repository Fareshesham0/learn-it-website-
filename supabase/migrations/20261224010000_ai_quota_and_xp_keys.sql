-- 1. Daily AI chat allowance, so nobody can run up the OpenAI bill.
create table if not exists public.ai_usage (
  usage_day date not null default current_date,
  -- 'site' for the whole-site total, otherwise a user id or a salted hash of an IP address
  bucket text not null check (char_length(bucket) between 1 and 80),
  requests integer not null default 0 check (requests >= 0),
  primary key (usage_day, bucket)
);

alter table public.ai_usage enable row level security;
revoke all privileges on table public.ai_usage from public, anon, authenticated;

-- Counts one request against the visitor and the site. False when either is used up.
create or replace function public.consume_ai_quota(
  p_bucket text,
  p_visitor_limit integer,
  p_site_limit integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.ai_usage where usage_day < current_date - 7;

  insert into public.ai_usage as usage (usage_day, bucket, requests)
  values (current_date, p_bucket, 1)
  on conflict (usage_day, bucket) do update
    set requests = usage.requests + 1
    where usage.requests < p_visitor_limit;
  if not found then
    return false;
  end if;

  insert into public.ai_usage as usage (usage_day, bucket, requests)
  values (current_date, 'site', 1)
  on conflict (usage_day, bucket) do update
    set requests = usage.requests + 1
    where usage.requests < p_site_limit;
  return found;
end;
$$;

revoke all on function public.consume_ai_quota(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(text, integer, integer) to service_role;

-- 2. Only real activities can earn XP. Before this, any made-up key earned it again and again.
create or replace function public.is_valid_activity_key(p_user_id uuid, p_event_type text, p_event_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case p_event_type
    when 'virtual_assembly_completed' then p_event_key = 'virtual-pc-assembly:v1'
    when 'hardware_id_completed' then p_event_key = 'hardware-id-game:v1'
    when 'cable_sim_completed' then p_event_key = 'cable-simulator:v1'
    when 'laptop_teardown_completed' then p_event_key = 'laptop-teardown:v1'
    when 'diagnostic_completed' then p_event_key in (
      'diagnostic:no-power',
      'diagnostic:power-no-display',
      'diagnostic:boot-failure',
      'diagnostic:overheating',
      'diagnostic:crashes-bsod',
      'diagnostic:slow-performance',
      'diagnostic:network-audio-usb',
      'diagnostic:swollen-battery-liquid-hazard'
    )
    -- Yesterday to tomorrow covers every time zone
    when 'daily_shortcut_completed' then p_event_key in (
      'daily-shortcut:' || (current_date - 1)::text,
      'daily-shortcut:' || current_date::text,
      'daily-shortcut:' || (current_date + 1)::text
    )
    when 'shortcut_mastered' then exists (
      select 1
      from public.user_shortcut_progress as progress
      where progress.user_id = p_user_id
        and progress.mastered
        and p_event_key = 'shortcut:' || progress.shortcut_id::text
    )
    else false
  end;
$$;

revoke all on function public.is_valid_activity_key(uuid, text, text) from public, anon, authenticated;

-- Same function as before, plus the check above.
create or replace function public.award_activity_xp(
  p_event_type text,
  p_event_key text,
  p_badge_slug text default null
)
returns table (
  awarded boolean,
  xp_amount integer,
  badge_awarded text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_clean_key text;
  v_xp integer;
  v_inserted_xp integer := 0;
  v_allowed_badge boolean := false;
  v_badge_id uuid;
  v_badge_title text;
  v_badge_inserted integer := 0;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return query select false, 0, null::text;
    return;
  end if;

  v_clean_key := btrim(coalesce(p_event_key, ''));
  if char_length(v_clean_key) < 3 or char_length(v_clean_key) > 160 then
    return query select false, 0, null::text;
    return;
  end if;

  -- Strictly enforce XP rewards server-side. Clients can never supply XP values.
  v_xp := case p_event_type
    when 'shortcut_mastered' then 10
    when 'daily_shortcut_completed' then 25
    when 'virtual_assembly_completed' then 60
    when 'hardware_id_completed' then 30
    when 'cable_sim_completed' then 40
    when 'laptop_teardown_completed' then 35
    when 'diagnostic_completed' then 20
    else null
  end;

  if v_xp is null then
    return query select false, 0, null::text;
    return;
  end if;

  if not public.is_valid_activity_key(v_user_id, p_event_type, v_clean_key) then
    return query select false, 0, null::text;
    return;
  end if;

  insert into public.xp_events (user_id, event_type, xp_amount, event_key)
  values (v_user_id, p_event_type, v_xp, v_clean_key)
  on conflict (user_id, event_key) do nothing;

  get diagnostics v_inserted_xp = row_count;

  -- Strict badge whitelist mapped to the matching activity event type.
  if p_badge_slug is not null then
    v_allowed_badge := case
      when p_event_type = 'virtual_assembly_completed' and p_badge_slug = 'virtual-builder' then true
      when p_event_type = 'cable_sim_completed' and p_badge_slug = 'cable-master' then true
      when p_event_type = 'hardware_id_completed' and p_badge_slug = 'hardware-spotter' then true
      when p_event_type in ('shortcut_mastered', 'daily_shortcut_completed') and p_badge_slug = 'shortcut-sprinter' then true
      when p_event_type = 'laptop_teardown_completed' and p_badge_slug = 'laptop-tech' then true
      when p_event_type = 'diagnostic_completed' and p_badge_slug = 'safe-diagnostician' then true
      else false
    end;

    if v_allowed_badge then
      select badge.id, badge.title
      into v_badge_id, v_badge_title
      from public.badges as badge
      where badge.slug = p_badge_slug;

      if v_badge_id is not null then
        insert into public.user_badges (user_id, badge_id)
        values (v_user_id, v_badge_id)
        on conflict (user_id, badge_id) do nothing;

        get diagnostics v_badge_inserted = row_count;
      end if;
    end if;
  end if;

  return query
    select
      (v_inserted_xp > 0),
      case when v_inserted_xp > 0 then v_xp else 0 end,
      case when v_badge_inserted > 0 then v_badge_title else null::text end;
end;
$$;
