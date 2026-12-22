# Porting guide: UpliftXP prototype → React Native (Expo SDK 58, RN 0.88, React 19, TS)

Source: `E:\UpliftXP-prototype.html` (one ~9,260-line file: CSS lines 26–4160, JS 4160–9260).
Function index: `scripts/fn-index.txt` (one long line: `LINE:kind:name |`, kind c=const, f=function, #=section comment).
Search it with e.g. `rg -o "\d+:[cf]:(stats|persist)\b" scripts/fn-index.txt`.

This is a **native phone app**, not a website. Port the behaviour, data maths, copy text and animations exactly,
but build the UI from React Native views laid out for phone screens (portrait, 320–430 dp wide; CSS px = dp 1:1).
No hover states, no `window`/`document`, no DOM measuring.

## Hard rules
1. **Port, don't reinvent.** Every function keeps its prototype name and signature and does the same thing.
   Copy text strings verbatim. Keep the maths identical (XP, streaks, ranks, coins, dates).
2. **Only edit files you own** (see the module map). If you need something owned by another domain, import it by its
   prototype name from that domain's module (it will exist after integration even if it doesn't yet).
   Never copy another domain's function into your file. Exception: functions from switched-off features
   (Skills render, Track it, Food/Nutrition, Crafts; `SKILLS_ON/TRACK_ON/FOOD_ON/CRAFT_ON` are all false) — if live code
   calls one (e.g. `nDayXP`, `craftXP`, `trList`), add a small private stub in your own file that returns the neutral value
   (0, [], {}, null) and leave a one-line comment naming the switched-off feature.
3. **No top-level calls into other modules** (circular imports are everywhere). Top level may only define constants
   from literals and functions. Anything computed from imports must be computed lazily inside functions.
4. Persistence: only port the **local branch** (`S.mode` is always `"local"`). E.g. prototype
   `persist(h){S.habits[h.id]=h;render();if(S.mode==="db"){...}else saveLocal()}` → `S.habits[h.id]=h; render(); saveLocal();`.
   `saveLocal()` (src/core/storage) snapshots all of `S` through the swappable `Backend` (Supabase comes later).
   `localStorage.getItem/setItem/removeItem` from `src/core/kv` is synchronous and backed by AsyncStorage — use it
   exactly where the prototype uses localStorage.
