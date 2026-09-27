import { weekKey } from './dates';
import type { Tree } from './types';

/**
 * Every logged session is one "vote" for the person you're becoming.
 * 1 session = 10 XP. A branch's XP = its own sessions + every step inside it.
 * Levels: 100 XP to reach Level 1, then +50 XP more for each level after (100, 150, 200…).
 */
export const XP_SESSION = 10;
export function lvl(xp: number) {
  let L = 0, need = 100, rem = xp;
  while (rem >= need) { rem -= need; L++; need = 100 + 50 * L; }
  return { L, into: rem, need, xp, pct: Math.round((rem / need) * 100) };
}
export const kids = (t: Tree, pid: string | null) =>
  (t.nodes || []).filter(n => (n.parent || null) === pid).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
export const nodeOf = (t: Tree, id: string) => (t.nodes || []).find(n => n.id === id);
export function votes(t: Tree, id: string | null): number {
  const own = id === null ? (t.sessions || []).length : (nodeOf(t, id)?.sessions || []).length;
  return own + kids(t, id).reduce((s, c) => s + votes(t, c.id), 0);
}
export function descendants(t: Tree, id: string): string[] {
  const out: string[] = [];
  kids(t, id).forEach(c => { out.push(c.id); out.push(...descendants(t, c.id)); });
  return out;
}
export const allSessions = (t: Tree) => [...(t.sessions || []), ...(t.nodes || []).flatMap(n => n.sessions || [])];
export function subSessions(t: Tree, id: string | null) {
  if (id === null) return allSessions(t);
  return [...(nodeOf(t, id)?.sessions || []), ...descendants(t, id).flatMap(d => nodeOf(t, d)?.sessions || [])];
}
export const thisWeek = (t: Tree) => { const w = weekKey(); return allSessions(t).filter(d => d >= w).length; };
export const SKILL_ICONS = ['palette', 'brush', 'pen-tool', 'pencil', 'guitar', 'music', 'mic', 'feather', 'notebook-pen', 'book-open', 'camera', 'film', 'code', 'laptop', 'languages', 'brain', 'dumbbell', 'chef-hat', 'hammer', 'puzzle', 'gamepad-2', 'shapes', 'drama', 'globe', 'flask-conical', 'calculator', 'wallet', 'target', 'sprout', 'sparkles'];
