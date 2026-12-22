# UpliftXP — Database plan

Today the app saves one JSON blob to AsyncStorage (`upliftxp-habits-v1`) via `snapshot()` in `src/core/storage.ts`. This doc turns that blob into a relational model suitable for Supabase / Postgres, with an ERD, example data, and a feature → table map.

**Design rules**

1. Everything user-owned is scoped by `user_id` (auth).
2. **Logs are source of truth** (habit checks, sets, BW, journal). XP, streaks, ranks, PRs, grit balance are **derived** (compute in app or via views / RPCs). Store denormalized caches only where needed for speed.
3. Prefs that are small key/value bags stay as `jsonb` on `profiles` (home layout, weekly goals, flags).
4. Catalog data (exercise library, achievements, skins, ranks) can stay in **code** or live as read-only seed tables — not per-user rows.
5. Social (friends / clan) is currently **demo**; the ERD includes real tables for when you replace `FRIENDS`.

---

## 1. What we collect (from current `S` / snapshot)

| Domain | Current shape | Persist? | Notes |
|--------|---------------|----------|-------|
| Profile | `S.profile` | yes | name, color, sex, units, prefs, clan blob, tours, favorites |
| Identity statement | `S.identity` | yes | free text |
| Habit XP settings | `S.settings` | yes | start / cap / days / floor |
| Habits | `S.habits{}` | yes | meta + `days[]` check dates |
| Gym workouts | `S.gym.workouts{}` | yes | finished sessions |
| Active workout | `S.gym.active` | yes | in-progress draft |
| Templates | `S.gym.templates{}` | yes | reusable routines |
| Bodyweight | `S.gym.bw[]` | yes | `{d, kg}` (kg internal) |
| Training plan | `S.gym.plan` | yes | `dates{}` + `weekly{}` |
| Todos | `S.todos[]` | yes | open + done-today |
| Todo history | `S.todoHist[]` | yes | capped ~500 |
| Journal | `S.journal.entries[]` | yes | date, title, text, mood, parts |
| Day notes / reminders | `S.days{}` | yes | per calendar day |
| Challenges | `S.challenges{}` | yes | meta + daily `log{}` |
| Cardio steps / runs | `S.cardio` | yes | steps by date, run list |
| Focus sessions | `S.focus.sessions{}` | yes | timer logs |
| Grit / shop | `S.grit` | yes | claims, spent, owned skins, skin/bg |
| Skill trees | `S.trees{}` | yes* | gated `SKILLS_ON` |
| Trackers | `S.trackers{}` | yes* | gated `TRACK_ON` |
| Food | `S.food` | yes* | gated `FOOD_ON` |
| Crafts | `S.crafts` | yes* | gated `CRAFT_ON` |
| UI ephemera | sheets, pop, tour, ob draft… | **no** | session-only |
| Demo friends | `FRIENDS` const | **no** (yet) | replace with social tables |
| Exercise / badge catalogs | `EX_LIB`, `ACH`, `SKINS`… | seed / code | not user data |

\*Include in schema now so the Supabase backend can grow without migrations later; app can ignore until flags flip.

---

## 2. ERD (diagram)

**Open these (no CDN required):** [`erd.svg`](./erd.svg) · [`erd.png`](./erd.png)

