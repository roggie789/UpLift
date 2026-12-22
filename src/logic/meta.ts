/* HOME-B logic: clan, friends, rank history, onboarding, tours, guide, journal, shop helpers.
   Prototype lines 4342–4352, 5786–6118, 8666–8726, 9037–9075. */
import { S, G, render } from "../core";
import { keyOf, today, addDays, parse, MON, MONTHS, DAYS } from "../core/dates";
import { weekKey, uid, coinTxt, esc } from "../core/util";
import { UF, KU, unitTxt, reduceFX } from "../core/settings";
import { saveLocal, newId, syncAfterAuth } from "../core/storage";
import { signInEmail, signUpEmail, resetPassword, rememberMeOn, setRememberMe } from "../core/auth";
import { toast } from "../core/toast";
import { floatAt } from "../core/fx";
import { COLORS } from "../ui/iconData";
import { SKINS, SKIN_CATS, SHOP_ORDER, curSkin, skinOwned, skFlip, skModeNow } from "../theme/skins";
import type { Btn } from "../core/actions";
export { SKINS, SKIN_CATS, SHOP_ORDER, curSkin, skinOwned, skModeNow };

/* Cross-domain: import existing modules; missing members resolved lazily so tsc/boot survive until those domains land. */
import * as homeMod from "./home";
import * as gymMod from "./gym";

const home: any = homeMod;
const gym: any = gymMod;

const gritBalance = (...a: any[]) => (home.gritBalance ? home.gritBalance(...a) : 0);
const persistGrit = (...a: any[]) => (home.persistGrit ? home.persistGrit(...a) : (render(), saveLocal()));
const GRIT = new Proxy({ tick: 2, vote: 3, workout: 15, pr: 5, level: 25, levelStep: 5, quests: 20 } as any, { get: (t, k) => (home.GRIT || t)[k] });
const wkGoals = (...a: any[]) => (home.wkGoals ? home.wkGoals(...a) : { gym: 3, habitPct: 75 });
const histFirst = (...a: any[]) => (home.histFirst ? home.histFirst(...a) : keyOf(today()));
const rankAt = (...a: any[]) =>
  home.rankAt
    ? home.rankAt(...a)
    : { rp: 0, r: { name: "Bronze I", c1: "#CD7F32", c2: "#8B5A2B", min: 0, tier: "Bronze", pips: 1 }, next: null, tot: {} };
const rpCtx = (...a: any[]) => (home.rpCtx ? home.rpCtx(...a) : { dw: {}, gym: {} });
const MRANKS = new Proxy([] as any[], { get: (t, k) => (home.MRANKS || t)[k as any] });
const rankBadge = (...a: any[]) => (home.rankBadge ? home.rankBadge(...a) : "");
const rankNow = (...a: any[]) =>
  home.rankNow
    ? home.rankNow(...a)
    : { rp: 0, r: { name: "Bronze I", c1: "#CD7F32", c2: "#8B5A2B", min: 0, tier: "Bronze", pips: 1 }, next: null, falls: 0 };

const persistProfile = (...a: any[]) => home.persistProfile?.(...a) ?? (render(), saveLocal());
const persistJournal = (...a: any[]) => home.persistJournal?.(...a) ?? saveLocal();
const getHabXpCap = () => home.HAB_XP_CAP ?? 5;
const RP = new Proxy({} as any, { get: (_, k) => (home.RP || { habits: 8, food: 8, perfect: 5, liftMult: 2, sessMax: 200 })[k] });
const getRpWindow = () => home.RP_WINDOW ?? 30;

const wList = (...a: any[]) => gym.wList(...a);
const wVol = (...a: any[]) => gym.wVol?.(...a) ?? 0;
const realPrs = (...a: any[]) => gym.realPrs?.(...a) ?? 0;
const exKind = (...a: any[]) => gym.exKind?.(...a) ?? "lift";
const e1 = (...a: any[]) => gym.e1?.(...a) ?? 0;
const ld = (...a: any[]) => gym.ld?.(...a) ?? 0;
const isBW = (...a: any[]) => gym.isBW?.(...a) ?? false;
const persistBW = (...a: any[]) => gym.persistBW?.(...a) ?? saveLocal();
const statsFor = (...a: any[]) => gym.statsFor?.(...a) ?? { reps: 0, vol: 0, time: 0, sets: 0, sessions: (a[0] || []).length };
const gymSameDayLastMonth = (...a: any[]) => gym.gymSameDayLastMonth?.(...a) ?? new Date(a[0].getFullYear(), a[0].getMonth(), 0);
const PPL = new Proxy({} as any, {
  get: (_, k) =>
    (gym.PPL || {
      push: { name: "Push", c: "#D85A30" },
      pull: { name: "Pull", c: "#5B5BD6" },
      legs: { name: "Legs", c: "#2F9E6B" },
      core: { name: "Core", c: "#D9A521" },
      cardio: { name: "Cardio", c: "#E0457B" },
    })[k as string],
});

/* habits.persist / habits.monOf — habits module not created yet; local branch only. */
function persist(h: any) {
  S.habits[h.id] = h;
  render();
  saveLocal();
}
function monOf(d: Date) {
  return addDays(d, -((d.getDay() + 6) % 7));
}

/* ================= CLAN (demo) ================= */
export const FRIENDS: any[] = [];
export const BOSS = { name: "The Iron Golem", hp: 250000 };

export function myGymWeek() {
  const ws = weekKey(),
    tk = keyOf(today());
  const L = wList().filter((w: any) => {
    const k = keyOf(new Date(w.end));
    return k >= ws && k <= tk;
  });
  const kg = L.reduce((a: number, w: any) => a + wVol(w), 0);
  return { kg: Math.round(kg), n: L.length };
}

