import { habitStats } from './habits';
import { allSessions, XP_SESSION } from './skills';
import type { Grit, Habit, HabitRules, Tree, Workout } from './types';

/**
 * Player XP = all habit XP + all skill XP + all gym XP (straight sum, as the Bible's "total XP").
 * Player level: 250 XP to reach Level 1, then each level costs 250 more than the last (250, 500, 750…).
 * ⚠ Gym XP is much larger than the others until the XP overhaul.
 */
export function playerXP(habits: Habit[], rules: HabitRules, trees: Tree[], workouts: Workout[]) {
  let h = 0; habits.forEach(x => { if (!x.deleted) h += habitStats(x, rules).total; });
  let s = 0; trees.forEach(t => { s += allSessions(t).length * XP_SESSION; });
  let g = 0; workouts.forEach(w => { g += w.xp || 0; });
  return { habits: h, skills: s, gym: g, total: h + s + g };
}
export function playerLvl(xp: number) {
  let L = 0, need = 250, rem = xp;
  while (rem >= need) { rem -= need; L++; need = 250 * (L + 1); }
  return { L, into: rem, need, pct: need ? (rem / need) * 100 : 0 };
}

export type Rank = { min: number; title: string; tier: string; c1: string; c2: string; pips: number };
export const RANKS: Rank[] = [
  { min: 0, title: 'Rookie', tier: 'Bronze', c1: '#E7A56B', c2: '#9A5B2A', pips: 1 },
  { min: 5, title: 'Grinder', tier: 'Silver', c1: '#E9EEF2', c2: '#8B97A3', pips: 2 },
  { min: 10, title: 'Doer', tier: 'Gold', c1: '#FBE08A', c2: '#B8860B', pips: 3 },
  { min: 20, title: 'Relentless', tier: 'Obsidian', c1: '#6E6A86', c2: '#1C1A26', pips: 3 },
  { min: 35, title: 'Elite', tier: 'Diamond', c1: '#C8F3FF', c2: '#3C8FC7', pips: 3 },
];
export const rankFor = (L: number) => RANKS.filter(r => L >= r.min).pop()!;
export const nextRank = (L: number) => RANKS.find(r => r.min > L);

/**
 * Grit — the one currency (replaces the Bible's habit-only "Habit Points").
 * Earned (worked out from history): habit tick 2 · skill vote 3 · workout 15 (+5 per PR) ·
 * each player level 50 · daily quests claimed 20 (quests were removed from Home; old claims still count).
 * Spent: stored on purchase. Balance = earned − spent.
 */
export const GRIT = { tick: 2, vote: 3, workout: 15, pr: 5, level: 50, quests: 20 };
export function gritEarned(habits: Habit[], trees: Tree[], workouts: Workout[], level: number, grit: Grit) {
  let n = 0;
  habits.forEach(h => { if (!h.deleted) n += (h.days || []).length * GRIT.tick; });
  trees.forEach(t => { n += allSessions(t).length * GRIT.vote; });
  workouts.forEach(w => { n += GRIT.workout + (w.prs || []).length * GRIT.pr; });
  n += level * GRIT.level;
  n += (grit.claims || []).length * GRIT.quests;
  return n;
}

export type Skin = { id: string; name: string; desc: string; price?: number; level?: number; sw: [string, string, string, string] };
export const SKINS: Skin[] = [
  { id: 'default', name: 'Uplift', desc: 'The clean original', price: 0, sw: ['#F3F2EF', '#FFFFFF', '#D85A30', '#2C2C2A'] },
  { id: 'street', name: 'Street Grind', desc: 'Charcoal, concrete and orange', price: 600, sw: ['#1C1B19', '#2A2926', '#E8642F', '#F1EEE8'] },
  { id: 'forest', name: 'Forest', desc: 'Calm greens for steady progress', price: 800, sw: ['#EDF1EA', '#FFFFFF', '#2F7D55', '#1F2A22'] },
  { id: 'midnight', name: 'Midnight', desc: 'Deep navy with an electric edge', price: 1000, sw: ['#0D1120', '#171C2E', '#7C8CFF', '#E8EAF6'] },
  { id: 'arctic', name: 'Arctic', desc: 'Ice blue and crisp white', price: 1200, sw: ['#EAF2F7', '#FFFFFF', '#1E88C7', '#17303F'] },
  { id: 'gold', name: 'Gold Standard', desc: 'Earned, never bought', level: 25, sw: ['#16130B', '#221E12', '#E0AE2E', '#F6EED8'] },
];
export const skinOwned = (id: string, grit: Grit, level: number) => {
  if (id === 'default') return true;
  if ((grit.owned || []).includes(id)) return true;
  const s = SKINS.find(k => k.id === id);
  return !!(s?.level && level >= s.level);
};
