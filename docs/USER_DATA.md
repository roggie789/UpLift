# User-owned data (canonical inventory)

**Rule:** Anything that belongs to a signed-in user is in scope for the user database.  
**Out of scope here:** generic catalogs, static game rules, demo constants — those are handled separately.

Source of truth for “what exists today”: `snapshot()` in `src/core/storage.ts`, plus a few device KV prefs that should sync with the account.

---

## A. In scope — every user-associated piece

### A1. Account & profile
| Data | Today | DB target |
|------|--------|-----------|
| Auth identity | (local only) | `users` / Supabase Auth |
| Display name, colour, sex, units | `S.profile` | `profiles` |
| Identity statement | `S.identity` | `profiles.identity` |
| Onboarded / tour flags | `profile.onboarded`, `tourGym`, `tourHabits` | `profiles` / prefs |
| Weekly goals | `profile.wk` | prefs or `user_goals` |
| Home layout | `homeWidgets`, `homeHide`, `homeOrder`, `homeBlocks`, `homeFocus`, `dayringsAdded` | prefs |
| Gym ring prefs | `gymRings`, `gymRingPeriod` | prefs |
| UX prefs | `fx`, `sound`, `buzz`, `stepGoal`, `sizes` | prefs |
| Favorites | `exFav`, `prFav`, `frFav` | prefs or link tables |
| Clan colour / coins / invites flags | `clanColor`, `clanCoins`, `clanInvNo`, `clanStat`, `samOk`, `samNo` | prefs + social tables |
| Clan membership blob | `profile.clan` | **normalize** → `clans` / `clan_members` / invites / claims (not a JSON blob long-term) |
| Friend code | generated in UI | `friend_codes` |
| Hide tips / hide identity / skills layout / calendar view | `localStorage` keys | prefer sync on `profiles.prefs` (still user-owned) |

### A2. Habit system
| Data | Today | DB target |
|------|--------|-----------|
| XP curve settings | `S.settings` | `habit_settings` |
| Habit meta | `S.habits{}` (name, desc, icon, color, order, start, gymLink, flags) | `habits` |
| Habit check dates | `habit.days[]` | `habit_checks` |

### A3. Gym
| Data | Today | DB target |
|------|--------|-----------|
| Finished + active workouts | `gym.workouts`, `gym.active` | `workouts` (+ status) |
| Exercises / sets / PR labels on session | nested under workout | `workout_exercises`, `workout_sets`, `workout_prs` |
| Templates | `gym.templates` | `workout_templates` + children |
| Bodyweight history | `gym.bw[]` | `bodyweight_logs` |
| Training plan | `gym.plan.dates`, `gym.plan.weekly` | `plan_dates`, `plan_weekly` |
| Custom muscle overrides (if used) | `gym.customMus` / profile | `user_exercise_muscles` |

### A4. Home / life logs
| Data | Today | DB target |
|------|--------|-----------|
| Todos | `S.todos` | `todos` |
| Todo history | `S.todoHist` | `todo_history` |
| Journal entries (+ parts) | `S.journal.entries` | `journal_entries` |
| Day notes | `S.days[k].note` | `day_notes` |
| Day reminders | `S.days[k].rem[]` | `day_reminders` |
| Challenges | `S.challenges{}` | `challenges` |
| Challenge daily log | `challenge.log{}` | `challenge_logs` |
| Steps | `S.cardio.steps` | `cardio_steps` |
| Runs | `S.cardio.runs` | `cardio_runs` |
| Focus sessions | `S.focus.sessions` | `focus_sessions` |

### A5. Grit / cosmetics (user inventory)
| Data | Today | DB target |
|------|--------|-----------|
| Spent coins, equipped skin/bg | `S.grit.spent`, `skin`, `bg`, `bgBy` | `grit_wallets` |
| Daily quest claims | `S.grit.claims[]` | `grit_claims` |
| Owned skins | `S.grit.owned[]` | `grit_owned_skins` |

### A6. Skills trees (user content; flag may be off)
| Data | Today | DB target |
|------|--------|-----------|
| Trees / nodes / sessions / votes | `S.trees{}` | `skill_trees`, `skill_nodes`, `skill_sessions` (+ votes if needed) |

### A7. Trackers (user content; flag may be off)
| Data | Today | DB target |
|------|--------|-----------|
| Tracker meta + logs | `S.trackers{}` | `trackers`, `tracker_logs` |

### A8. Food (user content; flag may be off — still user-owned)
| Data | Today (prototype) | DB target |
|------|-------------------|-----------|
| Daily food log | `S.food.log[day]` | `food_log_entries` |
| Water log | `S.food.water[day]` | `food_water_logs` |
| Custom foods / meals | `S.food.custom`, `S.food.meals` | `food_custom_items`, `food_saved_meals` |
| Recent picks | `S.food.recent` | prefs or `food_recent` |
| Nutrition profile / goals | `S.food.prof`, `S.food.goals` | `food_profile` |

### A9. Crafts / practice timer (user content; flag may be off)
| Data | Today (prototype) | DB target |
|------|-------------------|-----------|
| Craft skills | `S.crafts.skills{}` | `craft_skills` |
| Sessions | `S.crafts.sessions{}` | `craft_sessions` |
| Active run | `S.crafts.run` | `craft_sessions` status or ephemeral |

### A10. Social (user relationships — replace demo)
| Data | Today | DB target |
|------|--------|-----------|
| Friendships | demo `FRIENDS` | `friendships` |
| Clan membership / invites / chest claims | partly in `profile.clan` | `clans`, `clan_members`, `clan_invites`, `clan_chest_claims` |

---

## B. Explicitly out of scope (generic — handle separately)

These are **not** per-user rows in the user DB:

| Catalog / rules | Examples in code |
|-----------------|------------------|
| Exercise library & aliases | `EX_LIB`, `EX_ALIAS`, `EX_MULT`, `EX_GROUP` |
| Cardio / hold rate tables | `CARDIO_RATE`, `HOLD_RATE` |
| Muscle keyword rules | `MUS_RULES`, `MUS`, strength lift tables |
| Achievement / badge definitions | `ACH`, `BADGES`, tiers |
| Rank / RP formula constants | `MRANKS`, `RP`, level step |
| Skin / shop catalog | `SKINS`, prices, categories |
| Habit icon / colour palettes | `COLORS`, `HABIT_ICONS` |
| Onboarding habit suggestions | `OB_HAB` |
| Demo people | `FRIENDS`, `SAM`, `BOSS` |
| UI copy, SVG art, animations | themes, chrome |

User **references** to catalog IDs are user-owned (e.g. `exFav: ["Barbell Flat Bench Press"]`, `skin: "dark"`). The catalog row itself is generic.

---

## C. Derived — do not store as source of truth

Computed from user logs (optional cache OK):

- Habit XP, streaks, mastery, day-wins  
- Level / rank / grit *balance*  
- Workout session XP / volume (may snapshot on finish)  
- E1RM, PRs list views, strength score, muscle heat  
- Clan weekly aggregates  

---

## D. Completeness vs current schema files

| Area | In `schema.sql` / ERD? |
|------|-------------------------|
| A1–A5, A6–A7, A10 | Yes |
| A8 Food | **Added** in schema (see food_* tables) |
| A9 Crafts | **Added** in schema (see craft_* tables) |
| Device prefs → account prefs | Documented; fold into `profiles.prefs` |
| `profile.clan` blob | Tables exist; migrate off JSON |

**Bottom line:** every piece of data the app saves for a player is listed in **section A**. Generics are only section B. If a new feature writes into `snapshot()` or `profile`, it must get a user-scoped table (or prefs key) before ship.