export function golemSVG(pct: number, dead?: boolean) {
  const cr = pct < 0.66,
    cr2 = pct < 0.33;
  return `<svg class="golem ${dead ? "dead" : ""}" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="60" cy="112" rx="38" ry="5" fill="rgba(0,0,0,.45)"/>
  <g class="g-body">
    <path d="M20 58 Q12 70 14 92 L26 94 Q26 76 32 66 Z" fill="#6b5f57" stroke="#2b221d" stroke-width="2.5" class="g-arm l"/>
    <path d="M100 58 Q108 70 106 92 L94 94 Q94 76 88 66 Z" fill="#6b5f57" stroke="#2b221d" stroke-width="2.5" class="g-arm r"/>
    <rect x="11" y="88" width="18" height="14" rx="4" fill="#4a4f57" stroke="#2b221d" stroke-width="2.5"/>
    <rect x="91" y="88" width="18" height="14" rx="4" fill="#4a4f57" stroke="#2b221d" stroke-width="2.5"/>
    <rect x="38" y="92" width="16" height="16" rx="3" fill="#5c524b" stroke="#2b221d" stroke-width="2.5"/>
    <rect x="66" y="92" width="16" height="16" rx="3" fill="#5c524b" stroke="#2b221d" stroke-width="2.5"/>
    <path d="M28 52 Q30 40 44 38 L76 38 Q90 40 92 52 L90 92 Q60 100 30 92 Z" fill="#7a6d63" stroke="#2b221d" stroke-width="3"/>
    <path d="M40 60 L80 60 L76 80 L44 80 Z" fill="#4a4f57" stroke="#2b221d" stroke-width="2.5"/>
    <circle cx="48" cy="66" r="2.2" fill="#2b221d"/><circle cx="72" cy="66" r="2.2" fill="#2b221d"/><circle cx="48" cy="75" r="2.2" fill="#2b221d"/><circle cx="72" cy="75" r="2.2" fill="#2b221d"/>
    <circle cx="60" cy="70" r="5" fill="#FF6B3A" class="g-core"/>
    <path d="M38 22 Q40 10 60 10 Q80 10 82 22 L82 40 Q60 46 38 40 Z" fill="#857a70" stroke="#2b221d" stroke-width="3"/>
    <path d="M44 26 L56 28 L56 32 L44 31 Z" fill="#2b221d"/><path d="M76 26 L64 28 L64 32 L76 31 Z" fill="#2b221d"/>
    <ellipse cx="50" cy="30" rx="3.2" ry="2" fill="#FFB347" class="g-eye"/><ellipse cx="70" cy="30" rx="3.2" ry="2" fill="#FFB347" class="g-eye"/>
    <path d="M50 38 L54 36 L58 38 L62 36 L66 38 L70 36" fill="none" stroke="#2b221d" stroke-width="2"/>
    ${cr ? `<path d="M46 14 L50 20 L47 24 M84 56 L78 62 L80 68" fill="none" stroke="#2b221d" stroke-width="1.8" stroke-linecap="round"/>` : ""}
    ${cr2 ? `<path d="M34 70 L40 74 L36 82 M66 44 L62 50 L66 54 M58 84 L62 88" fill="none" stroke="#2b221d" stroke-width="1.8" stroke-linecap="round"/>` : ""}
  </g></svg>`;
}

