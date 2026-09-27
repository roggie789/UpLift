import { keyOf, pad, today } from './dates';
import { EX_MULT } from './exercises';
import type { Plan, Template, TargetSet, Workout } from './types';

/*
 * Gym XP (Project Bible, unchanged):
 *   Set XP = 10 × (1 + min(weight / E1RM, 1.05)^3 × 2.5) × reps^0.8 × exercise multiplier
 *   E1RM = weight × (1 + reps/30), best from sets of 12 reps or fewer in the 30 days before this workout.
 *   No E1RM on record → the set's own E1RM is used.
 *   Session XP = sum of set XP × (1 + 0.05 × sessions this month, including this one).
 */
export const GYM_COLOR = '#D85A30';
export const e1 = (kg: number, r: number) => kg * (1 + r / 30);
export const sortWorkouts = (ws: Workout[]) => ws.filter(w => w.end).sort((a, b) => (b.end || '').localeCompare(a.end || ''));

export function bestE1(ws: Workout[], name: string, beforeISO: string, days: number) {
  let best = 0;
  const lim = days ? new Date(new Date(beforeISO).getTime() - days * 864e5).toISOString() : '';
  ws.forEach(w => {
    if (!w.end || w.end >= beforeISO || (lim && w.end < lim)) return;
    w.exercises.forEach(x => {
      if (x.name !== name) return;
      x.sets.forEach(s => {
        if (s.done && +s.reps > 0 && +s.reps <= 12 && +s.kg > 0) best = Math.max(best, e1(+s.kg, +s.reps));
      });
    });
  });
  return best;
}
export function heaviest(ws: Workout[], name: string, beforeISO?: string) {
  let best = 0;
  ws.forEach(w => {
    if (!w.end || (beforeISO && w.end >= beforeISO)) return;
    w.exercises.forEach(x => { if (x.name === name) x.sets.forEach(s => { if (s.done && +s.kg > best) best = +s.kg; }); });
  });
  return best;
}
export function setXP(kg: number, reps: number, mult: number, base: number) {
  if (!reps || reps <= 0) return 0;
  const own = e1(kg, reps), b = base || own;
  const I = b > 0 ? Math.min(kg / b, 1.05) : 0;
  return 10 * (1 + Math.pow(I, 3) * 2.5) * Math.pow(reps, 0.8) * mult;
}
export function sessionsThisMonth(ws: Workout[], iso: string) {
  const d = new Date(iso), k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  return ws.filter(w => w.end && monthOf(w.end) === k && w.end < iso).length;
}
export const monthOf = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const streakMult = (ws: Workout[], iso: string) => 1 + 0.05 * (sessionsThisMonth(ws, iso) + 1);
export function lastSets(ws: Workout[], name: string) {
  for (const w of sortWorkouts(ws)) {
    const x = w.exercises.find(x => x.name === name);
    if (x) { const d = x.sets.filter(s => s.done); if (d.length) return d; }
  }
  return [];
}
/** Live calculation for a workout (in progress or finished). */
export function workoutCalc(ws: Workout[], w: Workout) {
  let raw = 0, sets = 0, vol = 0;
  const per: number[] = [], setXp: number[][] = [];
  w.exercises.forEach(x => {
    const base = bestE1(ws, x.name, w.start, 30), mult = x.mult || 1;
    let xx = 0;
    const row: number[] = [];
    x.sets.forEach(s => {
      if (!s.done) { row.push(0); return; }
      const v = setXP(+s.kg || 0, +s.reps || 0, mult, base);
      row.push(v); xx += v; raw += v; sets++; vol += (+s.kg || 0) * (+s.reps || 0);
    });
    per.push(xx); setXp.push(row);
  });
  const m = streakMult(ws, w.end || new Date().toISOString());
  return { raw, sets, vol, mult: m, xp: Math.round(raw * m), per, setXp };
}
export const multFor = (name: string) => EX_MULT[name] ?? 1;