5. TypeScript is loose: `any` is fine. It must compile: run `node node_modules/typescript/bin/tsc --noEmit` in
   `e:\Downloads\UpLift` (PowerShell; don't use `cmd`). Fix every error in your files. Errors that are only
   "module X has no exported member Y" for another domain's not-yet-written export are acceptable; list them in your report.
6. Don't run `expo start`, don't install packages, don't touch git.

## Foundation you must use (already written — read these files before you start)
- `src/core/state.ts`: `S` (the prototype's global state object, same shape), `G()` (= `S.gym`), `render()` (batched repaint;
  `renderModal` is the same), `useApp()`. The Shell re-renders the whole tree on every `render()`, so components just read `S`.
- `src/core/dates.ts` (`pad, keyOf, parse, addDays, today, MON, MONTHS, DAYS`), `src/core/util.ts` (`coinTxt, esc` (identity),
  `uid, clamp, XP_SESSION, logsFor, SKILL_ICONS, lvl, kids, nodeOf, votes, allSessions, weekKey, thisWeek, treesList`),
  `src/core/settings.ts` (`fxForced, reduceFX, KU, UF, soundOn, buzzOn, inU, fromU, BU, unitTxt`), `src/core/storage.ts`
  (`LS, queue, saveLocal, newId, onBoot, onLoad, boot`), `src/core/toast.ts` (`toast(msg, undo?)`, `clearToast()`),
  `src/core/haptics.ts` (`buzz(ms | ms[])`, `tap()`), `src/core/sound.ts` (`chime(pr?)`). `src/core/index.ts` re-exports all.
- **Actions** `src/core/actions.ts`: the prototype's `data-a` click router is kept. `<Btn a="toggle" id={h.id} d={{ day: k }}>`
  (from `src/ui/Btn.tsx`) dispatches `("toggle", b)` where `b.dataset.id`, `b.dataset.day`, `b.dataset.v` are strings like the DOM, and
  `b.getBoundingClientRect()` returns the pressed view's window rect (for effects). `act(a, data, rect?)` dispatches from code.
  Handlers are registered with `registerHandler(prefixOrPredicate, fn)`; `fn(a, b, ev)` returns true when it handled `a`.
  Startup order (src/app/setup.ts): gym `"g-"` → home/shop `"h-"` → skillAction → habits main switch (catch-all).
  Close-backdrop actions (`close-bg`, `*-close-bg`) get `ev = { target: b }`, so prototype checks `ev.target===b` pass.
  Where the prototype handler reads an input via `document.getElementById(...).value`, keep the draft text in `S`
  (e.g. `S.editing.name`, updated in `onChangeText` without calling render) and read it from there.
- **Theme** `src/theme/theme.ts`: `useT()` returns tokens: `bg surface surface2 ink muted faint line cell accent accentInk accentSoft
  onAccent scrim warn bad goldA goldB goldC goldInk goldBg1 goldBg2 hc sc gc nc kc hero1 hero2 tileInk shadow dark id mono flip v`
  (`v` = raw CSS vars incl. `rm`, `rm-ink`, `gr*` for skins that define them). `T()` gives the same object outside components.
  CSS `var(--h-c)` → `t.hc`, `var(--g-c)` → `t.gc`, etc. `[data-theme=dark]` rules → `t.dark`. `body.skin-X` rules → `t.id === "X"`.
  `src/theme/color.ts`: `mix(a, pct, b)` = CSS `color-mix(in srgb, a pct%, b)` (b may be "transparent"), `alpha(c, a)`, `shade`, `luminance`.
  `src/theme/skins.ts`: SKINS, SKIN_TIERS, SKIN_CATS, SHOP_ORDER, DARK_SKINS, SKIN_ALIAS, RANK_TIER_ORDER, rankPeak, curSkin, skinOwned,
  skFlip, skNat, skMode, skModeNow, activeSkin. `src/theme/pcardArt.ts`: PCARD_ART (player-card SVG per skin).
- **Fonts** `src/theme/fonts.ts`: `display(w)` = Archivo (`var(--display)`), `body(w)` = Instrument Sans, `barlow(w)` (Barlow Condensed),
  `barlowSemi(w)`, `MONO`, `tabular`. Never set `fontWeight` together with these families. CSS `font-stretch` can't be reproduced — ignore it.
- **UI kit** (`src/ui/`): `Txt` (props `d` display face, `w` weight, `size`, `color`, `caps`, `ls` letter-spacing in px, `center`, `lh`),
  `Icon` (`name` from the prototype ICONS, `size` default 18, `color`), `Btn`, `measure(ref)`, `kit.tsx`
  (`Card, IconBtn, PrimaryBtn, GhostBtn, Seg, Chip, Field, Input, Hint, Empty, Menu, MRow, SecHead, Bar, Row`), `chrome.tsx`
  (`Sheet` (scrim + bottom sheet; `bgAction` defaults to "close-bg"; `top` for the picker variant), `SheetHead`, `SheetActions`,
  `BigHead` (the prototype `bigHead(title, actions)` masthead; `back` = action name of the top-left back button, `backD` its dataset),
  `SubHead` (the `.subhead`/`gHead`: back button + 26px title + right slot), `useMastSize`, `HomeFab`, `ToastHost`, `useMount`).
  Check the CSS of the kit classes against the prototype when you use them; pass `style` to adjust.
- **Pages** `src/app/Page.tsx`: wrap each screen in `<Page>` (vertical ScrollView with the `.app` padding/gap and safe areas; it scrolls to
  top on navigation automatically, so drop `window.scrollTo`). `usePage().ghost` is true when your section is being drawn as the swipe
  preview beside the current one (prototype `swGhost`): render the landing screen, no entrance animations, no side effects.
  Wrap horizontally scrolling strips in `<NoSwipe>` so they don't trigger the Habits ← Home → Gym swipe.
- **Registry** `src/app/registry.ts`: `registerOverlay(key, Component, z)` for global fixed overlays (preview bar, tours, celebrations),
  `registerRenderHook(fn)` (runs after every render, like code at the end of `renderInner`), `registerBack(fn)` for Android back,
  `registerModalCheck(fn)` for extra "a modal is open" state (disables the swipe pager).
- **Effects** `src/core/fx.ts` (drawn by `src/ui/FxLayer.tsx` above everything; all coordinates are window coordinates):
  `burstAt(rect, cols, n, spread)`, `radialBurst({...})`, `confettiField()` → `{shoot, stop, fade}`, `PARTY`, `themePal()`,
  `floatAt(rect, text, color?)`, `bigFloat(rect, text, sub?, cls?)`, `flyXP(rect, text, sub?, cls?, cols?)`, `waveAt(rect, color)`,
  `pillAt(x, y, color, title, sub?)`, and `addFx({ kind: "custom", render: (remove) => <JSX/> }, ms)` for any other one-off overlay
  (setWin, celebrate, day-win, level-up…). Rects: `b.getBoundingClientRect()` from an action, or `await measure(ref)` for other views.
- **Animation helpers** `src/ui/anim.ts`: `useProgress(ms, {delay, easing, loop, reverse})` (0→1 shared value on mount),
  `kf(p, offsets, values, eases?)` (evaluate CSS @keyframes in a worklet), `EASE.ease/easeIn/easeOut/easeInOut/bz(x1,y1,x2,y2)`.
  Use Reanimated 4 (`useAnimatedStyle`, `withTiming`, `withSpring`, `withSequence`, `withDelay`, `withRepeat`, layout animations
  `entering={FadeIn...}`). Respect `reduceFX()` (skip/shorten decorative motion, as the prototype does).

## Translating the prototype's HTML/CSS
- HTML template strings → JSX components. `ic("x")` → `<Icon name="x" />`.
- **Find all CSS for a class** with `rg -n "\.classname\b" E:/UpliftXP-prototype.html` — the file has many later overrides
  (e.g. lines 3000+ restyle earlier rules, some with `!important`). Apply the cascade: later wins, `!important` wins.
  Skin-specific rules (`body.skin-x …`): implement the ones that visibly change your components for common skins
  (default, dark, and any skin-specific art like player cards); token colours already cover most skins.
- Gradients: RN 0.88 supports CSS strings in style: `backgroundImage: "linear-gradient(135deg, #F9E08B, #E0AE2E)"` and
  `radial-gradient(...)` (no `repeating-*`, no `conic-gradient`, no `var()`/`color-mix()` inside — compute colours first with `mix`).
  `boxShadow: "0px 2px 6px rgba(0,0,0,.2), inset 0px -3px 0px rgba(0,0,0,.2)"` works (incl. inset/spread, multiple).
  `filter` only does `brightness`/`opacity` on both platforms. Gradient text: use react-native-svg `<Text fill="url(#g)">`
  or a solid colour.
- SVG: prototype functions that build SVG strings (rings, badges, golem, chest, emblems, charts, body map) should be ported
  almost verbatim as functions returning an SVG XML string, rendered with `<SvgXml xml={...} width height />` from
  `react-native-svg`. Substitute `var(--x)`/`currentColor` with real colours before rendering. `SvgXml` ignores `<style>`/classes —
  inline the attributes (or use `SvgCss` from `react-native-svg/css`, which supports a `<style>` block, still no `var()`).
  For animated SVG (ring fill sweeps, stroke-dashoffset), use JSX `<Svg>` elements with `Animated.createAnimatedComponent(Circle/Path)`
  and `useAnimatedProps`. Skia (`@shopify/react-native-skia` 2.x) is available but only use it if really needed
  (paths are immutable there: use `Skia.PathBuilder.Make()…detach()`).
- Layout: CSS grid → flex rows with `flexWrap` and computed widths from `useWindowDimensions()`. `vw` → `width/100`.
  `clamp(a, b, c)` → `Math.max(a, Math.min(c, b))`. `position: fixed` → an overlay (`registerOverlay`/`addFx`) or absolute inside the root.
  `text-overflow: ellipsis` → `numberOfLines={1}`. Title-fitting helpers (`fitOneHead`, `fitHomeLabels`, `fitPcName`, …) →
  `adjustsFontSizeToFit` + `numberOfLines`. `:active { transform: scale(.97) }` is built into `Btn` (`scale` prop).
- Horizontal scrollers that the prototype scrolls to the end (`scrollGrids`, `[data-grid]`) → horizontal `ScrollView` with
  `onContentSizeChange={() => ref.current?.scrollToEnd({ animated: false })}` inside `<NoSwipe>`.
- Post-render DOM work (e.g. `if(S.pop) habitWin(...)` after render, `animateHome()`, entrance animations) → `useEffect` in the
  component that reads the flag from `S` after it renders, then clears it.
- Long-press / drag (press-and-hold reorder, home edit) → react-native-gesture-handler 3 (`Gesture.Pan().activateAfterLongPress(450)`,
  `Gesture.LongPress().minDuration(560)`, `GestureDetector`) + Reanimated transforms. Use `buzz(…)` where the prototype vibrates.
- `confirm()/prompt()` → `Alert.alert`/an in-app sheet; `navigator.share` → RN `Share.share`; clipboard → `expo-clipboard`;
  date/time inputs → `@react-native-community/datetimepicker`; `<input type=number>` → `Input` with `keyboardType="decimal-pad"`.
- Accessibility: give icon-only buttons `accessibilityLabel` (the prototype's `aria-label`).

## Module map (who owns what)
| Domain | Owns (prototype lines) | Files |
|---|---|---|
| foundation (done) | 4163–4200, 4241–4283 storage, swipe 9216–9258, bigHead 6439, toast 9078, skins 7602–7663, burstAt/confettiField/chime/buzz/tap | `src/core/*`, `src/theme/*`, `src/ui/*`, `src/app/*`, `App.tsx` |
| HABITS | 4203–4239, persist/removeHabit/persistSettings 4245–4247, 4285–4298, habits render 4371–4417, 4418–4693 (today card, cards, grids, `scrollGrids`, modals, `celebrate`, `playDayWin`, `habitWin`), `orderAll` + habit drag 9081–9102, main click switch 9129–9167, handle drag 9206–9213 (habits list part), `flashHabit` 9076 | `src/logic/habits.ts`, `src/screens/habits/*`, `src/sheets/HabitSheets.tsx` |
| HOME-A | 4309–4311 `checkLevelUp`, todos/profile persistence 4892–4913, home logic 7320–7600 (incl. `renderRingHist` 7586), quests 7665–7677, 8614–8665 (HOME_TILES…homeAvail, home edit, `renderHome`), 8727–8937 (home stats, showcase, day notes, `dayView`, history), 8938–9036 (momentum, player card character), todo drag 9104–9116, home edit drag/hold 9185–9204 | `src/logic/home.ts`, `src/screens/home/*` |
| HOME-SHEETS | skill sheets + `skillAction` 5042–5480, `hm` list drag (9212) | `src/sheets/SkillSheet.tsx`, `src/sheets/skillRegister.ts`, `src/logic/skill.ts` |
| HOME-B | 5786–6118 (clan, rank page/history, onboarding, tours, guide, friends, clan pages), journal 8666–8726, shop + `homeAction` 9037–9075, preview bar `pvBar` 4342–4352 | `src/logic/meta.ts`, `src/screens/meta/*` |
| GYM-LOGIC | 5482–5785 | `src/logic/gym.ts` |
| GYM-PAGES | 6119–6438 (gHead, `renderGym` router, muscle map, `renderGymPage`, strength), 6440–6760 (gym pages, stats, exercises, BW, start) | `src/screens/gym/*`, `src/logic/gymStats.ts` |
| GYM-WORKOUT | 6761–6841 gym juice (`celebrateSet`, `setWin`, `celebrateExercise`; NOT buzz/tap/burstAt/confettiField/chime — those are in core), 6842–7319 (`renderWorkout`, `renderGymSheet`, complete, `gymWord`, `isGymHabit`, `autoTickGym`, `finishWorkout`, `gymAction`) | `src/screens/workout/*`, `src/sheets/GymSheet.tsx`, `src/logic/workout.ts` |

Exports other domains rely on (keep these names):
- `src/logic/habits.ts`: everything in its ranges (`stats, stage, xpAt, upgradeXP, penaltyFor, streakBonus, DEFAULTS, STREAK_BONUS_MAX,
  DAY_WIN_XP, persist, removeHabit, persistSettings, active, archived, deleted, PURGE_DAYS, purgeOld, weekStart, monthStart, periodLabel,
  dayResult, canTick, clampRule, orderAll, …`). Effects (`celebrate, playDayWin, habitWin, flashHabit, scrollGrids`) in `src/screens/habits/fx.tsx`.
- `src/logic/home.ts`: everything in 7320–7600 + 7665–7677 + 4892–4913 + `HOME_TILES, homeHide, HOME_BLOCKS, homeBlocks, homeSort, homeEditStart,
  saveHomeEdit, homeTiles, homeAvail, checkLevelUp` and the non-UI helpers from 8727–9036 (`dayRec, persistDays, weekShow, momentumData, attrs, …`).
- `src/logic/gym.ts`: everything in 5482–5785 (`GYM_COLOR, wList, …`). `src/logic/workout.ts`: `gymWord, isGymHabit, autoTickGym, finishWorkout, …`.
- `src/logic/meta.ts`: clan/friends/rank/journal/onboarding/tour helpers (`tourStart, obStart, myClan, friendsList, jrList, …`).
- `src/logic/skill.ts`: non-UI helpers from 5042–5480 (e.g. `dayDone` is 8811 → HOME-A; check ranges).
- Screens/components (contract stubs already exist — replace them, keep the export names):
  `HabitsSection` (habits/HabitsSection.tsx), `HomeSection` (home/HomeSection.tsx), `HistPage, RingHistPage` (home/HistPage.tsx),
  `TodoPage` (home/TodoPage.tsx — BigHead "To do" + `JournalCard` from `src/screens/meta/JournalCard.tsx`),
  `ShopPage, FriendsPage, GuidePage, RankPage, JournalPage` (meta/*.tsx), `ClanPage`, `ClanHistPage`, `FriendPage`, `ClanSetupPage`, `ClanCreatePage`
  (meta/ClanPages.tsx — the gym router shows them for `G().screen` values used by the prototype), `GymSection` (gym/GymSection.tsx; renders
  `WorkoutPage` from `src/screens/workout/WorkoutPage.tsx` when `G().active && !S.gPeek`, uses `usePage().ghost ? "home" : G().screen`),
  `HistoryPage, PRsPage, BadgesPage, TemplatesPage` (src/screens/workout/GymPages.tsx — prototype renderHistory 6978, renderPRs 6979,
  renderBadges 7016, renderTemplates 7029; owned by GYM-WORKOUT, routed by GymSection for `history`/`prs`/`badges`/`templates`),
  `HabitSheets`, `SkillSheet`, `GymSheet` (src/sheets; each returns null when its sheet isn't open; use `Sheet` from chrome).
- Register functions (stubs exist): `registerHabits` (habits/register.ts: the main switch as a catch-all handler, incl. `close`/`close-bg`/`undo`/`cel-close`),
  `registerHome` (home/register.ts), `registerSkill` (sheets/skillRegister.ts: handler for every action except close/close-bg/undo, returning
  false for unknown ones), `registerMeta` (meta/register.ts: `"h-"` handler, overlays), `registerGym` (gym/register.ts — owned by GYM-WORKOUT:
  `"g-"` handler + workout overlays). GYM-PAGES doesn't register a handler; its actions are handled by `gymAction` (GYM-WORKOUT) — the
  prototype's gymAction covers them; port those cases in GYM-WORKOUT.