**Also:** [`erd.html`](./erd.html) (browser + Mermaid) · [`erd.mmd`](./erd.mmd) (source)

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--|| habit_settings : has
  users ||--|| grit_wallets : has
  users ||--o{ habits : owns
  habits ||--o{ habit_checks : logged_on
  users ||--o{ workouts : owns
  workouts ||--o{ workout_exercises : contains
  workout_exercises ||--o{ workout_sets : contains
  workouts ||--o{ workout_prs : earned
  users ||--o{ workout_templates : owns
  workout_templates ||--o{ template_exercises : contains
  users ||--o{ bodyweight_logs : logs
  users ||--o{ todos : owns
  users ||--o{ journal_entries : writes
  users ||--o{ challenges : starts
  challenges ||--o{ challenge_logs : progresses
  users ||--o{ grit_claims : claims
  clans ||--o{ clan_members : has
  users ||--o{ clan_members : joins
```

Full relation set (plan, cardio, focus, skills, friendships, chests, …) is in `erd.html` / `erd.mmd`.

---

## 3. Table list (normalized)

### Auth & profile
| Table | Purpose |
|-------|---------|
| `users` | Supabase Auth user (or mirror) |
| `profiles` | Display name, color, sex, units, identity, onboarded, **prefs jsonb** |
| `habit_settings` | Habit XP curve: start, cap, days-to-mastery, floor |

`profiles.prefs` holds today’s nested profile fields that are not relational:

```json
{
  "wk": { "gym": 3, "habitPct": 75, "steps": 8000, "focusMin": 30 },
  "homeWidgets": ["dayrings", "todos", "gym"],
  "homeHide": {},
  "homeOrder": [],
  "homeBlocks": [],
  "homeFocus": null,
  "gymRings": ["vol", "prs", "sess"],
  "gymRingPeriod": "m",
  "stepGoal": 8000,
  "fx": "auto",
  "sound": "on",
  "buzz": "on",
  "exFav": [],
  "prFav": [],
  "frFav": [],
  "sizes": {},
  "customMus": {},
  "tourGym": true,
  "tourHabits": true,
  "clanColor": "#E8572A",
  "clanStat": null,
  "clanCoins": 0,
  "clanInvNo": false
}
```

### Habits
| Table | Columns (core) |
|-------|----------------|
| `habits` | id, user_id, name, desc, icon, color, sort_order, start_date, archived, deleted, archived_at, deleted_at, gym_link, example |
| `habit_checks` | habit_id, day (PK) — replaces `days[]` |

### Gym
| Table | Columns (core) |
|-------|----------------|
| `workouts` | id, user_id, name, status (`active`\|`done`), started_at, ended_at, xp, xs, sets_count, volume_kg, mult, template_id, color, edit_of |
| `workout_exercises` | id, workout_id, idx, name, mult, finished |
| `workout_sets` | id, exercise_id, set_index, kg, reps, km, min, sec, done, xp_snapshot, fat |
| `workout_prs` | id, workout_id, exercise_name, label, real |
| `workout_templates` | id, user_id, name, color |
| `template_exercises` | id, template_id, idx, name |
| `template_sets` | id, template_exercise_id, set_index, kg, reps |
| `bodyweight_logs` | user_id, day, kg (PK user+day) |
| `plan_dates` | user_id, day, template_id or label/color |
| `plan_weekly` | user_id, weekday (0–6), template_id |

### Home / life
| Table | Columns (core) |
|-------|----------------|
| `todos` | id, user_id, text, done, done_at, sort_order |
| `todo_history` | id, user_id, text, done_at |
| `journal_entries` | id, user_id, day, title, body, mood, created_at, parts jsonb |
| `day_notes` | user_id, day, note |
| `day_reminders` | id, user_id, day, text, time, done |
| `challenges` | id, user_id, name, icon, type, target, unit, duration_days, start_date, created_at |
| `challenge_logs` | challenge_id, day, value |
| `cardio_steps` | user_id, day, steps, goal |
| `cardio_runs` | id, user_id, day, km, duration_sec, note |
| `focus_sessions` | id, user_id, started_at, ended_at, sec, note |

### Grit / cosmetics
| Table | Columns |
|-------|---------|
| `grit_wallets` | user_id, spent, skin, bg, bg_by jsonb |
| `grit_claims` | user_id, day (daily quest claim) |
| `grit_owned_skins` | user_id, skin_id |

### Skills / trackers (optional flags)
| Table | Columns |
|-------|---------|
| `skill_trees` | id, user_id, name, icon, color, … |
| `skill_nodes` | id, tree_id, parent_id, name, … |
| `skill_sessions` | id, node_id or tree_id, day |
| `trackers` | id, user_id, name, unit, target, … |
| `tracker_logs` | tracker_id, day, value |

### Social (replace demo)
| Table | Columns |
|-------|---------|
| `clans` | id, name, code, leader_id, created_at |
| `clan_members` | clan_id, user_id, role, joined_at |
| `clan_invites` | id, clan_id, from_user, to_user or code, status |
| `clan_chest_claims` | clan_id, user_id, chest_key, coins |
| `friendships` | user_id, friend_id, status |
| `friend_codes` | user_id, code |

### Derived (optional materialized / views — not required day 1)
- `v_habit_stats`, `v_day_wins`, `v_level_xp`, `v_strength_score`, `v_grit_balance`, `v_prs`

---

## 4. Example database (SQL + seed)

See [`schema.sql`](./schema.sql) for create + seed. Summary of sample user **Tom**:

| Entity | Sample |
|--------|--------|
| Profile | Tom, male, kg, onboarded |
| Habits | Gym link, Read 20m — checks on several days |
| Workout | “Push” finished: Bench 80×5, OHP 50×8 |
| BW | 82 kg logged |
| Todo | “Buy straps” open |
| Journal | “New bench PR feel” |
| Challenge | “No sugar” 30-day tick log |
| Grit | claimed today, owns `default` |

---

## 5. Features → how they use the database

### Onboarding / You (profile)
| Feature | Reads | Writes |
|---------|-------|--------|
| Sign up / login | `users` | auth + empty `profiles`, `habit_settings`, `grit_wallets` |
| Onboarding name / colour / sex / BW / habits / gym goal | — | `profiles`, `bodyweight_logs`, `habits`, `prefs.wk` |
| You sheet (name, BW, gender, units) | `profiles`, latest `bodyweight_logs` | `profiles`, `bodyweight_logs` |
| Weight history / delete BW | `bodyweight_logs` | delete/update rows |
| Identity statement | `profiles.identity` | update |
| Settings (sound, buzz, FX) | `profiles.prefs` | update prefs |
| Home layout / widgets / hide sections | `prefs.home*` | update prefs |

**No DB:** tour spotlight UI state, sheet open/close.

### Home
| Feature | Reads | Writes |
|---------|-------|--------|
| Player card / level / rank | habits + day wins + gym XP (**derived** from checks & workouts) | — |
| Day & week rings | habits, workouts, cardio_steps, focus_sessions, prefs.wk | — |
| Day view note + reminders | `day_notes`, `day_reminders` | insert/update/delete |
| Todos | `todos` | CRUD; completing → `todo_history` |
| Challenges strip | `challenges` + logs | tick/log → `challenge_logs` |
| Grit balance / daily claim / shop | wallet + claims + owned; balance = f(history) − spent | `grit_claims`, `grit_owned_skins`, `grit_wallets` |
| Themes / skins equip | owned + wallet.skin/bg | update wallet |

### Habits
| Feature | Reads | Writes |
|---------|-------|--------|
| Habit list / order | `habits` | sort_order |
| Tick / untick day | `habit_checks` | insert/delete |
| Create / edit / archive / delete | `habits` | upsert soft-delete flags |
| XP / streak / mastery UI | **derived** from checks + `habit_settings` | — |
| Settings curve (start/cap/days/floor) | `habit_settings` | update |

### Gym
| Feature | Reads | Writes |
|---------|-------|--------|
| Start freestyle / from template | templates | insert `workouts` status=`active` + exercises/sets |
| Log sets (kg/reps/km/min/sec), done toggle | active workout rows | update `workout_sets` |
| Finish workout | active → done, XP/volume/PRs | update workout; insert `workout_prs` |
| History / calendar / stats / muscle map / rings | workouts + sets + BW + prefs | — (mostly derived) |
| Strength badge / E1RM / PRs | workouts + BW + sex | — derived |
| Templates CRUD / save from workout | templates* | CRUD |
| Bodyweight page | `bodyweight_logs` | CRUD |
| Training plan calendar | `plan_dates`, `plan_weekly` | upsert |
| Exercise favorites | `prefs.exFav` | prefs |
| Achievements / badges | code catalog + workout history | — derived (optional `user_achievements` cache) |

**Catalog (not per-user DB unless you want CMS):** exercise library, multipliers, achievement definitions.

### Cardio & Focus
| Feature | Reads | Writes |
|---------|-------|--------|
| Steps log / goal | `cardio_steps`, prefs.stepGoal | upsert day |
| Runs | `cardio_runs` | CRUD |
| Focus timer sessions | `focus_sessions` | insert on stop |

### Journal
| Feature | Reads | Writes |
|---------|-------|--------|
| Notebook list / entry editor | `journal_entries` | upsert / delete |

### Friends / Clan (today demo → later DB)
| Feature | Reads | Writes |
|---------|-------|--------|
| Friend code / add friend | `friend_codes`, `friendships` | insert pending/accept |
| Clan create / join / leave / invites | `clans`, members, invites | CRUD |
| Clan ring / weekly snap | members’ **aggregated** gym stats for week | optional `clan_week_snaps` cache |
| Clan chest claims | `clan_chest_claims` + prefs.clanCoins | insert claim |

Until wired: UI can keep reading demo `FRIENDS`; no user data loss.

### Skills / Trackers / Food / Crafts (flags off)
Same pattern as habits: entity table + log table. Ship schema empty; enable when `SKILLS_ON` / etc. turn on.

### What stays local-only (optional KV)
- `hideTips`, `idHidden`, `skLayout`, last `view` tab — device UX, not critical to sync. Can mirror into `profiles.prefs` if you want cross-device.

---

## 6. Sync / backend strategy (matches current code)

`storage.ts` already abstracts a `Backend` with `load()` / `saveAll()`. Migration path:

1. **Phase A — blob sync:** keep JSON snapshot in a single `user_data` row (fastest port; bad for queries/social).
2. **Phase B — entity rows (recommended):** each `persistX()` writes its tables; boot hydrates `S` from queries. This is what `setBackend` was sketched for.
3. **Phase C — realtime social:** RLS + subscriptions on clan/friends; personal logs stay private.

Suggested RLS: `user_id = auth.uid()` on all personal tables; clan tables allow select where membership exists.

---

## 7. Computed vs stored (don’t double-write)

| Store | Compute |
|-------|---------|
| Habit check dates | Streak, XP, mastery %, day-win |
| Workout sets (raw kg/reps/…) | Session XP, volume, E1RM, PRs, strength score, muscle heat |
| BW logs | Strength-to-BW ratios |
| Grit claims + spent + owned | Balance, quest flame |
| Challenge logs | Challenge XP / completion |
| Journal / todos / days | Display only |

You *may* cache `workouts.xp` / `volume_kg` on finish (app already does) as a denormalized snapshot — fine as long as raw sets remain authoritative.

---

## 8. Open decisions

1. **Active workout:** row with `status='active'` vs separate `active_workouts` table (one per user).
2. **Sets as rows vs jsonb:** rows are better for PR queries; jsonb is closer to today’s blob. Prefer **rows**.
3. **Clan stats:** live aggregate vs nightly snap table (prototype used snaps for history).
4. **Food / crafts schema detail:** defer until flags on; stub empty schemas in SQL if you want forward-compat.

---

## Files

| File | Contents |
|------|----------|
| `docs/USER_DATA.md` | **Canonical inventory of everything user-owned** (generics excluded) |
| `docs/DATABASE.md` | This plan + feature map |
| `docs/erd.png` / `erd.svg` | Relationship diagram |
| `docs/erd.html` | Interactive ERD (open in browser) |
| `docs/erd.mmd` | Mermaid ERD source |
| `docs/schema.sql` | Postgres DDL + example seed for one user |
