import { addDays, keyOf, parse, today } from './dates';
import type { Habit, HabitRules } from './types';

export const DEFAULT_RULES: HabitRules = { start: 5, cap: 10, days: 66, floor: 55 };

/**
 * Mastery "tug of war":
 *  - every check-in pulls the bar forward +1 (up to the target, default 66)
 *  - the 1st missed day in a row is HELD: no gain, no loss, streak kept (hatched box)
 *  - the 2nd missed day in a row costs 2, every further missed day costs 1
 *  - reaching the target = Mastered; mastery is kept while the bar stays >= floor
 *  - XP per check-in scales with the bar: start XP at 1, cap XP at the target
 */
export const penaltyFor = (missRun: number) => (missRun === 2 ? 2 : missRun > 2 ? 1 : 0);

export function xpAt(p: number, r: HabitRules) {
  const T = r.days;
  if (p <= 0) return 0;
  if (T <= 1) return r.cap;
  return Math.round(r.start + ((r.cap - r.start) * (Math.min(p, T) - 1)) / (T - 1));
}

export type HabitStats = {
  set: Set<string>;
  held: Set<string>;
  holding: boolean; // missed yesterday, today not ticked yet: streak is being held
  P: number; // bar progress
  T: number; // target
  floor: number;
  pct: number;
  miss: number; // consecutive misses up to yesterday (if today not done)
  lost: number; // bar lost during the current slip
  mastered: boolean;
  ever: boolean;
  total: number; // all XP earned
  best: number;
  cur: number; // current streak
  doneToday: boolean;
  nextXp: number;
  riskIfMissed: number;
  todayXp: number;
};

export function habitStats(h: Habit, r: HabitRules): HabitStats {
  const set = new Set(h.days || []);
  const T = r.days;
  const floor = Math.min(r.floor, T);
  const t = today();
  const tk = keyOf(t);
  const doneToday = set.has(tk);
  let d = parse(h.start || tk);
  const earliest = [...set].sort()[0];
  if (earliest && earliest < keyOf(d)) d = parse(earliest);
  let P = 0, miss = 0, run = 0, best = 0, total = 0, lost = 0, lastXp = 0;
  let mastered = false, ever = false;
  let cand: string | null = null;
  const held = new Set<string>();
  for (; d <= t; d = addDays(d, 1)) {
    const k = keyOf(d);
    if (k === tk && !doneToday) break;
    if (set.has(k)) {
      if (cand) { held.add(cand); cand = null; }
      P = Math.min(T, P + 1);
      miss = 0; lost = 0; run++;
      best = Math.max(best, run);
      lastXp = xpAt(P, r);
      total += lastXp;
    } else {
      miss++;
      if (miss === 1 && run > 0) cand = k;
      else { cand = null; run = 0; }
      const pen = Math.min(P, penaltyFor(miss));
      P -= pen;
      lost += pen;
    }
    if (!mastered && P >= T) { mastered = true; ever = true; }
    else if (mastered && P < floor) mastered = false;
  }
  if (cand) held.add(cand);
  const nextXp = doneToday ? lastXp : xpAt(Math.min(T, P + 1), r);
  const riskIfMissed = doneToday ? 0 : Math.min(P, penaltyFor(miss + 1));
  return {
    set, held, holding: !doneToday && miss === 1 && run > 0,
    P, T, floor, pct: Math.round((P / T) * 100), miss, lost, mastered, ever, total, best, cur: run,
    doneToday, nextXp, riskIfMissed, todayXp: doneToday ? lastXp : 0,
  };
}

export const HABIT_ICONS = ['dumbbell', 'footprints', 'bike', 'person-standing', 'heart-pulse', 'droplet', 'glass-water', 'apple', 'salad', 'coffee', 'bed', 'sun', 'sunrise', 'moon', 'alarm-clock', 'brain', 'book-open', 'notebook-pen', 'pen-tool', 'palette', 'brush', 'guitar', 'music', 'camera', 'languages', 'code', 'laptop', 'target', 'timer', 'flame', 'leaf', 'sparkles', 'smile', 'phone-off', 'shower-head', 'wallet', 'piggy-bank', 'list-checks', 'house', 'trophy'];
export const COLORS = ['#D85A30', '#D99A2B', '#7FA83A', '#2F9E6B', '#1F9AA0', '#3B7BD8', '#5B5BD6', '#8E57C9', '#D2528A', '#D24B4B', '#8A7F72', '#5F6B7A'];
export const PURGE_DAYS = 30;
export const daysLeft = (h: Habit) =>
  Math.max(0, PURGE_DAYS - Math.floor((Date.now() - new Date(h.deletedAt || Date.now()).getTime()) / 864e5));
