-- UpliftXP Supabase schema
-- Run this in: Supabase Dashboard → SQL Editor → New query → Run
-- Uses auth.users (not a public.users table). No demo seed data.
-- Publishable key cannot create tables; this must be run as the project owner.
-- UpliftXP example schema (Postgres / Supabase-friendly)
-- Companion to docs/DATABASE.md
-- All personal tables expect auth.users.id as user_id.

create extension if not exists "pgcrypto";

-- Profile & settings
-- ---------------------------------------------------------------------------
create table profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'You',
  color text not null default '#D85A30',
  sex text not null default 'male' check (sex in ('male', 'female')),
  units text not null default 'kg' check (units in ('kg', 'lb')),
  identity text not null default '',
  onboarded boolean not null default false,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table habit_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  start_xp int not null default 10,
  cap_xp int not null default 15,
  mastery_days int not null default 66,
  floor_pct int not null default 55
);

-- ---------------------------------------------------------------------------
-- Habits
-- ---------------------------------------------------------------------------
create table habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  icon text not null default 'sparkles',
  color text not null default '#D85A30',
  sort_order int not null default 0,
  start_date date not null,
  archived boolean not null default false,
  deleted boolean not null default false,
  archived_at timestamptz,
  deleted_at timestamptz,
  gym_link boolean not null default false,
  example boolean not null default false
);
create index habits_user_idx on habits(user_id) where deleted = false;

create table habit_checks (
  habit_id uuid not null references habits(id) on delete cascade,
  day date not null,
  primary key (habit_id, day)
);

-- ---------------------------------------------------------------------------
-- Gym
-- ---------------------------------------------------------------------------
create table workout_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  color text
);

create table template_exercises (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references workout_templates(id) on delete cascade,
  idx int not null,
  name text not null
);

create table template_sets (
  id uuid primary key default gen_random_uuid(),
  template_exercise_id uuid not null references template_exercises(id) on delete cascade,
  set_index int not null,
  kg numeric,
  reps numeric
);

create table workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  status text not null default 'done' check (status in ('active', 'done')),
  started_at timestamptz not null,
  ended_at timestamptz,
  xp int not null default 0,
  xs int not null default 1,
  sets_count int not null default 0,
  volume_kg numeric not null default 0,
  mult numeric not null default 1,
  template_id uuid references workout_templates(id) on delete set null,
  color text
);
create index workouts_user_ended_idx on workouts(user_id, ended_at desc);
create unique index workouts_one_active_per_user
  on workouts(user_id) where status = 'active';

create table workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references workouts(id) on delete cascade,
  idx int not null,
  name text not null,
  mult numeric not null default 1,
  finished boolean not null default false
);

create table workout_sets (
  id uuid primary key default gen_random_uuid(),
  exercise_id uuid not null references workout_exercises(id) on delete cascade,
  set_index int not null,
  kg numeric,
  reps numeric,
  km numeric,
  minutes numeric,
  sec numeric,
  done boolean not null default false,
  xp_snapshot numeric,
  fat numeric
);

create table workout_prs (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references workouts(id) on delete cascade,
  exercise_name text not null,
  label text not null,
  is_real boolean not null default true
);

create table bodyweight_logs (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  kg numeric not null check (kg > 0),
  primary key (user_id, day)
);

create table plan_dates (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  template_id uuid references workout_templates(id) on delete set null,
  label text,
  color text,
  primary key (user_id, day)
);

create table plan_weekly (
  user_id uuid not null references auth.users(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  template_id uuid references workout_templates(id) on delete set null,
  primary key (user_id, weekday)
);

-- ---------------------------------------------------------------------------
-- Home / life
-- ---------------------------------------------------------------------------
create table todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  done_at date,
  sort_order int not null default 0
);

create table todo_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null,
  done_at date not null
);

create table journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  title text not null default '',
  body text not null default '',
  mood smallint not null default 0,
  created_at timestamptz not null default now(),
  parts jsonb not null default '[]'::jsonb
);

create table day_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  note text not null default '',
  primary key (user_id, day)
);

