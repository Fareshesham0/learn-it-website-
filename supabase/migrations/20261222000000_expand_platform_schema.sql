-- Expand Learn It schema for rich 3-level lessons, OS shortcuts + trainer progress,
-- interactive hardware explorer, branded PC builder + saved builds, troubleshooting guides,
-- and multi-path achievement badges.

-- 1. Extend public.lessons with structured 3-level content and verified official sources.
alter table public.lessons
  add column if not exists content_json jsonb not null default '{}'::jsonb,
  add column if not exists sources jsonb not null default '[]'::jsonb;

-- 2. Official keyboard shortcuts catalog (Windows, macOS, Linux/GNOME).
create table if not exists public.shortcuts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 1 and 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  os text not null
    check (os in ('windows', 'macos', 'linux')),
  category text not null
    check (char_length(btrim(category)) between 1 and 80),
  action text not null
    check (char_length(btrim(action)) between 1 and 160),
  keys text[] not null check (array_length(keys, 1) >= 1),
  key_codes text[] not null default '{}',
  browser_reserved boolean not null default false,
  description text not null,
  difficulty text not null default 'Beginner'
    check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  equivalent_group text,
  source_title text not null,
  source_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists shortcuts_os_category_idx
  on public.shortcuts (os, category, sort_order);

create index if not exists shortcuts_equivalent_group_idx
  on public.shortcuts (equivalent_group)
  where equivalent_group is not null;

alter table public.shortcuts enable row level security;
revoke all privileges on table public.shortcuts from public, anon, authenticated;
grant select on table public.shortcuts to anon, authenticated;

drop policy if exists "Anyone can read shortcuts" on public.shortcuts;
create policy "Anyone can read shortcuts"
  on public.shortcuts for select
  to anon, authenticated
  using (true);

-- 3. Per-user shortcut trainer mastery progress.
create table if not exists public.user_shortcut_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  shortcut_id uuid not null references public.shortcuts (id) on delete cascade,
  correct_count integer not null default 0 check (correct_count >= 0),
  attempts integer not null default 0 check (attempts >= 0),
  mastered boolean not null default false,
  last_practiced_at timestamptz not null default now(),
  primary key (user_id, shortcut_id)
);

alter table public.user_shortcut_progress enable row level security;
revoke all privileges on table public.user_shortcut_progress from public, anon, authenticated;
grant select, insert, update, delete on table public.user_shortcut_progress to authenticated;

drop policy if exists "Users can read their own shortcut progress" on public.user_shortcut_progress;
create policy "Users can read their own shortcut progress"
  on public.user_shortcut_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own shortcut progress" on public.user_shortcut_progress;
create policy "Users can insert their own shortcut progress"
  on public.user_shortcut_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own shortcut progress" on public.user_shortcut_progress;
create policy "Users can update their own shortcut progress"
  on public.user_shortcut_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own shortcut progress" on public.user_shortcut_progress;
create policy "Users can delete their own shortcut progress"
  on public.user_shortcut_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Interactive 2D/3D hardware explorer components.
