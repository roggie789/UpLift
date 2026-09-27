<<<<<<< Updated upstream
# UpLift

Make the gym feel like a game. UpLift is a gamified workout tracker with a Clash Royale-inspired cartoon UI: build workout templates ("decks"), battle through gym sessions, earn XP, keep streaks alive, and open chests on victory screens.

## Stack

- **App**: React Native + Expo (TypeScript), Expo Router
- **State**: Zustand (session state) + TanStack Query (server state)
- **Backend**: Supabase (Postgres, Auth, Realtime) with Row Level Security
- **Caching**: TanStack Query in-memory cache persisted to AsyncStorage; in-progress workouts buffered locally with zero API calls until finish
- **Game feel**: Reanimated 3 springs, Lottie celebrations, expo-haptics

## Getting started

```bash
npm install
npx expo start
```

Copy `.env.example` to `.env` and fill in your Supabase project URL and anon key.

## Project structure

```
app/                  # Expo Router screens
src/
  components/         # Design system (GameButton, GameCard, XPBar, ...)
  features/
    gym/              # Templates, exercise library, active workout
    gamification/     # XP engine, PR detection, levels, streaks (pure TS)
    profile/          # Player level, badges, stats
  lib/                # Supabase client, query client, key-value storage
  repositories/       # All Supabase access goes through here
  stores/             # Zustand stores
theme/                # Colors, typography, spacing tokens
```

## Planning board

Full product plan (flows, data model, architecture, gamification design, roadmap):
https://miro.com/app/board/uXjVHDF3f5c=/
=======
# UpliftXP (Expo app)

React Native + TypeScript version of the UpliftXP prototype. Runs in **Expo Go** (SDK 57). No account or server is needed: all data is saved on the phone.

## Run it on your phone

1. Install **Node.js LTS** from nodejs.org.
2. Install **Expo Go** on your phone (App Store / Google Play). It must support SDK 57.
3. Unzip this folder and open a terminal in it. In Cursor, use Terminal → New Terminal.
4. Run:
   ```bash
   npm install
   npx expo start
   ```
5. Scan the QR code:
   - **iPhone:** use the Camera app.
   - **Android:** scan from inside Expo Go.

   Your phone and computer need to be on the same Wi-Fi. If they can't connect, run `npx expo start --tunnel`.

You can also press `w` in the terminal to open a web preview.

## Check your work

```bash
npm run typecheck   # TypeScript
npx expo-doctor     # dependency sanity check
```

## What's in it

| Area | Screens |
|---|---|
| Home | Player card (rank emblem, level, XP split), Skills / Gym / Habits buttons, Momentum graph, Grit + Shop |
| Habits | Total / Week / Month views, 66-segment mastery bar, held-day rule, mastery celebration, settings (reorder, archive, recently deleted, rules) |
| Skills | "Who I'm becoming", spider map, skill trees with branches and steps (map or list), tap-twice +1 logging, heatmap, session history |
| Gym | LIFT, freestyle or template workouts, live set XP, PRs, badges, complete screen, templates, calendar planning (one-off or weekly), stats and monthly challenge, history, by-exercise, bodyweight |
| Shop | Themes bought with Grit (cosmetic only) |

## Project layout

```
src/app/            screens (Expo Router: every file is a route)
  index.tsx         Home
  shop.tsx
  habits/           index, settings
  skills/           index, [id]
  gym/              index, start, workout, templates, stats, prs, exercises, exercise, history, bodyweight, badges
src/components/     ui.tsx (buttons, sheets, toast), game.tsx (emblem, rings, spider, celebrate), *Parts.tsx per section, Momentum.tsx
src/lib/            pure game logic: habits.ts, skills.ts, gym.ts, player.ts, exercises.ts, dates.ts, types.ts, iconData.ts
src/store/          zustand store persisted to AsyncStorage (key "upliftxp-v1")
src/theme/          light/dark tokens + shop skins
```

All XP maths lives in `src/lib/`. Screens only read from it, so balance changes happen in one place.
>>>>>>> Stashed changes