create table day_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  text text not null,
  time_hm text not null default '',
  done boolean not null default false
);

create table challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text not null default 'target',
  type text not null,
  target numeric not null default 1,
  unit text not null default '',
  duration_days int not null default 30,
  start_date date not null,
  created_at timestamptz not null default now()
);

create table challenge_logs (
  challenge_id uuid not null references challenges(id) on delete cascade,
  day date not null,
  value numeric not null,
  primary key (challenge_id, day)
);

create table cardio_steps (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  steps int not null default 0,
  goal int,
  primary key (user_id, day)
);

create table cardio_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  km numeric not null,
  duration_sec int not null default 0,
  note text not null default ''
);

create table focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  sec int not null,
  note text not null default ''
);

-- ---------------------------------------------------------------------------
-- Grit / cosmetics
-- ---------------------------------------------------------------------------
create table grit_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  spent int not null default 0,
  skin text not null default 'default',
  bg text not null default 'light',
  bg_by jsonb not null default '{}'::jsonb
);

create table grit_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create table grit_owned_skins (
  user_id uuid not null references auth.users(id) on delete cascade,
  skin_id text not null,
  primary key (user_id, skin_id)
);

-- ---------------------------------------------------------------------------
-- Skills / trackers (feature-flagged; schema ready)
-- ---------------------------------------------------------------------------
create table skill_trees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text,
  color text,
  data jsonb not null default '{}'::jsonb
);

create table skill_nodes (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references skill_trees(id) on delete cascade,
  parent_id uuid references skill_nodes(id) on delete cascade,
  name text not null,
  data jsonb not null default '{}'::jsonb
);

create table skill_sessions (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references skill_trees(id) on delete cascade,
  node_id uuid references skill_nodes(id) on delete set null,
  day date not null
);

create table trackers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  unit text,
  target numeric,
  archived boolean not null default false,
  deleted boolean not null default false,
  data jsonb not null default '{}'::jsonb
);

create table tracker_logs (
  tracker_id uuid not null references trackers(id) on delete cascade,
  day date not null,
  value numeric not null,
  primary key (tracker_id, day)
);

-- User overrides for which muscles an exercise hits (optional)
create table user_exercise_muscles (
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_name text not null,
  primary_muscles text[] not null default '{}',
  secondary_muscles text[] not null default '{}',
  primary key (user_id, exercise_name)
);

-- ---------------------------------------------------------------------------
-- Food (user-owned; feature flag may be off in app)
-- Generic food catalog is NOT here — handle separately.
-- ---------------------------------------------------------------------------
create table food_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  height_cm numeric,
  age int,
  activity numeric,
  goal_rate numeric,
  goal_mode text,
  protein_per_kg numeric,
  meals_per_day int default 3,
  water_goal_ml int,
  water_unit text default 'ml',
  weight_unit text default 'kg',
  height_unit text default 'cm',
  goals jsonb not null default '{}'::jsonb
);

create table food_custom_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  serving text not null default '1 serving',
  kcal numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  items jsonb not null default '[]'::jsonb
);

create table food_saved_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  items jsonb not null default '[]'::jsonb
);

create table food_log_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  meal text not null,
  food_key text,
  name text not null,
  amount numeric not null,
  unit text,
  kcal numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  payload jsonb not null default '{}'::jsonb
);
create index food_log_user_day_idx on food_log_entries(user_id, day);

create table food_water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  ml int not null,
  logged_at timestamptz not null default now()
);

create table food_recent (
  user_id uuid not null references auth.users(id) on delete cascade,
  food_key text not null,
  sort_order int not null default 0,
  primary key (user_id, food_key)
);

-- ---------------------------------------------------------------------------
-- Crafts / practice (user-owned; feature flag may be off)
-- ---------------------------------------------------------------------------
create table craft_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  icon text,
  status text,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table craft_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_id uuid references craft_skills(id) on delete set null,
  started_at timestamptz not null,
  ended_at timestamptz,
  sec int not null default 0,
  mode text,
  note text not null default '',
  status text not null default 'done' check (status in ('active', 'done'))
);

