-- UpliftXP example schema (Postgres / Supabase-friendly)
-- Companion to docs/DATABASE.md
-- All personal tables expect auth.users.id as user_id.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Auth mirror (in Supabase, use auth.users; this is for standalone demos)
-- ---------------------------------------------------------------------------
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Profile & settings
-- ---------------------------------------------------------------------------
create table profiles (
  user_id uuid primary key references users(id) on delete cascade,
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
  user_id uuid primary key references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  kg numeric not null check (kg > 0),
  primary key (user_id, day)
);

create table plan_dates (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  template_id uuid references workout_templates(id) on delete set null,
  label text,
  color text,
  primary key (user_id, day)
);

create table plan_weekly (
  user_id uuid not null references users(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  template_id uuid references workout_templates(id) on delete set null,
  primary key (user_id, weekday)
);

-- ---------------------------------------------------------------------------
-- Home / life
-- ---------------------------------------------------------------------------
create table todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  done_at date,
  sort_order int not null default 0
);

create table todo_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  text text not null,
  done_at date not null
);

create table journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  title text not null default '',
  body text not null default '',
  mood smallint not null default 0,
  created_at timestamptz not null default now(),
  parts jsonb not null default '[]'::jsonb
);

create table day_notes (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  note text not null default '',
  primary key (user_id, day)
);

create table day_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  text text not null,
  time_hm text not null default '',
  done boolean not null default false
);

create table challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  steps int not null default 0,
  goal int,
  primary key (user_id, day)
);

create table cardio_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  km numeric not null,
  duration_sec int not null default 0,
  note text not null default ''
);

create table focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz not null,
  sec int not null,
  note text not null default ''
);

-- ---------------------------------------------------------------------------
-- Grit / cosmetics
-- ---------------------------------------------------------------------------
create table grit_wallets (
  user_id uuid primary key references users(id) on delete cascade,
  spent int not null default 0,
  skin text not null default 'default',
  bg text not null default 'light',
  bg_by jsonb not null default '{}'::jsonb
);

create table grit_claims (
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);

create table grit_owned_skins (
  user_id uuid not null references users(id) on delete cascade,
  skin_id text not null,
  primary key (user_id, skin_id)
);

-- ---------------------------------------------------------------------------
-- Skills / trackers (feature-flagged; schema ready)
-- ---------------------------------------------------------------------------
create table skill_trees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid primary key references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  items jsonb not null default '[]'::jsonb
);

create table food_log_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid not null references users(id) on delete cascade,
  day date not null,
  ml int not null,
  logged_at timestamptz not null default now()
);

create table food_recent (
  user_id uuid not null references users(id) on delete cascade,
  food_key text not null,
  sort_order int not null default 0,
  primary key (user_id, food_key)
);

-- ---------------------------------------------------------------------------
-- Crafts / practice (user-owned; feature flag may be off)
-- ---------------------------------------------------------------------------
create table craft_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  icon text,
  status text,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table craft_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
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
  user_id uuid primary key references users(id) on delete cascade,
  code text not null unique
);

