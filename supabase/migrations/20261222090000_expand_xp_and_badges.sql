-- Expand xp_events allowed event types, seed 6 cross-platform achievement badges,
-- and add server-enforced security definer RPC public.award_activity_xp().

alter table public.xp_events
  drop constraint if exists xp_events_event_type_check;

alter table public.xp_events
  add constraint xp_events_event_type_check
  check (event_type in (
    'lesson_completed',
    'final_mission_completed',
    'path_completed',
    'shortcut_mastered',
    'daily_shortcut_completed',
    'virtual_assembly_completed',
    'hardware_id_completed',
    'cable_sim_completed',
    'laptop_teardown_completed',
    'diagnostic_completed'
  ));

insert into public.badges (slug, title, description, icon)
values
  ('virtual-builder', 'PC Assembler', 'Assemble a complete working desktop PC in the Virtual PC Assembly challenge.', 'PC'),
  ('cable-master', 'Cable Pro', 'Wire every power and motherboard header correctly in the Cable Connection Simulator.', 'CB'),
  ('hardware-spotter', 'Hardware Spotter', 'Identify components, purposes, and slots in the Hardware Identification Game.', 'HW'),
  ('shortcut-sprinter', 'Shortcut Sprinter', 'Master 5+ OS shortcuts or complete a Daily Shortcut Challenge.', 'KB'),
  ('laptop-tech', 'Laptop Caretaker', 'Complete the Safe Laptop Disassembly walkthrough with battery safety first.', 'LT'),
  ('safe-diagnostician', 'Safe Diagnostician', 'Complete a Guided Troubleshooting flow and generate a PC Diagnostic Report.', 'DX')
on conflict (slug) do update
set title = excluded.title,
    description = excluded.description,
    icon = excluded.icon;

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

revoke all on function public.award_activity_xp(text, text, text) from public, anon;
grant execute on function public.award_activity_xp(text, text, text) to authenticated;
