/* Habit XP, streaks, persistence helpers — ported from UpliftXP-prototype.html 4203–4239, 4245–4247, 4285–4298, day maths, orderAll. */
import { S, render } from "../core/state";
import { today, keyOf, parse, addDays, MON, MONTHS } from "../core/dates";
import { saveLocal, newId } from "../core/storage";

export { newId };

/* ---------- XP + streak maths ---------- */
export const DEFAULTS = { start: 10, cap: 15, days: 66, floor: 55 };
export const STREAK_BONUS_MAX = 5,
  DAY_WIN_XP = 10;
export const streakBonus = (run: number) => Math.min(STREAK_BONUS_MAX, Math.floor(run / 7));

/** XP rebalance: anyone still on an old default moves to 10→15. */
export function upgradeXP() {
  const o = S.settings;
  if ((o.start === 5 && o.cap === 10) || (o.start === 200 && o.cap === 300) || (o.start === 20 && o.cap === 30) || (o.start === 40 && o.cap === 60)) {
    S.settings.start = DEFAULTS.start;
    S.settings.cap = DEFAULTS.cap;
  }
}
export function xpAt(p: number, x: any = S.settings) {
  const T = x.days;
  if (p <= 0) return 0;
  if (T <= 1) return x.cap;
  return Math.round(x.start + (x.cap - x.start) * (Math.min(p, T) - 1) / (T - 1));
}
export function penaltyFor(missRun: number) {
  return missRun === 2 ? 2 : missRun > 2 ? 1 : 0;
}
export function stats(h: any, x: any = S.settings) {
  const set = new Set<string>(h.days || []);
  const T = x.days,
    floor = Math.min(x.floor, T);
  const t = today(),
    tk = keyOf(t),
    doneToday = set.has(tk);
  let d = parse(h.start || tk);
  const earliest = [...set].sort()[0] as string | undefined;
  if (earliest && earliest < keyOf(d)) d = parse(earliest);
  let P = 0,
    miss = 0,
    run = 0,
    best = 0,
    total = 0,
    lost = 0,
    mastered = false,
    ever = false,
    lastXp = 0,
    cand: string | null = null;
  const held = new Set<string>(),
    xpBy: Record<string, number> = {};
  for (; d <= t; d = addDays(d, 1)) {
    const k = keyOf(d);
    if (k === tk && !doneToday) break;
    if (set.has(k)) {
      if (cand) {
        held.add(cand);
        cand = null;
      }
      P = Math.min(T, P + 1);
      miss = 0;
      lost = 0;
      run++;
      best = Math.max(best, run);
      lastXp = xpAt(P, x) + streakBonus(run);
      total += lastXp;
      xpBy[k] = lastXp;
    } else {
      miss++;
      if (miss === 1 && run > 0) cand = k;
      else {
        cand = null;
        run = 0;
      }
      const pen = Math.min(P, penaltyFor(miss));
      P -= pen;
      lost += pen;
    }
    if (!mastered && P >= T) {
      mastered = true;
      ever = true;
    } else if (mastered && P < floor) mastered = false;
  }
  if (cand) held.add(cand);
  const nextXp = doneToday ? lastXp : xpAt(Math.min(T, P + 1), x) + streakBonus(run + 1);
  const riskIfMissed = doneToday ? 0 : Math.min(P, penaltyFor(miss + 1));
  return {
    set,
    held,
    xpBy,
    holding: !doneToday && miss === 1 && run > 0,
    P,
    T,
    floor,
    pct: Math.round((P / T) * 100),
    miss,
    lost,
    mastered,
    ever,
    total,
    best,
    cur: run,
    doneToday,
    nextXp,
    riskIfMissed,
    todayXp: doneToday ? lastXp : 0,
  };
}
export function stage(s: any) {
  if (s.mastered) return s.P >= s.T ? "Mastered" : "Mastery at risk";
  if (s.ever) return "Winning it back";
  if (s.pct < 10) return "Starting";
  if (s.pct < 40) return "Building";
  if (s.pct < 75) return "Forming";
  return "Almost automatic";
}