-- ---------------------------------------------------------------------------
-- Social
-- ---------------------------------------------------------------------------
create table friend_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text not null unique
);

create table friendships (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create table clans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  leader_id uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table clan_members (
  clan_id uuid not null references clans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'member')),
  joined_at timestamptz not null default now(),
  primary key (clan_id, user_id)
);

create table clan_invites (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  from_user uuid not null references auth.users(id),
  to_user uuid references auth.users(id),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create table clan_chest_claims (
  clan_id uuid not null references clans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  chest_key text not null,
  coins int not null default 0,
  claimed_at timestamptz not null default now(),
  primary key (clan_id, user_id, chest_key)
);


-- ---------------------------------------------------------------------------
-- RLS: each user only sees their own rows. Nested tables check parent ownership.
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table habit_settings enable row level security;
alter table habits enable row level security;
alter table habit_checks enable row level security;
alter table workout_templates enable row level security;
alter table template_exercises enable row level security;
alter table template_sets enable row level security;
alter table workouts enable row level security;
alter table workout_exercises enable row level security;
alter table workout_sets enable row level security;
alter table workout_prs enable row level security;
alter table bodyweight_logs enable row level security;
alter table plan_dates enable row level security;
alter table plan_weekly enable row level security;
alter table todos enable row level security;
alter table todo_history enable row level security;
alter table journal_entries enable row level security;
alter table day_notes enable row level security;
alter table day_reminders enable row level security;
alter table challenges enable row level security;
alter table challenge_logs enable row level security;
alter table cardio_steps enable row level security;
alter table cardio_runs enable row level security;
alter table focus_sessions enable row level security;
alter table grit_wallets enable row level security;
alter table grit_claims enable row level security;
alter table grit_owned_skins enable row level security;
alter table skill_trees enable row level security;
alter table skill_nodes enable row level security;
alter table skill_sessions enable row level security;
alter table trackers enable row level security;
alter table tracker_logs enable row level security;
alter table user_exercise_muscles enable row level security;
alter table food_profile enable row level security;
alter table food_custom_items enable row level security;
alter table food_saved_meals enable row level security;
alter table food_log_entries enable row level security;
alter table food_water_logs enable row level security;
alter table food_recent enable row level security;
alter table craft_skills enable row level security;
alter table craft_sessions enable row level security;
alter table friend_codes enable row level security;
alter table friendships enable row level security;
alter table clans enable row level security;
alter table clan_members enable row level security;
alter table clan_invites enable row level security;
alter table clan_chest_claims enable row level security;

create policy profiles_own on profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy habit_settings_own on habit_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy habits_own on habits for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy habit_checks_own on habit_checks for all using (
  exists (select 1 from habits h where h.id = habit_id and h.user_id = auth.uid())
) with check (
  exists (select 1 from habits h where h.id = habit_id and h.user_id = auth.uid())
);
create policy workout_templates_own on workout_templates for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy template_exercises_own on template_exercises for all using (
  exists (select 1 from workout_templates t where t.id = template_id and t.user_id = auth.uid())
) with check (
  exists (select 1 from workout_templates t where t.id = template_id and t.user_id = auth.uid())
);
create policy template_sets_own on template_sets for all using (
  exists (
    select 1 from template_exercises e
    join workout_templates t on t.id = e.template_id
    where e.id = template_exercise_id and t.user_id = auth.uid()
  )
) with check (
  exists (
    select 1 from template_exercises e
    join workout_templates t on t.id = e.template_id
    where e.id = template_exercise_id and t.user_id = auth.uid()
  )
);
create policy workouts_own on workouts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy workout_exercises_own on workout_exercises for all using (
  exists (select 1 from workouts w where w.id = workout_id and w.user_id = auth.uid())
) with check (
  exists (select 1 from workouts w where w.id = workout_id and w.user_id = auth.uid())
);
create policy workout_sets_own on workout_sets for all using (
  exists (
    select 1 from workout_exercises e
    join workouts w on w.id = e.workout_id
    where e.id = exercise_id and w.user_id = auth.uid()
  )
) with check (
  exists (
    select 1 from workout_exercises e
    join workouts w on w.id = e.workout_id
    where e.id = exercise_id and w.user_id = auth.uid()
  )
);
create policy workout_prs_own on workout_prs for all using (
  exists (select 1 from workouts w where w.id = workout_id and w.user_id = auth.uid())
) with check (
  exists (select 1 from workouts w where w.id = workout_id and w.user_id = auth.uid())
);
create policy bodyweight_own on bodyweight_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy plan_dates_own on plan_dates for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy plan_weekly_own on plan_weekly for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy todos_own on todos for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy todo_history_own on todo_history for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy journal_own on journal_entries for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy day_notes_own on day_notes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy day_reminders_own on day_reminders for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy challenges_own on challenges for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy challenge_logs_own on challenge_logs for all using (
  exists (select 1 from challenges c where c.id = challenge_id and c.user_id = auth.uid())
) with check (
  exists (select 1 from challenges c where c.id = challenge_id and c.user_id = auth.uid())
);
create policy cardio_steps_own on cardio_steps for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cardio_runs_own on cardio_runs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy focus_own on focus_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy grit_wallets_own on grit_wallets for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy grit_claims_own on grit_claims for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy grit_skins_own on grit_owned_skins for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skill_trees_own on skill_trees for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy skill_nodes_own on skill_nodes for all using (
  exists (select 1 from skill_trees t where t.id = tree_id and t.user_id = auth.uid())
) with check (
  exists (select 1 from skill_trees t where t.id = tree_id and t.user_id = auth.uid())
);
create policy skill_sessions_own on skill_sessions for all using (
  exists (select 1 from skill_trees t where t.id = tree_id and t.user_id = auth.uid())
) with check (
  exists (select 1 from skill_trees t where t.id = tree_id and t.user_id = auth.uid())
);
create policy trackers_own on trackers for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tracker_logs_own on tracker_logs for all using (
  exists (select 1 from trackers t where t.id = tracker_id and t.user_id = auth.uid())
) with check (
  exists (select 1 from trackers t where t.id = tracker_id and t.user_id = auth.uid())
);
create policy user_ex_muscles_own on user_exercise_muscles for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy food_profile_own on food_profile for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy food_custom_own on food_custom_items for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy food_meals_own on food_saved_meals for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy food_log_own on food_log_entries for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy food_water_own on food_water_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy food_recent_own on food_recent for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy craft_skills_own on craft_skills for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy craft_sessions_own on craft_sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy friend_codes_own on friend_codes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy friend_codes_lookup on friend_codes for select using (true);
create policy friendships_own on friendships for all using (user_id = auth.uid() or friend_id = auth.uid()) with check (user_id = auth.uid() or friend_id = auth.uid());
create policy clans_member_read on clans for select using (
  leader_id = auth.uid() or exists (select 1 from clan_members m where m.clan_id = id and m.user_id = auth.uid())
);
create policy clans_leader_write on clans for all using (leader_id = auth.uid()) with check (leader_id = auth.uid());
create policy clan_members_read on clan_members for select using (
  user_id = auth.uid() or exists (select 1 from clan_members m where m.clan_id = clan_id and m.user_id = auth.uid())
);
create policy clan_members_write on clan_members for all using (user_id = auth.uid() or exists (select 1 from clans c where c.id = clan_id and c.leader_id = auth.uid()))
  with check (user_id = auth.uid() or exists (select 1 from clans c where c.id = clan_id and c.leader_id = auth.uid()));
create policy clan_invites_own on clan_invites for all using (from_user = auth.uid() or to_user = auth.uid()) with check (from_user = auth.uid() or to_user = auth.uid());
create policy clan_chests_own on clan_chest_claims for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Auto-create profile rows when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id) values (new.id);
  insert into public.habit_settings (user_id) values (new.id);
  insert into public.grit_wallets (user_id) values (new.id);
  insert into public.grit_owned_skins (user_id, skin_id) values (new.id, 'default');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