create table friendships (
  user_id uuid not null references users(id) on delete cascade,
  friend_id uuid not null references users(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create table clans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  leader_id uuid not null references users(id),
  created_at timestamptz not null default now()
);

create table clan_members (
  clan_id uuid not null references clans(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null default 'member' check (role in ('leader', 'member')),
  joined_at timestamptz not null default now(),
  primary key (clan_id, user_id)
);

create table clan_invites (
  id uuid primary key default gen_random_uuid(),
  clan_id uuid not null references clans(id) on delete cascade,
  from_user uuid not null references users(id),
  to_user uuid references users(id),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);

create table clan_chest_claims (
  clan_id uuid not null references clans(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  chest_key text not null,
  coins int not null default 0,
  claimed_at timestamptz not null default now(),
  primary key (clan_id, user_id, chest_key)
);

-- ===========================================================================
-- EXAMPLE SEED — user Tom
-- ===========================================================================
insert into users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'tom@example.com');

insert into profiles (user_id, display_name, color, sex, units, identity, onboarded, prefs) values (
  '11111111-1111-1111-1111-111111111111',
  'Tom',
  '#D85A30',
  'male',
  'kg',
  'Someone who trains hard and keeps promises to himself.',
  true,
  '{
    "wk": {"gym": 3, "habitPct": 75, "steps": 8000, "focusMin": 25},
    "homeWidgets": ["dayrings", "todos", "gym"],
    "stepGoal": 8000,
    "fx": "auto",
    "sound": "on",
    "buzz": "on",
    "exFav": ["Barbell Flat Bench Press"],
    "gymRings": ["vol", "prs", "sess"],
    "gymRingPeriod": "m",
    "clanColor": "#D85A30",
    "tourGym": true,
    "tourHabits": true
  }'::jsonb
);

insert into habit_settings (user_id) values ('11111111-1111-1111-1111-111111111111');

insert into habits (id, user_id, name, icon, color, sort_order, start_date, gym_link) values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111111', 'Train', 'dumbbell', '#D85A30', 0, '2026-04-01', true),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111111', 'Read 20m', 'book-open', '#3B7BD8', 1, '2026-04-01', false);

insert into habit_checks (habit_id, day) values
  ('22222222-2222-2222-2222-222222222201', '2026-04-10'),
  ('22222222-2222-2222-2222-222222222201', '2026-04-12'),
  ('22222222-2222-2222-2222-222222222201', '2026-04-14'),
  ('22222222-2222-2222-2222-222222222202', '2026-04-10'),
  ('22222222-2222-2222-2222-222222222202', '2026-04-11'),
  ('22222222-2222-2222-2222-222222222202', '2026-04-12'),
  ('22222222-2222-2222-2222-222222222202', '2026-04-13'),
  ('22222222-2222-2222-2222-222222222202', '2026-04-14');

insert into workout_templates (id, user_id, name, color) values
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111111', 'Push', '#E8572A');

insert into template_exercises (id, template_id, idx, name) values
  ('33333333-3333-3333-3333-333333333311', '33333333-3333-3333-3333-333333333301', 0, 'Barbell Flat Bench Press'),
  ('33333333-3333-3333-3333-333333333312', '33333333-3333-3333-3333-333333333301', 1, 'Overhead Press');

insert into template_sets (template_exercise_id, set_index, kg, reps) values
  ('33333333-3333-3333-3333-333333333311', 0, 80, 5),
  ('33333333-3333-3333-3333-333333333311', 1, 80, 5),
  ('33333333-3333-3333-3333-333333333312', 0, 50, 8);

insert into workouts (id, user_id, name, status, started_at, ended_at, xp, sets_count, volume_kg, mult, template_id, color) values
  ('44444444-4444-4444-4444-444444444401',
   '11111111-1111-1111-1111-111111111111',
   'Push', 'done',
   '2026-04-14T17:00:00Z', '2026-04-14T18:05:00Z',
   212, 3, 850, 1.0,
   '33333333-3333-3333-3333-333333333301', '#E8572A');

insert into workout_exercises (id, workout_id, idx, name, mult, finished) values
  ('44444444-4444-4444-4444-444444444411', '44444444-4444-4444-4444-444444444401', 0, 'Barbell Flat Bench Press', 1, true),
  ('44444444-4444-4444-4444-444444444412', '44444444-4444-4444-4444-444444444401', 1, 'Overhead Press', 1, true);

insert into workout_sets (exercise_id, set_index, kg, reps, done, xp_snapshot) values
  ('44444444-4444-4444-4444-444444444411', 0, 80, 5, true, 70),
  ('44444444-4444-4444-4444-444444444411', 1, 80, 5, true, 72),
  ('44444444-4444-4444-4444-444444444412', 0, 50, 8, true, 55);

insert into workout_prs (workout_id, exercise_name, label, is_real) values
  ('44444444-4444-4444-4444-444444444401', 'Barbell Flat Bench Press', 'E1RM 93 kg', true);

insert into bodyweight_logs (user_id, day, kg) values
  ('11111111-1111-1111-1111-111111111111', '2026-04-01', 83.0),
  ('11111111-1111-1111-1111-111111111111', '2026-04-14', 82.0);

insert into plan_weekly (user_id, weekday, template_id) values
  ('11111111-1111-1111-1111-111111111111', 1, '33333333-3333-3333-3333-333333333301');

insert into todos (id, user_id, text, done, sort_order) values
  ('55555555-5555-5555-5555-555555555501', '11111111-1111-1111-1111-111111111111', 'Buy lifting straps', false, 0);

insert into journal_entries (id, user_id, day, title, body, mood) values
  ('66666666-6666-6666-6666-666666666601', '11111111-1111-1111-1111-111111111111',
   '2026-04-14', 'New bench feel', 'Paused reps felt strong. Sleep was good.', 4);

insert into day_notes (user_id, day, note) values
  ('11111111-1111-1111-1111-111111111111', '2026-04-14', 'Late session but solid.');

insert into day_reminders (user_id, day, text, time_hm, done) values
  ('11111111-1111-1111-1111-111111111111', '2026-04-15', 'Meal prep', '18:00', false);

insert into challenges (id, user_id, name, icon, type, target, unit, duration_days, start_date) values
  ('77777777-7777-7777-7777-777777777701', '11111111-1111-1111-1111-111111111111',
   'No sugar', 'ban', 'tick', 1, '', 30, '2026-04-01');

insert into challenge_logs (challenge_id, day, value) values
  ('77777777-7777-7777-7777-777777777701', '2026-04-12', 1),
  ('77777777-7777-7777-7777-777777777701', '2026-04-13', 1),
  ('77777777-7777-7777-7777-777777777701', '2026-04-14', 1);

insert into cardio_steps (user_id, day, steps, goal) values
  ('11111111-1111-1111-1111-111111111111', '2026-04-14', 9200, 8000);

insert into focus_sessions (user_id, started_at, ended_at, sec, note) values
  ('11111111-1111-1111-1111-111111111111',
   '2026-04-14T09:00:00Z', '2026-04-14T09:25:00Z', 1500, 'Deep work');

insert into grit_wallets (user_id, spent, skin, bg) values
  ('11111111-1111-1111-1111-111111111111', 0, 'default', 'light');

insert into grit_claims (user_id, day) values
  ('11111111-1111-1111-1111-111111111111', '2026-04-14');

insert into grit_owned_skins (user_id, skin_id) values
  ('11111111-1111-1111-1111-111111111111', 'default');

insert into friend_codes (user_id, code) values
  ('11111111-1111-1111-1111-111111111111', 'TOM-4821');

-- Quick sanity checks
-- select display_name, prefs->>'wk' from profiles;
-- select h.name, count(c.day) from habits h left join habit_checks c on c.habit_id = h.id group by h.name;
-- select w.name, w.xp, e.name, s.kg, s.reps from workouts w
--   join workout_exercises e on e.workout_id = w.id
--   join workout_sets s on s.exercise_id = e.id
--  order by e.idx, s.set_index;