/* ---------- persistence (local branch only) ---------- */
export function persist(h: any) {
  S.habits[h.id] = h;
  render();
  saveLocal();
}
export function removeHabit(id: string) {
  delete S.habits[id];
  render();
  saveLocal();
}
export function persistSettings() {
  render();
  saveLocal();
}

/* ---------- helpers ---------- */
export const active = (): any[] =>
  (Object.values(S.habits) as any[])
    .filter((h: any) => !h.archived && !h.deleted)
    .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
export const archived = (): any[] =>
  (Object.values(S.habits) as any[])
    .filter((h: any) => h.archived && !h.deleted)
    .sort((a: any, b: any) => (b.archivedAt || "").localeCompare(a.archivedAt || ""));
export const deleted = (): any[] =>
  (Object.values(S.habits) as any[])
    .filter((h: any) => h.deleted)
    .sort((a: any, b: any) => (b.deletedAt || "").localeCompare(a.deletedAt || ""));
export const PURGE_DAYS = 30;
export const daysLeft = (h: any) => Math.max(0, PURGE_DAYS - Math.floor((Date.now() - new Date(h.deletedAt || Date.now()).getTime()) / 864e5));
export function purgeOld() {
  deleted().forEach((h: any) => {
    if (daysLeft(h) <= 0) removeHabit(h.id);
  });
}
/** week view = rolling past 7 days ending today */
export function weekStart() {
  return addDays(today(), -6);
}
export function monthStart() {
  const t = today();
  return new Date(t.getFullYear(), t.getMonth() + S.monthOff, 1);
}
export function periodLabel() {
  if (S.view === "week") {
    if (S.weekOff === 0) return "Past 7 days";
    const a = weekStart(),
      b = addDays(a, 6);
    return a.getDate() + " " + (a.getMonth() !== b.getMonth() ? MON[a.getMonth()] + " " : "") + "– " + b.getDate() + " " + MON[b.getMonth()];
  }
  const m = monthStart();
  return MONTHS[m.getMonth()] + " " + m.getFullYear();
}

/* ---------- today card / day win ---------- */
export const WIN_SHARE = 0.6;
export const winNeed = (n: number) => Math.max(1, Math.ceil(n * WIN_SHARE));
export function dayResult(k: string) {
  const hs = active().filter((h: any) => (h.start || k) <= k);
  if (!hs.length) return null;
  const d = hs.filter((h: any) => (h.days || []).includes(k)).length;
  return { d, n: hs.length, won: d >= winNeed(hs.length), perfect: d === hs.length };
}

/** Back-filling allowed; only future days locked. */
export function canTick(_h: any, k: string) {
  return k <= keyOf(today());
}

export function clampRule(k: string, v: any) {
  const n = parseInt(v) || 1;
  return k === "days" ? Math.max(2, Math.min(365, n)) : k === "floor" ? Math.max(1, Math.min(365, n)) : Math.max(1, Math.min(1000, n));
}

export function orderAll(ids: string[]) {
  ids.forEach((id, i) => {
    const h = S.habits[id];
    if (h && h.order !== i) persist({ ...h, order: i });
  });
}

export const cardSize = (k: string) => {
  const z = ((S.profile && S.profile.sizes) || {})[k] || "large";
  return k === "habits" && z === "medium" ? "large" : z;
};

export function momentum(s: any) {
  if (s.doneToday) return { cls: "up", icon: "chevron-up", text: s.P >= s.T ? "Held at full strength today." : "Pulled forward +1 today." };
  if (s.miss === 0) return { cls: "", icon: "target", text: "Tick today to gain ground." };
  if (s.miss === 1) return { cls: "warn", icon: "alarm-clock", text: `Missed yesterday, and one day is fine. Miss today too and you lose ${s.riskIfMissed}.` };
  return { cls: "bad", icon: "chevron-down", text: `Slipping: ${s.miss} days missed, ${s.lost} lost. Miss today and you lose ${s.riskIfMissed} more.` };
}

export function isoWeek(d: Date) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dn = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - dn);
  const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((+x - +y0) / 864e5 + 1) / 7);
}
export const monOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/** Columns visible in the Total week-grid for a given content width (CSS: app width − paddings). */
export function fitCols(contentW = 360) {
  const w = contentW - 32 - 28 - 8;
  return Math.max(12, Math.floor((w + 3) / 18));
}