create table if not exists public.hardware_components (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 1 and 100 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  short_name text not null,
  device_type text not null
    check (device_type in ('desktop', 'laptop', 'both')),
  category text not null,
  zone_3d text not null,
  summary text not null,
  explorer_content jsonb not null default '{}'::jsonb,
  learner_content jsonb not null default '{}'::jsonb,
  technical_content jsonb not null default '{}'::jsonb,
  sources jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists hardware_components_order_idx
  on public.hardware_components (device_type, sort_order);

alter table public.hardware_components enable row level security;
revoke all privileges on table public.hardware_components from public, anon, authenticated;
grant select on table public.hardware_components to anon, authenticated;

drop policy if exists "Anyone can read hardware components" on public.hardware_components;
create policy "Anyone can read hardware components"
  on public.hardware_components for select
  to anon, authenticated
  using (true);

-- 5. Official branded PC builder parts catalog.
create table if not exists public.pc_parts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 1 and 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null
    check (category in ('cpu', 'motherboard', 'gpu', 'ram', 'storage', 'psu', 'cooler', 'case')),
  brand text not null,
  model text not null,
  price_usd numeric(10, 2) not null check (price_usd >= 0),
  specs jsonb not null default '{}'::jsonb,
  official_url text not null,
  summary text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists pc_parts_category_idx
  on public.pc_parts (category, sort_order);

alter table public.pc_parts enable row level security;
revoke all privileges on table public.pc_parts from public, anon, authenticated;
grant select on table public.pc_parts to anon, authenticated;

drop policy if exists "Anyone can read pc parts" on public.pc_parts;
create policy "Anyone can read pc parts"
  on public.pc_parts for select
  to anon, authenticated
  using (true);

-- 6. User-saved PC builds ("My Builds").
create table if not exists public.pc_builds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null
    check (char_length(btrim(name)) between 1 and 120),
  notes text,
  parts jsonb not null default '{}'::jsonb,
  compatibility_status text not null default 'incomplete'
    check (compatibility_status in ('ready', 'warnings', 'incompatible', 'incomplete')),
  estimated_wattage integer not null default 0 check (estimated_wattage >= 0),
  total_price_usd numeric(10, 2) not null default 0 check (total_price_usd >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_pc_builds_updated_at()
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

drop trigger if exists set_pc_builds_updated_at on public.pc_builds;
create trigger set_pc_builds_updated_at
  before update on public.pc_builds
  for each row execute function public.set_pc_builds_updated_at();

create index if not exists pc_builds_user_updated_idx
  on public.pc_builds (user_id, updated_at desc);

alter table public.pc_builds enable row level security;
revoke all privileges on table public.pc_builds from public, anon, authenticated;
grant select, insert, update, delete on table public.pc_builds to authenticated;

drop policy if exists "Users can read their own builds" on public.pc_builds;
create policy "Users can read their own builds"
  on public.pc_builds for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own builds" on public.pc_builds;
create policy "Users can insert their own builds"
  on public.pc_builds for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own builds" on public.pc_builds;
create policy "Users can update their own builds"
  on public.pc_builds for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own builds" on public.pc_builds;
create policy "Users can delete their own builds"
  on public.pc_builds for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 7. Desktop & laptop troubleshooting and repair guides.
create table if not exists public.troubleshooting_guides (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (char_length(slug) between 1 and 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  device_type text not null
    check (device_type in ('desktop', 'laptop', 'both')),
  category text not null,
  difficulty_level integer not null check (difficulty_level between 1 and 5),
  difficulty_label text not null,
  estimated_minutes integer not null check (estimated_minutes > 0),
  tools_needed text[] not null default '{}',
  safety_notes text[] not null default '{}',
  symptoms text[] not null default '{}',
  summary text not null,
  steps jsonb not null default '[]'::jsonb,
  diagnostic_tags text[] not null default '{}',
  sources jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists troubleshooting_guides_filter_idx
  on public.troubleshooting_guides (device_type, category, difficulty_level, sort_order);

alter table public.troubleshooting_guides enable row level security;
revoke all privileges on table public.troubleshooting_guides from public, anon, authenticated;
grant select on table public.troubleshooting_guides to anon, authenticated;

drop policy if exists "Anyone can read troubleshooting guides" on public.troubleshooting_guides;
create policy "Anyone can read troubleshooting guides"
  on public.troubleshooting_guides for select
  to anon, authenticated
  using (true);

-- 8. Additional milestone badges for all 6 learning paths.
insert into public.badges (slug, title, description, icon)
values
  ('hardware-specialist', 'Hardware Specialist', 'Complete every published lesson in the Hardware path.', 'H'),
  ('everyday-pro', 'Everyday Pro', 'Complete every published lesson in the Using a Computer path.', 'U'),
  ('network-navigator', 'Network Navigator', 'Complete every published lesson in the Internet & Networking path.', 'N'),
  ('maintenance-keeper', 'Device Caretaker', 'Complete every published lesson in the Maintenance path.', 'M'),
  ('cyber-guardian', 'Cyber Guardian', 'Complete every published lesson in the Cybersecurity path.', 'S'),
  ('master-graduate', 'Learn It Graduate', 'Complete all 6 published Learn It learning paths.', 'G')
on conflict (slug) do update
set title = excluded.title,
    description = excluded.description,
    icon = excluded.icon;

-- Update badge trigger function to keep existing 4 badges and award new path badges.
create or replace function public.award_badges_for_lesson_completion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  completed_lesson record;
  total_completed_published_lessons integer;
  path_completed_lessons integer;
  path_published_lessons integer;
  computer_basics_completed_lessons integer;
  total_paths integer;
  completed_paths integer;
  target_badge_slug text;
begin
  if new.status <> 'completed' then
    return new;
  end if;

  if tg_op = 'UPDATE' and old.status = 'completed' then
    return new;
  end if;

  select
    lesson.id,
    lesson.slug,
    learning_path.id as path_id,
    learning_path.slug as path_slug
  into completed_lesson
  from public.lessons as lesson
  join public.learning_paths as learning_path
    on learning_path.id = lesson.path_id
  where lesson.id = new.lesson_id
    and lesson.is_published = true
    and learning_path.is_published = true;

  if completed_lesson.id is null then
    return new;
  end if;

  select count(*)
  into total_completed_published_lessons
  from public.user_lesson_progress as progress
  join public.lessons as lesson on lesson.id = progress.lesson_id
  join public.learning_paths as learning_path on learning_path.id = lesson.path_id
  where progress.user_id = new.user_id
    and progress.status = 'completed'
    and lesson.is_published = true
    and learning_path.is_published = true;

  if total_completed_published_lessons >= 1 then
    insert into public.user_badges (user_id, badge_id)
    select new.user_id, badge.id
    from public.badges as badge
    where badge.slug = 'first-steps'
    on conflict (user_id, badge_id) do nothing;
  end if;

  select count(*)
  into computer_basics_completed_lessons
  from public.user_lesson_progress as progress
  join public.lessons as lesson on lesson.id = progress.lesson_id
  join public.learning_paths as learning_path on learning_path.id = lesson.path_id
  where progress.user_id = new.user_id
    and progress.status = 'completed'
    and lesson.is_published = true
    and learning_path.slug = 'computer-basics'
    and learning_path.is_published = true;

  if computer_basics_completed_lessons >= 3 then
    insert into public.user_badges (user_id, badge_id)
    select new.user_id, badge.id
    from public.badges as badge
    where badge.slug = 'computer-explorer'
    on conflict (user_id, badge_id) do nothing;
  end if;

  if completed_lesson.path_slug = 'computer-basics'
    and completed_lesson.slug = 'final-mission-meet-the-computer'
  then
    insert into public.user_badges (user_id, badge_id)
    select new.user_id, badge.id
    from public.badges as badge
    where badge.slug = 'final-mission'
    on conflict (user_id, badge_id) do nothing;
  end if;

  select count(*)
  into path_published_lessons
  from public.lessons as lesson
  where lesson.path_id = completed_lesson.path_id
    and lesson.is_published = true;

  select count(*)
  into path_completed_lessons
  from public.user_lesson_progress as progress
  join public.lessons as lesson on lesson.id = progress.lesson_id
  where progress.user_id = new.user_id
    and progress.status = 'completed'
    and lesson.path_id = completed_lesson.path_id
    and lesson.is_published = true;

  target_badge_slug := case completed_lesson.path_slug
    when 'computer-basics' then 'computer-basics-complete'
    when 'hardware' then 'hardware-specialist'
    when 'using-a-computer' then 'everyday-pro'
    when 'internet-and-networking' then 'network-navigator'
    when 'maintenance' then 'maintenance-keeper'
    when 'cybersecurity' then 'cyber-guardian'
    else null
  end;

  if target_badge_slug is not null
    and path_published_lessons > 0
    and path_completed_lessons = path_published_lessons
  then
    insert into public.user_badges (user_id, badge_id)
    select new.user_id, badge.id
    from public.badges as badge
    where badge.slug = target_badge_slug
    on conflict (user_id, badge_id) do nothing;
  end if;

  select count(*) into total_paths
  from public.learning_paths
  where is_published = true;

  select count(*) into completed_paths
  from public.learning_paths as lp
  where lp.is_published = true
    and exists (
      select 1 from public.lessons l where l.path_id = lp.id and l.is_published = true
    )
    and not exists (
      select 1
      from public.lessons l
      where l.path_id = lp.id
        and l.is_published = true
        and not exists (
          select 1 from public.user_lesson_progress up
          where up.user_id = new.user_id
            and up.lesson_id = l.id
            and up.status = 'completed'
        )
    );

  if total_paths >= 6 and completed_paths = total_paths then
    insert into public.user_badges (user_id, badge_id)
    select new.user_id, badge.id
    from public.badges as badge
    where badge.slug = 'master-graduate'
    on conflict (user_id, badge_id) do nothing;
  end if;

  return new;
end;
$$;

revoke execute
  on function public.award_badges_for_lesson_completion()
  from public, anon, authenticated;