/** Normalise older templates that stored a set count instead of target sets. */
export const tSets = (x: { sets: TargetSet[] | number }): TargetSet[] =>
  Array.isArray(x.sets) ? x.sets : Array.from({ length: Math.max(1, x.sets || 1) }, () => ({ kg: '' as const, reps: '' as const }));

export const COLORS_T = ['#3B7BD8', '#2F9E6B', '#8E57C9', '#D99A2B', '#1F9AA0', '#D2528A', '#D24B4B', '#7FA83A', '#5B5BD6', '#5F6B7A'];
export function tplColor(t?: Template) {
  if (!t) return GYM_COLOR;
  if (t.color) return t.color;
  let h = 0;
  for (const c of String(t.id || t.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS_T[h % COLORS_T.length];
}
export function planFor(plan: Plan, k: string): string | null {
  const dates = plan.dates || {};
  if (k in dates) return dates[k];
  const e = (plan.weekly || {})[String(new Date(k + 'T12:00').getDay())];
  if (!e) return null;
  return k >= (e.from || '') ? e.id : null;
}
export const trainedOn = (ws: Workout[], k: string) => ws.filter(w => w.end && keyOf(new Date(w.end)) === k);

export type Badge = { id: string; name: string; desc: string; icon: string; test: (ws: Workout[]) => boolean };
export const BADGES: Badge[] = [
  { id: 'first', name: 'First Rep', desc: 'Finish your first workout', icon: 'dumbbell', test: ws => ws.length >= 1 },
  { id: 'five', name: 'Regular', desc: 'Finish 5 workouts', icon: 'flame', test: ws => ws.length >= 5 },
  { id: 'ten', name: 'Committed', desc: 'Finish 10 workouts', icon: 'target', test: ws => ws.length >= 10 },
  { id: 'twentyfive', name: 'Iron Habit', desc: 'Finish 25 workouts', icon: 'trophy', test: ws => ws.length >= 25 },
  { id: 'pr1', name: 'PR Hunter', desc: 'Set your first PR', icon: 'zap', test: ws => ws.some(w => (w.prs || []).length) },
  { id: 'pr10', name: 'PR Machine', desc: 'Set 10 PRs', icon: 'sparkles', test: ws => ws.reduce((a, w) => a + (w.prs || []).length, 0) >= 10 },
  { id: 'ton', name: 'Ton Up', desc: 'Lift 1,000 kg of volume in one workout', icon: 'chevron-up', test: ws => ws.some(w => (w.volume || 0) >= 1000) },
  { id: 'tenk', name: 'Heavy Day', desc: 'Lift 10,000 kg of volume in one workout', icon: 'hammer', test: ws => ws.some(w => (w.volume || 0) >= 10000) },
  { id: 'month10', name: 'Double Digits', desc: 'Finish 10 workouts in one month', icon: 'calculator', test: ws => { const c: Record<string, number> = {}; ws.forEach(w => { const k = (w.end || '').slice(0, 7); c[k] = (c[k] || 0) + 1; }); return Object.values(c).some(v => v >= 10); } },
];

export function statsFor(ws: Workout[]) {
  let reps = 0, vol = 0, time = 0, sets = 0;
  ws.forEach(w => {
    time += new Date(w.end || w.start).getTime() - new Date(w.start).getTime();
    w.exercises.forEach(x => x.sets.forEach(s => { if (s.done) { reps += +s.reps || 0; vol += (+s.kg || 0) * (+s.reps || 0); sets++; } }));
  });
  return { reps, vol, time, sets, sessions: ws.length };
}
export function longestStreak(ws: Workout[]) {
  const days = [...new Set(ws.map(w => keyOf(new Date(w.end!))))].sort();
  let best = 0, run = 0, prev: string | null = null;
  days.forEach(k => {
    const p = prev ? new Date(prev + 'T12:00') : null;
    if (p) p.setDate(p.getDate() + 1);
    run = p && keyOf(p) === k ? run + 1 : 1;
    best = Math.max(best, run); prev = k;
  });
  return best;
}
export const monthKey = (offset = 0) => { const t = today(); const d = new Date(t.getFullYear(), t.getMonth() + offset, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