export const fmtKgShort = (v: number) => {
  v = v * UF();
  return v >= 10000 ? (v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k" : Math.round(v).toLocaleString("en-GB");
};

/* Rank history */
const _rhCache: any = {};
export function rankMonth(y: number, m: number) {
  const t = today(),
    last = new Date(y, m + 1, 0),
    end = last > t ? t : last,
    key = keyOf(end) + "|" + wList().length + "|" + Object.keys(S.habits || {}).length;
  if (_rhCache[y + "-" + m] && _rhCache[y + "-" + m].key === key) return _rhCache[y + "-" + m].v;
  const C = rpCtx(),
    fin = rankAt(end, C);
  let peak = fin;
  for (let d = new Date(y, m, 1); d <= end; d = addDays(d, 1)) {
    const R = rankAt(d, C);
    if (R.rp > peak.rp) peak = R;
  }
  const v = { fin, peak, end, cur: last > t };
  _rhCache[y + "-" + m] = { key, v };
  return v;
}

/* ===================== NEW PLAYER FLOW ===================== */
export const OB_HAB: [string, string][] = [
  ["Drink 2L of water", "droplet"],
  ["Read 10 pages", "book-open"],
  ["Walk 8,000 steps", "footprints"],
  ["Take creatine", "pill"],
  ["In bed by 11", "moon"],
  ["Meditate 5 min", "brain"],
  ["Cold shower", "snowflake"],
  ["Morning sunlight", "sun"],
];

export function obStart(replay?: boolean) {
  S.ob = {
    step: replay ? "setup1" : 0,
    replay: !!replay,
    name: S.profile && S.profile.name && S.profile.name !== "You" ? S.profile.name : "",
    color: (S.profile && S.profile.clanColor) || "#E8572A",
    sex: (S.profile && S.profile.sex) || "male",
    bw: "",
    goal: Math.max(1, (wkGoals().gym) || 3),
    hab: [],
    custom: [],
    customDraft: "",
    email: "",
    pw: "",
    remember: rememberMeOn(),
    busy: false,
    err: "",
  };
  render();
}

/** Sync draft fields from S.ob drafts (RN: inputs write into S.ob directly). */
export function obSync() {
  /* no-op in RN — TextInputs update S.ob in onChangeText */
}

export function obClick(a: string, v?: string) {
  const O = S.ob;
  if (!O) return;
  const order: any[] = [0, "signup", "setup1", "setup2", "setup3", "setup4", "done"];
  if (a === "go") {
    O.step = v;
    if (v === "login" || v === "signup") {
      O.email = "";
      O.pw = "";
      O.err = "";
      O.busy = false;
    }
  }
  else if (a === "back") {
    if (O.busy) return;
    const setup = ["setup1", "setup2", "setup3", "setup4", "done"];
    const si = setup.indexOf(O.step);
    if (si > 0) O.step = setup[si - 1];
    else if (si === 0) {
      if (O.replay) {
        S.ob = null;
        render();
        return;
      }
      /* Account is already created — stay on the first setup page. */
      return;
    } else O.step = O.step === "login" || O.step === "signup" ? 0 : order[Math.max(0, order.indexOf(O.step) - 1)];
  } else if (a === "auth") {
    void submitAuth(O, v);
    return;
  } else if (a === "remember") O.remember = !O.remember;
  else if (a === "col") O.color = v;
  else if (a === "sex") O.sex = v;
  else if (a === "goal") O.goal = Math.max(1, Math.min(7, O.goal + +v!));
  else if (a === "hab") {
    const i = +v!,
      k = O.hab.indexOf(i);
    if (k > -1) O.hab.splice(k, 1);
    else O.hab.push(i);
  } else if (a === "skip") {
    O.bw = "";
    O.step = "setup3";
  } else if (a === "cust-add") {
    const n = (O.customDraft || "").trim();
    if (!n) return;
    O.custom = [...(O.custom || []), n];
    O.customDraft = "";
  } else if (a === "cust-del") {
    O.custom = (O.custom || []).filter((_: any, i: number) => i !== +v!);
  } else if (a === "next") {
    if (O.step === "setup1" && !O.name.trim()) {
      toast("Add a player name");
      return;
    }
    O.step = order[order.indexOf(O.step) + 1];
  } else if (a === "finish") {
    obFinish(v === "tour");
    return;
  } else if (a === "noop") {
    void sendReset(O);
    return;
  }
  render();
}

function authFail(O: any, msg: string) {
  if (S.ob) {
    S.ob.err = msg;
    S.ob.busy = false;
  } else if (O) {
    O.err = msg;
    O.busy = false;
  }
  toast(msg);
  render();
}

async function sendReset(O: any) {
  const cur = S.ob || O;
  if (!cur || cur.busy) return;
  const email = String(cur.email || "").trim();
  if (!email) {
    authFail(cur, "Enter your email first");
    return;
  }
  cur.busy = "reset";
  cur.err = "";
  render();
  try {
    await resetPassword(email);
  } catch (e: any) {
    authFail(cur, e?.message || "Couldn't send reset email");
    return;
  }
  if (S.ob) S.ob.busy = false;
  render();
}

async function submitAuth(_O: any, v?: string) {
  const O = S.ob;
  if (!O || O.busy) return;
  if (v !== "email") {
    authFail(O, "Apple and Google sign-in aren't connected yet. Use email.");
    return;
  }
  const email = String(O.email || "").trim();
  const pw = String(O.pw || "");
  if (!email || !pw) {
    authFail(O, "Enter email and password");
    return;
  }
  if (O.step === "signup" && pw.length < 8) {
    authFail(O, "Password must be at least 8 characters");
    return;
  }
  O.busy = O.step === "signup" ? "signup" : "login";
  O.err = "";
  render();
  try {
    if (O.step === "login") {
      await signInEmail(email, pw);
      setRememberMe(!!O.remember);
      if (S.ob) S.ob.pw = "";
      await syncAfterAuth();
      if (!S.profile?.onboarded) {
        if (S.ob) {
          S.ob.step = "setup1";
          S.ob.busy = false;
        }
        render();
        toast("Logged in");
        return;
      }
      S.ob = null;
      render();
      toast("Logged in");
      return;
    }
    const res = await signUpEmail(email, pw);
    if (!res.session) {
      if (S.ob) {
        S.ob.email = "";
        S.ob.pw = "";
        S.ob.step = "login";
        S.ob.busy = false;
        S.ob.err = "";
      }
      render();
      toast("Check your email to confirm the account, then log in.");
      return;
    }
    if (S.ob) S.ob.pw = "";
    setRememberMe(true);
    await syncAfterAuth({ fresh: true });
    if (S.ob) {
      S.ob.step = "setup1";
      S.ob.busy = false;
    }
    render();
  } catch (e: any) {
    authFail(O, e?.message || (O.step === "signup" ? "Couldn't create account" : "Couldn't sign in"));
  }
}

export function obFinish(tour?: boolean) {
  const O = S.ob,
    P = S.profile || {};
  S.profile = {
    ...P,
    name: O.name.trim() || P.name,
    color: O.color,
    clanColor: O.color,
    sex: O.sex,
    wk: { ...(P.wk || {}), gym: O.goal },
    onboarded: true,
    tourGym: tour ? false : true,
    tourHabits: tour ? false : true,
  };
  const kg = parseFloat(O.bw);
  if (kg > 20 && kg < 400) {
    G().bw = [...(G().bw || []).filter((x: any) => x.d !== keyOf(today())), { d: keyOf(today()), kg: kg / UF() }];
    persistBW();
  }
  let ord = (Object.values(S.habits) as any[]).reduce((m: number, h: any) => Math.max(m, h.order ?? 0), -1) + 1;
  [...O.hab.map((i: number) => OB_HAB[i]), ...(O.custom || []).map((n: string) => [n, "sparkles"] as [string, string])].forEach(([n, icn], j) => {
    if (Object.values(S.habits).some((h: any) => !h.deleted && h.name === n)) return;
    persist({ id: newId(), name: n, desc: "", icon: icn, color: COLORS[(ord + j) % COLORS.length], gymLink: false, order: ord++, archived: false, start: keyOf(today()), days: [] });
  });
  persistProfile();
  S.ob = null;
  render();
  S.section = "home";
  render();
  if (tour) setTimeout(() => tourStart("home"), 350);
}

/** Boot check: start onboarding for brand-new local players. */
export function obChk() {
  try {
    if (!S || !S.profile) return setTimeout(obChk, 600);
    if (S.mode === "auth") {
      obStart();
      return;
    }
    if (!S.profile.onboarded && !wList().length && !Object.values(S.habits || {}).some((h: any) => !h.deleted && !h.example)) obStart();
  } catch {
    setTimeout(obChk, 800);
  }
}

/* ---------- spotlight tour ---------- */
export const TOURS: Record<string, [string, string, string][]> = {
  home: [
    [".pcard", "Your player card", "Everything you do earns XP and levels you up. Your monthly rank and coins (spend them in the Shop) live here. 👥 opens your friends."],
    [".tri-btn.t1", "Habits", "Your daily habits. Tick 60% of them to win the day."],
    [".tri-btn.t3", "Gym", "Log your workouts. Every set earns XP, and heavier sets close to your max earn the most."],
    [".dr-card", "This week", "Your weekly gym and habit goals, scored /100: 50% habits, 50% gym. History keeps every past week."],
    [".jr-card", "To do", "Quick tasks for the day. Type to add one, tick it when it's done. Hold and drag to reorder, and Completed shows what you've finished."],
    [".hm-edit", "Settings", "Your profile, weekly goals and Home layout. Help → How it works explains XP, rank, rings, gold and stars."],
  ],
  habits: [
    [".today-card", "Today", "Your daily habits at a glance: how many you've ticked today. Pass the trophy marker (60%) to win the day. Your win streak sits underneath."],
    [".bar .seg", "History views", "Total, Past 7 and Month show each habit's history. Tap a past day on a card to back-fill it."],
    [".hb-acts .icon-btn", "Habit settings", "Archived and deleted habits live here. Restore them, or delete them for good."],
    [".hb-acts .btn-primary", "Add a habit", "Add as many as you like. Start with 2 to 4 you can keep up."],
    [".list .card .hb-more", "Edit, archive or delete", "Tap ••• on a habit to change its name, icon or colour. Archive is at the bottom of that sheet."],
    [".list .card .check", "Tick it off", "Tap the circle to tick today. Streaks make each tick worth more XP. Miss one day after a win and it's held; miss two and the streak breaks."],
  ],
  gym: [
    [".lift-wrap", "LIFT", "Tap LIFT to start a workout: freestyle, from a template, or add a past one you forgot to log."],
    [".lr-box", "Gym rings", "Three rings race last month (or last week, your choice in •••). A full ring is the last period's total, and each segment is a real amount (1 visit, 100 reps, 100 kg). The white tick is where you were on this date last month. Match or beat it and the ring laps and turns gold."],
    [".lr-stars2", "Stars", "★ you've trained this month · ★★ halfway to where you were this time last month · ★★★ level with it or ahead."],
    [".lb-card", "The bars", "The same three stats as bars: this month against this time last month. Tap ••• to pick what the rings track."],
    [".gtile[data-v=templates]", "Templates", "Save your routines and start them in one tap. Any finished workout can be saved as a template."],
    [".gtile.clan", "Clan", "Train with friends. Everyone owns a slice of the clan ring, and it only closes when everyone hits their weekly goal."],
    [".gtile[data-v=stats]", "Stats", "PRs, achievements, your strength badge, gym ring history and every number you've logged."],
    [".gtrain", "Training grid", "Every day you trained, coloured by the template you used. Tap today or a later day to plan a session."],
    [".gh-head", "Workout history", "Every session, week by week. Tap one to see the sets, edit it or save it as a template."],
  ],
};

/** Optional layout rects keyed by tour selector (screens can register via tourAnchor). */
export type TourRect = { left: number; top: number; width: number; height: number; radius?: number };
export const tourAnchors: Record<string, TourRect> = {};
const tourAnchorSubs = new Set<() => void>();
export function onTourAnchor(fn: () => void) {
  tourAnchorSubs.add(fn);
  return () => {
    tourAnchorSubs.delete(fn);
  };
}
function pingTourAnchors() {
  tourAnchorSubs.forEach((f) => {
    try {
      f();
    } catch (_) {}
  });
}
export function tourAnchor(sel: string, rect: TourRect | null) {
  const prev = tourAnchors[sel];
  if (!rect) {
    if (!prev) return;
    delete tourAnchors[sel];
    pingTourAnchors();
    return;
  }
  if (
    prev &&
    Math.abs(prev.left - rect.left) < 1 &&
    Math.abs(prev.top - rect.top) < 1 &&
    Math.abs(prev.width - rect.width) < 1 &&
    Math.abs(prev.height - rect.height) < 1 &&
    (prev.radius || 0) === (rect.radius || 0)
  )
    return;
  tourAnchors[sel] = rect;
  pingTourAnchors();
}

export function tourStart(name: string) {
  const all = TOURS[name] || [];
  const L = all.filter(([sel]) => tourAnchors[sel] || true);
  /* RN: keep every step; hole uses tourAnchors when present */
  if (!L.length) return;
  S.tour = { name, i: 0, L };
  render();
}

export function tourAdvance(a: string) {
  if (!S.tour) return;
  if (a === "back" && S.tour.i > 0) {
    S.tour.i--;
    render();
  } else if (a === "next" && S.tour.i < S.tour.L.length - 1) {
    S.tour.i++;
    render();
  } else {
    const nm = S.tour.name;
    S.tour = null;
    render();
    if (nm === "gym" || nm === "habits") {
      S.profile = { ...S.profile, ["tour" + nm[0].toUpperCase() + nm.slice(1)]: true };
      persistProfile();
    }
  }
}

/* ---------- How it works ---------- */
export const GUIDE = () => {
  const HAB_XP_CAP = getHabXpCap(),
    RP_WINDOW = getRpWindow();
  return [
    ["basics", "sparkles", "The basics", `<p><b>Habits</b> and <b>Gym</b> both earn <b>XP</b>, and XP levels you up. Your level and title show on your player card.</p><p>The Home screen's <b>This week</b> card shows how your week is going, and <b>History</b> under it keeps every past week and month.</p>`],
    ["habits", "check", "Habits", `<ul><li><b>Tick</b> the circle on a habit to mark today done. Tap a past day on its card to back-fill it.</li><li><b>Win the day</b> by ticking 60% of your habits (the trophy marker on the Today bar). Wins build your <b>day-win streak</b>.</li><li><b>Streaks:</b> each habit has its own streak and best. The longer the streak, the more XP each tick earns. Miss one day after a win and it's <b>held</b> (hatched); miss a second and the streak breaks.</li><li>Your best ${HAB_XP_CAP} ticks a day earn XP and coins. Extra habits still count for streaks and winning the day.</li><li><b>Tap •••</b> on a habit to edit it, and <b>Archive</b> is at the bottom of that sheet. <b>Hold and drag</b> a card to reorder. Archived and deleted habits are in habit Settings (⚙).</li></ul>`],
    ["xp", "zap", "XP & levels", `<ul><li><b>Habits:</b> each tick earns XP, and more the longer your streak. Your best ${HAB_XP_CAP} ticks a day count. <b>Win the day</b> (tick 60% of your habits) adds a bonus.</li><li><b>Gym:</b> every set earns XP. Sets close to your max earn far more than easy ones. Later working sets get a fatigue bonus of up to +40%, and each session this month adds +5% to the next.</li></ul>`],
    ["grit", "coins", "Coins", `<p>Spend coins in the <b>Shop</b> on themes. You earn it by:</p><ul><li>${GRIT.tick} per habit tick, ${GRIT.workout} per workout, ${GRIT.pr} per real PR;</li><li>levelling up;</li><li>beating last month at the gym: +10 per stat, +25 if you beat them all.</li></ul>`],
    ["rank", "crown", "Rank", `<p>Your rank is earned from the <b>last ${RP_WINDOW} days</b>, so it goes up when you're consistent and drifts down if you stop. Rank points come from:</p><ul><li>winning the day on habits (+${RP.habits} a day);</li><li>hitting your food goal (+${RP.food} a day), and a perfect day of all three (+${RP.perfect});</li><li>gym: your strength score (up to ${100 * RP.liftMult}) plus sessions against your weekly goal (up to ${RP.sessMax}).</li></ul><p>Ranks go Bronze → Silver → Gold → Diamond → Obsidian → Master, each with I · II · III.</p>`],
    ["week", "target", "This week ring", `<p>Your weekly gym and habit goals. Scored /100, 50% habit, 50% gym.</p>`],
    ["lift", "dumbbell", "Gym rings", `<p>Three rings sit round <b>LIFT</b>: Visits, Reps and Weight by default. Tap ••• under them to pick others, and to race <b>last month</b> or <b>last week</b>.</p><ul><li>A <b>full ring = last month's (or week's) total</b>. Each segment is a real amount, e.g. 1 visit or 100 reps, and only whole segments fill.</li><li>The <b>white tick</b> is where you were on the same date last month.</li><li><b>Match or beat last month and the ring laps and turns gold.</b></li><li><b>Stars:</b> ★ you've trained this month · ★★ halfway to where you were this time last month · ★★★ level with it or ahead.</li><li>Your first month (or week) shows full rings: it sets the standard. A quiet month makes the next one easier to beat, which helps you get back into it.</li></ul><p>Stats → <b>Gym ring history</b> shows every month.</p>`],
    ["gold", "star", "Gold sessions", `<p>A session is <b>gold</b> when you <b>beat your last time</b>. Each exercise is compared with the last time you did it: more weight, more reps at the same weight, or a better estimated max.</p><ul><li>Gold if at least <b>half</b> of the exercises you've done before improved, or you hit a real PR.</li><li>New exercises don't count either way. A deload is simply not gold; you're never punished for turning up.</li></ul>`],
    ["clan", "users", "Clans", `<ul><li>Everyone owns a <b>slice</b> of the clan ring: their own weekly gym goal, in their colour.</li><li>The ring <b>closes only when everyone hits their goal</b>. Closed weeks in a row make the clan streak.</li><li><b>Gold stars:</b> the clan collects one gold session per member each week.</li><li><b>Monthly challenge:</b> beat last month's clan totals for sessions, reps and weight. Each bar shows who contributed.</li><li>A leader creates the clan and invites friends (up to 8). Invited friends count once they accept.</li></ul>`],
    ["prs", "trophy", "PRs & strength", `<ul><li>A <b>PR</b> beats your best estimated 1-rep max or your heaviest set on an exercise. Your first 3 sessions of an exercise are placement, so those don't count yet.</li><li>The PR page shows your <b>E1RM</b> from sets of 2–12 reps, or your real <b>1RM</b> if a single beats it. Bodyweight moves show your most reps in one set.</li><li>Your <b>strength badge</b> scores bench, deadlift and squat against your bodyweight, from Bronze to Master.</li></ul>`],
    ["ach", "trophy", "Achievements", `<p>48 achievements, each with 6 levels from Bronze to Master. They're worked out from your history, so they can't be farmed with easy sets.</p>`],
  ] as [string, string, string, string][];
};

/* ===== Friends + Clan set-up ===== */
export const CLAN_MAX = 8;
export const myClan = () => (S.profile || {}).clan || null;
export const frCode = () => (S.profile && S.profile.frCode) || "";
export function friendsList() {
  const P = S.profile || {};
  return Array.isArray(P.friends) ? P.friends : [];
}
export const rankByName = (n: string) => MRANKS.find((r: any) => r.name === n) || MRANKS[0];

export function ccSync() {
  /* RN: S.cc.name updated via onChangeText */
}

export const CLAN: any = {
  name: "Iron Pact",
  streak: 3,
  goals: { jack: 3, ed: 4, jamie: 3, james: 5 },
  done: { jack: 3, ed: 2, jamie: 3, james: 4 },
  prs: { jack: 1, ed: 0, jamie: 2, james: 1 },
  gold: { jack: 2, ed: 0, jamie: 1, james: 1 },
  month: { jack: [12, 11, 14], ed: [8, 10, 13], jamie: [10, 9, 12], james: [17, 15, 20] },
  per: {
    jack: { reps: 310, vol: 9200, gold: 0.45, prs: 0.25 },
    ed: { reps: 260, vol: 7400, gold: 0.3, prs: 0.15 },
    jamie: { reps: 290, vol: 8100, gold: 0.4, prs: 0.3 },
    james: { reps: 340, vol: 11800, gold: 0.5, prs: 0.2 },
  },
};

export function exBest(name: string, x: any, iso: string) {
  let e = 0,
    kg = 0,
    r = 0,
    v = 0;
  const k = exKind(name);
  (x.sets || []).forEach((s: any) => {
    if (!s.done) return;
    if (k === "cardio") {
      v = Math.max(v, +s.min || 0);
      return;
    }
    if (k === "hold") {
      v = Math.max(v, +s.sec || 0);
      return;
    }
    const l = ld(name, s, iso),
      reps = +s.reps || 0;
    if (isBW(name) && !+s.kg) {
      v = Math.max(v, reps);
      return;
    }
    const est = reps === 1 ? l : e1(l, reps);
    if (est > e) {
      e = est;
      kg = l;
      r = reps;
    }
  });
  return { e, kg, r, v };
}

export function goldInfo(w: any) {
  const all = wList()
    .filter((o: any) => o.end < w.end)
    .sort((a: any, b: any) => b.end.localeCompare(a.end));
  let rep = 0,
    up = 0;
  (w.exercises || []).forEach((x: any) => {
    const prev = all.find((o: any) => (o.exercises || []).some((y: any) => y.name === x.name && (y.sets || []).some((s: any) => s.done)));
    if (!prev) return;
    const a = exBest(x.name, x, w.end),
      b = exBest(x.name, prev.exercises.find((y: any) => y.name === x.name), prev.end);
    if (!a.e && !a.v) return;
    rep++;
    if (a.v || b.v ? a.v > b.v : a.e > b.e + 0.01 || (a.kg > b.kg && a.r >= b.r) || (a.kg === b.kg && a.r > b.r)) up++;
  });
  return { rep, up, gold: (rep > 0 && up * 2 >= rep) || realPrs(w) > 0 };
}

export const CLAN_COLS = ["#E8572A", "#D99A2B", "#E3C32B", "#7BC74D", "#2F9E6B", "#2EB5A6", "#5BC0F0", "#3B7BD8", "#7B5CE0", "#B25CD6", "#D2528A", "#9A9A96"];

export function clanMe() {
  const me = myGymWeek(),
    g = Math.max(1, wkGoals().gym || 3);
  return {
    id: "me",
    me: true,
    name: S.profile && S.profile.name && S.profile.name !== "You" ? S.profile.name : "You",
    color: (S.profile && S.profile.clanColor) || "#E8572A",
    goal: g,
    done: me.n,
    prs: wList()
      .filter((w: any) => keyOf(new Date(w.end)) >= weekKey())
      .reduce((a: number, w: any) => a + realPrs(w), 0),
    gold: wList()
      .filter((w: any) => keyOf(new Date(w.end)) >= weekKey())
      .filter((w: any) => goldInfo(w).gold).length,
  };
}

export function clanMembers() {
  const C = myClan(),
    ids = C ? C.members || [] : [],
    F = friendsList();
  return [
    clanMe(),
    ...F.filter((f: any) => ids.includes(f.id)).map((f: any) => ({
      id: f.id,
      name: f.name,
      color: f.color,
      goal: f.goal || 3,
      done: f.done || 0,
      prs: f.prs || 0,
      gold: f.gold || 0,
      f,
    })),
  ];
}

export function clanRingSVG(M: any[]) {
  const cx = 132,
    R = 104,
    SW = 24,
    tot = M.reduce((a, m) => a + m.goal, 0),
    gapM = 0.05,
    gapS = 0.018,
    L = 2 * Math.PI,
    free = L - gapM * M.length,
    per = free / Math.max(1, tot);
  let a = -Math.PI / 2,
    o = "",
    gl = "",
    gb = "",
    ed = "";
  const arc = (a0: number, a1: number, r: number) => {
    const x0 = cx + r * Math.cos(a0),
      y0 = cx + r * Math.sin(a0),
      x1 = cx + r * Math.cos(a1),
      y1 = cx + r * Math.sin(a1);
    return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  M.forEach((m) => {
    a += gapM / 2;
    for (let k = 0; k < m.goal; k++) {
      const a0 = a + gapS / 2,
        a1 = a + per - gapS / 2,
        on = k < Math.min(m.done, m.goal),
        gd = k < Math.min(m.gold || 0, m.goal);
      const pth = `<path d="${arc(a0, a1, R)}" fill="none" stroke="${m.color}" stroke-width="${SW}" stroke-opacity="${on ? 1 : 0.22}" stroke-linecap="butt"/>`;
      o += pth;
      if (on) gl += pth;
      {
        const ro = R + SW / 2 - 0.6,
          ri = R - SW / 2 + 0.6,
          P = (r: number, t: number) => `${(cx + r * Math.cos(t)).toFixed(2)} ${(cx + r * Math.sin(t)).toFixed(2)}`;
        ed += `<path d="M${P(ro, a0)}A${ro} ${ro} 0 0 1 ${P(ro, a1)}L${P(ri, a1)}A${ri} ${ri} 0 0 0 ${P(ri, a0)}Z" fill="none" stroke="${m.color}" stroke-opacity="${on ? 0.5 : 0.2}" stroke-width="1"/>`;
      }
      if (gd) {
        const ro = R + SW / 2 - 1.2,
          ri = R - SW / 2 + 1.2,
          P = (r: number, t: number) => `${(cx + r * Math.cos(t)).toFixed(2)} ${(cx + r * Math.sin(t)).toFixed(2)}`;
        gb += `<path d="M${P(ro, a0)}A${ro} ${ro} 0 0 1 ${P(ro, a1)}L${P(ri, a1)}A${ri} ${ri} 0 0 0 ${P(ri, a0)}Z" fill="none" stroke="#F5C542" stroke-width="2"/>`;
      }
      a += per;
    }
    a += gapM / 2;
  });
  return `<svg viewBox="0 0 264 264" aria-hidden="true"><g opacity=".55">${gl}</g><g>${o}</g>${ed}${gb}</svg>`;
}

export const CLAN_STATS: any = {
  sessions: { n: "Sessions", u: "" },
  gold: { n: "Gold sessions", u: "" },
  reps: { n: "Reps", u: "" },
  vol: { n: "Weight lifted", u: "kg" },
  prs: { n: "PRs", u: "" },
};

export function clanMonthVals(m: any, key: string) {
  if (!m.me) {
    const [n, np, nl] = CLAN.month[m.id],
      r = key === "sessions" ? 1 : CLAN.per[m.id][key];
    return { cur: n * r, then: np * r, last: nl * r };
  }
  const t = today(),
    mk = keyOf(t).slice(0, 7),
    lk = keyOf(new Date(t.getFullYear(), t.getMonth() - 1, 1)).slice(0, 7),
    ek = keyOf(gymSameDayLastMonth(t)),
    ws = wList();
  const cur = ws.filter((w: any) => (w.end || "").slice(0, 7) === mk),
    lw = ws.filter((w: any) => (w.end || "").slice(0, 7) === lk),
    thn = lw.filter((w: any) => keyOf(new Date(w.end)) <= ek);
  const f = (L: any[]) => (key === "gold" ? L.filter((w) => goldInfo(w).gold).length : key === "prs" ? L.reduce((a, w) => a + realPrs(w), 0) : statsFor(L)[key]);
  return { cur: f(cur), then: f(thn), last: f(lw) };
}

export function clanMonthBars(M: any[]) {
  const t = today(),
    lm = new Date(t.getFullYear(), t.getMonth() - 1, 1),
    dLeft = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate() - t.getDate();
  const bars = (["sessions", "reps", "vol"] as const).map((key) => {
    const st = CLAN_STATS[key],
      V = M.map((m) => ({ m, ...clanMonthVals(m, key) })),
      cur = V.reduce((a, x) => a + x.cur, 0),
      then = V.reduce((a, x) => a + x.then, 0),
      last = V.reduce((a, x) => a + x.last, 0),
      top = Math.max(cur, last, 1),
      pc = (v: number) => +((100 * v) / top).toFixed(2);
    const fmt = (v: number) => (key === "vol" ? fmtKgShort(v) : Math.round(v).toLocaleString("en-GB")),
      ahead = cur >= then,
      beat = cur >= last && last > 0;
    let x = 0;
    const segs = V.filter((v) => v.cur > 0).map((v) => {
      const w = (100 * v.cur) / top;
      const seg = { left: +x.toFixed(2), width: +w.toFixed(2), color: v.m.color };
      x += w;
      return seg;
    });
    return { beat, key, st, cur, last, then, ahead, fmt, pc, segs, markThen: pc(then), markLast: pc(last) };
  });
  const won = bars.filter((b) => b.beat).length;
  return { bars, won, dLeft, lm };
}

/* Clan ring history */
const _hsh = (str: string) => {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
export function clanDemoWeek(id: string, wk: string) {
  const g = CLAN.goals[id] || 3,
    h = _hsh(id + wk),
    done = Math.max(0, g - (h % 5 === 0 ? 2 : h % 3 === 0 ? 1 : 0)) + (h % 7 === 0 ? 1 : 0);
  return { goal: g, done, gold: Math.min(done, h % (g + 1)) };
}
export function clanMeWeek(days: string[]) {
  const L = wList().filter((w: any) => {
    const k = keyOf(new Date(w.end));
    return k >= days[0] && k <= days[days.length - 1];
  });
  return { done: L.length, gold: L.filter((w: any) => goldInfo(w).gold).length };
}
export function clanSnapWeek(C: any, wk: string) {
  const days = [...Array(7)].map((_, i) => keyOf(addDays(parse(wk), i))),
    me = clanMe(),
    ids = C.members || [],
    F = friendsList();
  const M = [
    { id: "me", name: me.name, color: me.color, goal: me.goal, ...clanMeWeek(days) },
    ...ids
      .map((id: string) => {
        const f = F.find((x: any) => x.id === id);
        return f ? { id, name: f.name, color: f.color, ...clanDemoWeek(id, wk) } : null;
      })
      .filter(Boolean),
  ];
  return { M, closed: M.every((m: any) => m.done >= m.goal), gold: M.reduce((a: number, m: any) => a + Math.min(m.gold, m.goal), 0), need: M.length };
}
export function clanSnapMonth(C: any, mk: string) {
  const y = +mk.slice(0, 4),
    mo = +mk.slice(5, 7) - 1,
    last = new Date(y, mo + 1, 0),
    days: string[] = [];
  for (let d = new Date(y, mo, 1); d <= last; d = addDays(d, 1)) days.push(keyOf(d));
  const wks: string[] = [];
  for (let d = monOf(new Date(y, mo, 1)); d <= last; d = addDays(d, 7)) if (d.getMonth() === mo) wks.push(keyOf(d));
  const me = clanMe(),
    ids = C.members || [],
    F = friendsList(),
    sc = days.length / 7;
  const M = [
    { id: "me", name: me.name, color: me.color, goal: Math.max(1, Math.round(me.goal * sc)), ...clanMeWeek(days) },
    ...ids
      .map((id: string) => {
        const f = F.find((x: any) => x.id === id);
        if (!f) return null;
        const W = wks.map((w) => clanDemoWeek(id, w));
        return { id, name: f.name, color: f.color, goal: Math.max(1, Math.round((f.goal || 3) * sc)), done: W.reduce((a, x) => a + x.done, 0), gold: W.reduce((a, x) => a + x.gold, 0) };
      })
      .filter(Boolean),
  ];
  const tk0 = keyOf(today()),
    weeksClosed = wks.filter((w) => {
      if (keyOf(addDays(parse(w), 6)) >= tk0) return false;
      const W = (C.snap || {})["w" + w] || clanSnapWeek(C, w);
      return W && W.closed;
    }).length;
  return { M, closed: M.every((m: any) => m.done >= m.goal), gold: M.reduce((a: number, m: any) => a + m.gold, 0), weeksClosed, weeks: wks.length };
}

export function clanHistData(mode: string) {
  const C = myClan();
  if (!C) return [];
  const t = today(),
    tk = keyOf(t),
    start = C.demo ? keyOf(addDays(t, -120)) : C.created || tk,
    snap = { ...(C.snap || {}) };
  let changed = false;
  const out: any[] = [];
  if (mode === "w") {
    for (let wk = keyOf(monOf(t)), i = 0; i < 20; i++, wk = keyOf(addDays(parse(wk), -7))) {
      const end = keyOf(addDays(parse(wk), 6));
      if (end < start) break;
      const cur = end >= tk,
        key = "w" + wk;
      let S2 = snap[key];
      if (!S2 || cur) {
        S2 = clanSnapWeek(C, wk);
        if (!cur) {
          snap[key] = S2;
          changed = true;
        }
      }
      const mon = parse(wk);
      out.push({ wk, lab: `${MON[mon.getMonth()]} week ${Math.ceil(mon.getDate() / 7)}`, cur, ...S2 });
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const d = new Date(t.getFullYear(), t.getMonth() - i, 1),
        mk = keyOf(d).slice(0, 7),
        end = keyOf(new Date(d.getFullYear(), d.getMonth() + 1, 0));
      if (end < start) break;
      const cur = end >= tk,
        key = "m" + mk;
      let S2 = snap[key];
      if (!S2 || cur) {
        S2 = clanSnapMonth({ ...C, snap }, mk);
        if (!cur) {
          snap[key] = S2;
          changed = true;
        }
      }
      out.push({ lab: MONTHS[d.getMonth()], cur, ...S2 });
    }
  }
  if (changed) {
    S.profile = { ...S.profile, clan: { ...C, snap } };
    persistProfile();
  }
  return out;
}

/* Clan rewards */
export const CHEST: any = {
  bronze: { n: "Bronze chest", c: 25, a: "#E7A56B", b: "#9A5B2A", d: "#5A3014" },
  silver: { n: "Silver chest", c: 40, a: "#F1F4F7", b: "#9AA6B2", d: "#4E5866" },
  gold: { n: "Gold chest", c: 50, a: "#FFE69A", b: "#D9A521", d: "#7A5200" },
};
export const CLAN_UNLOCKS: [number, string, string, string][] = [
  [2, "Clan banner", "A banner across the top of the clan card", "flag"],
  [3, "Clan tag", "Your clan's tag next to every member's name", "tag"],
  [5, "Neon ring", "A glowing style for the clan ring", "sparkles"],
  [7, "Avatar frames", "A clan frame round every member's avatar", "circle"],
  [10, "Gold rim", "A gold rim on the clan ring", "crown"],
];
export function chestTier(W: any) {
  if (!W || !W.closed) return null;
  return W.gold >= W.need ? "silver" : "bronze";
}
export function chestFor(W: any) {
  const t = chestTier(W);
  if (!t) return null;
  const me = W.M.find((m: any) => m.id === "me"),
    best = Math.max(...W.M.map((m: any) => m.gold || 0)),
    mvp = !!me && me.gold > 0 && me.gold === best;
  return { t, coins: CHEST[t].c + (mvp ? 10 : 0), mvp };
}
export function chestSVG(t: string, open: boolean, size: number) {
  const C = CHEST[t] || { a: "#8A8A86", b: "#5A5A56", d: "#2A2A28" },
    id = "ch" + Math.random().toString(36).slice(2, 6);
  return `<svg viewBox="0 0 120 110" width="${size}" height="${(size * 110) / 120}" aria-hidden="true"><defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9B5E34"/><stop offset="1" stop-color="#5E3218"/></linearGradient><linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.a}"/><stop offset=".55" stop-color="${C.b}"/><stop offset="1" stop-color="${C.d}"/></linearGradient><radialGradient id="${id}g" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".95"/><stop offset="1" stop-color="#FFC940" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="60" cy="103" rx="44" ry="5" fill="rgba(0,0,0,.35)"/>
    ${open ? `<ellipse cx="60" cy="52" rx="46" ry="30" fill="url(#${id}g)"/>` : ""}
    <rect x="14" y="50" width="92" height="50" rx="7" fill="url(#${id}w)" stroke="${C.d}" stroke-width="2.5"/>
    <rect x="14" y="50" width="92" height="9" fill="rgba(0,0,0,.18)"/>
    <rect x="24" y="50" width="10" height="50" fill="url(#${id}m)"/><rect x="86" y="50" width="10" height="50" fill="url(#${id}m)"/>
    <rect x="14" y="88" width="92" height="7" fill="url(#${id}m)"/>
    ${open ? `<g><circle cx="48" cy="46" r="7" fill="#F5C542" stroke="#B8860B" stroke-width="1.5"/><circle cx="62" cy="40" r="7" fill="#FFD966" stroke="#B8860B" stroke-width="1.5"/><circle cx="75" cy="47" r="7" fill="#F5C542" stroke="#B8860B" stroke-width="1.5"/></g>` : ""}
    <g><path d="M14 50 V36 Q14 18 60 18 Q106 18 106 36 V50 Z" fill="url(#${id}w)" stroke="${C.d}" stroke-width="2.5"/><path d="M24 50 V30 Q26 22 34 21 V50Z M86 21 Q94 22 96 30 V50 H86Z" fill="url(#${id}m)"/><path d="M14 44 H106 V50 H14Z" fill="url(#${id}m)"/></g>
    ${open ? "" : `<rect x="51" y="44" width="18" height="20" rx="3" fill="url(#${id}m)" stroke="${C.d}" stroke-width="2"/><circle cx="60" cy="52" r="2.6" fill="${C.d}"/><rect x="59" y="53" width="2" height="6" fill="${C.d}"/>`}</svg>`;
}
export function clanLevel() {
  const W = clanHistData("w").filter((x: any) => !x.cur),
    Mo = clanHistData("m").filter((x: any) => !x.cur);
  let xp = 0;
  W.forEach((x: any) => {
    if (x.closed) xp += 100;
    xp += 20 * Math.min(x.gold, x.need);
  });
  Mo.forEach((x: any) => {
    if (x.closed) xp += 300;
  });
  let L = 1,
    need = 300,
    rem = xp;
  while (rem >= need) {
    rem -= need;
    L++;
    need = 300 * L;
  }
  return { xp, L, rem, need, closedWeeks: W.filter((x: any) => x.closed).length };
}

export function clanStreak() {
  let n = 0;
  const closed = clanMembers().every((m: any) => m.done >= m.goal);
  for (const x of clanHistData("w").filter((x: any) => !x.cur)) {
    if (x.closed) n++;
    else break;
  }
  return n + (closed ? 1 : 0);
}

/* ===== Journal ===== */
export const JR_MOODS: [number, string, string][] = [
  [1, "Rough", "#D24B4B"],
  [2, "Meh", "#E8A33D"],
  [3, "OK", "#9AA0A6"],
  [4, "Good", "#5BBF7A"],
  [5, "Great", "#2F9E6B"],
];
export const jrList = () =>
  ((S.journal && S.journal.entries) || []).slice().sort((a: any, b: any) => (b.date + (b.at || "")).localeCompare(a.date + (a.at || "")));
export const jrDate = (k: string) => {
  const d = parse(k),
    t = keyOf(today());
  return k === t ? "Today" : k === keyOf(addDays(today(), -1)) ? "Yesterday" : `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() !== today().getFullYear() ? " " + d.getFullYear() : ""}`;
};
export function jrStreak() {
  const ks = new Set(jrList().map((e: any) => e.date));
  let n = 0,
    d = today();
  if (!ks.has(keyOf(d))) d = addDays(d, -1);
  while (ks.has(keyOf(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
export const jrMood = (m: any) => JR_MOODS.find((x) => x[0] === +m);

export function jrClean() {
  (S.journal.entries || []).forEach((e: any) => {
    if (e.parts && e.parts.length > 1) {
      const k = e.parts.filter((p: any, i: number) => i === 0 || (p.text || "").trim());
      if (k.length !== e.parts.length) e.parts = k;
    }
  });
  const L = S.journal.entries || [],
    keep = L.filter((e: any) => (e.title || "").trim() || (e.text || "").trim());
  if (keep.length !== L.length) {
    S.journal.entries = keep;
    persistJournal();
    return true;
  }
  return false;
}

export function jrStamp(e: any) {
  const d = parse(e.date),
    at0 = (e.parts && e.parts[0] && e.parts[0].at) || e.at,
    t = at0 && /^\d{4}-/.test(at0) ? new Date(at0) : null,
    same = t && keyOf(t) === e.date;
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}${same ? ` · ${String(t!.getHours()).padStart(2, "0")}:${String(t!.getMinutes()).padStart(2, "0")}` : ""}`;
}

let _jrT: any = null;
export const JR_GAP = 60 * 60 * 1000;
export function jrParts(e: any) {
  if (!e.parts) e.parts = [{ at: e.at && /^\d{4}-/.test(e.at) ? e.at : new Date(e.date + "T12:00:00").toISOString(), text: e.text || "" }];
  return e.parts;
}
export function jrToday() {
  const now = new Date(),
    tk = keyOf(now);
  let e = (S.journal.entries || []).filter((x: any) => x.date === tk).sort((a: any, b: any) => (a.at || "").localeCompare(b.at || ""))[0];
  if (!e) {
    e = { id: "jr" + uid(), date: tk, title: "", text: "", mood: 0, at: now.toISOString(), parts: [{ at: now.toISOString(), text: "" }] };
    S.journal.entries = [...(S.journal.entries || []), e];
    return e;
  }
  const P = jrParts(e),
    last = P[P.length - 1],
    t = new Date(last.edited || last.at).getTime();
  if ((last.text || "").trim() && +now - t >= JR_GAP) P.push({ at: now.toISOString(), text: "" });
  return e;
}
export function jrOpenToday() {
  jrClean();
  const e = jrToday();
  S.jrPage = jrBook().findIndex((x: any) => x.id === e.id);
  S.jrSearch = false;
  S.jrQ = "";
  S.skillSheet = null;
  S.section = "journal";
  S.spEnter = true;
  render();
}
export function jrBook() {
  return ((S.journal && S.journal.entries) || []).slice().sort((a: any, b: any) => (a.date + (a.at || "")).localeCompare(b.date + (b.at || "")));
}

/** Autosave journal field edits (title / part text). */
export function jrFieldEdit(id: string, jf: string, value: string, k?: number) {
  const en = (S.journal.entries || []).find((x: any) => x.id === id);
  if (!en) return;
  if (jf === "part") {
    const P = jrParts(en),
      pt = P[+k!];
    if (pt) {
      pt.text = value;
      pt.edited = new Date().toISOString();
    }
    en.text = P.map((x: any) => x.text || "")
      .filter((x: string) => x.trim())
      .join("\n\n");
  } else en[jf] = value;
  clearTimeout(_jrT);
  _jrT = setTimeout(() => {
    if ((en.title || "").trim() || (en.text || "").trim()) persistJournal();
  }, 600);
}

export function jrGotoDate(k: string) {
  if (!k) return;
  const B = jrBook();
  if (!B.length) return;
  let j = -1;
  B.forEach((x: any, i: number) => {
    if (x.date <= k) j = i;
  });
  if (j < 0) j = 0;
  const exact = B[j].date === k;
  S.jrFlip = j > (S.jrPage ?? 0) ? "flip-next" : "flip-prev";
  S.jrPage = j;
  render();
  if (!exact) toast(`No entry on that day. Showing ${jrDate(B[j].date)}.`);
}

/* ---------- preview bar ---------- */
export function pvBackScroll() {
  /* RN Page scrolls to top on nav; restore is best-effort via S.pvY if a screen reads it */
}

/** Data for the preview overlay (null when not previewing). */
export function pvBarData() {
  const id = S.previewSkin;
  if (!id) {
    S.pvBg = null;
    return null;
  }
  const s = SKINS.find((k) => k.id === id);
  if (!s) {
    S.previewSkin = null;
    return null;
  }
  const own = skinOwned(id),
    bal = gritBalance(),
    armed = S.buyArmed === id;
  const flip = !(id === "default" || id === "dark");
  return { id, s, own, bal, armed, flip };
}

/* ---------- shop + homeAction ---------- */
export function homeAction(a: string, b: Btn): boolean {
  const v = b.dataset.v;
  if (a !== "h-buy") S.buyArmed = null;
  switch (a) {
    case "h-claim": {
      const tk = keyOf(today());
      if (!(S.grit.claims || []).includes(tk)) {
        S.grit = { ...S.grit, claims: [...(S.grit.claims || []), tk] };
        const r = b.getBoundingClientRect();
        persistGrit();
        floatAt(r, "+" + GRIT.quests + " Gold");
      }
      return true;
    }
    case "h-buy": {
      const s = SKINS.find((k) => k.id === v);
      if (!s || skinOwned(v!)) return true;
      if (gritBalance() < (s.price || 0)) {
        toast("Not enough coins yet.");
        return true;
      }
      if (S.buyArmed !== v) {
        S.buyArmed = v;
        render();
        return true;
      }
      const was = S.previewSkin;
      S.buyArmed = null;
      S.previewSkin = null;
      if (was) S.section = "shop";
      S.grit = { ...S.grit, spent: (S.grit.spent || 0) + (s.price || 0), owned: [...(S.grit.owned || []), v], skin: v };
      S.profile = { ...S.profile, skinChosen: true };
      persistGrit();
      if (was) {
        render();
        pvBackScroll();
      }
      toast(`Unlocked ${s.name}. It's on now.`);
      return true;
    }
    case "h-mrange":
      S.momRange = v;
      render();
      return true;
    case "h-shopmode": {
      const cur = curSkin();
      if (cur === "default" || cur === "dark") {
        S.grit = { ...S.grit, bg: v, skin: v === "dark" ? "dark" : "default" };
        S.profile = { ...S.profile, skinChosen: true };
      }
      else S.grit = { ...S.grit, bg: v, bgBy: { ...(S.grit.bgBy || {}), [cur]: v } };
      persistGrit();
      render();
      return true;
    }
    case "h-skmode": {
      const m = b.dataset.m;
      S.grit = { ...S.grit, bgBy: { ...(S.grit.bgBy || {}), [v!]: m } };
      persistGrit();
      return true;
    }
    case "h-bgmode": {
      S.grit = { ...S.grit, bg: v === "theme" ? null : v };
      persistGrit();
      render();
      return true;
    }
    case "h-equip": {
      const was = S.previewSkin;
      if (was && S.pvBg && skFlip(v!)) S.grit = { ...S.grit, bgBy: { ...(S.grit.bgBy || {}), [v!]: S.pvBg } };
      S.previewSkin = null;
      S.grit = { ...S.grit, skin: v };
      S.profile = { ...S.profile, skinChosen: true };
      if (was) S.section = "shop";
      persistGrit();
      if (was) pvBackScroll();
      toast("Theme equipped.");
      return true;
    }
    case "h-pv-mode": {
      const cur = S.pvBg === "dark" ? "dark" : S.pvBg === "light" ? "light" : skModeNow(S.previewSkin || curSkin());
      S.pvBg = cur === "dark" ? "light" : "dark";
      render();
      return true;
    }
    case "h-preview": {
      if (curSkin() === v && !S.previewSkin) return true;
      if (!S.previewSkin) S.pvY = 0;
      S.pvBg = skFlip(v!) ? skModeNow(v!) : null;
      S.previewSkin = v;
      S.section = "home";
      S.homeAnim = false;
      render();
      return true;
    }
    case "h-pv-exit":
      S.previewSkin = null;
      S.section = "shop";
      render();
      pvBackScroll();
      return true;
  }
  return false;
}

/* Re-exports useful in screens */
export { gritBalance, rankNow, rankBadge, MRANKS, histFirst, persistProfile, coinTxt, esc, unitTxt, KU, PPL, reduceFX, wList, statsFor };
