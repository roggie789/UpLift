import { S } from "./state";
import { keyOf, addDays, today } from "./dates";

export const coinTxt = (n: number) => `${(+n).toLocaleString("en-GB")} coin${+n === 1 ? "" : "s"}`;
/** Prototype escaped strings for HTML; React Native never parses text, so this is identity. */
export const esc = (s: any) => String(s ?? "");
export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* Shared skill helpers. The Skills feature is parked, but quests and level maths still read them. */
export const XP_SESSION = 25;
export const logsFor = (L: number) => (L < 3 ? 1 : Math.floor((L - 3) / 2) + 2);
export const SKILL_ICONS = ["palette", "brush", "pen-tool", "pencil", "guitar", "music", "mic", "feather", "notebook-pen", "book-open", "camera", "film", "code", "laptop", "languages", "brain", "dumbbell", "chef-hat", "hammer", "puzzle", "gamepad-2", "shapes", "drama", "globe", "flask-conical", "calculator", "wallet", "target", "sprout", "sparkles"];
export function lvl(xp: number) {
  let L = 0,
    need = XP_SESSION * logsFor(0),
    rem = xp;
  while (rem >= need) {
    rem -= need;
    L++;
    need = XP_SESSION * logsFor(L);
  }
  return { L, into: rem, need, xp, pct: Math.round((rem / need) * 100) };
}
export const kids = (t: any, pid: any) => (t.nodes || []).filter((n: any) => (n.parent || null) === pid).sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
export const nodeOf = (t: any, id: any) => (t.nodes || []).find((n: any) => n.id === id);
export function votes(t: any, id: any): number {
  const own = id === null ? (t.sessions || []).length : ((nodeOf(t, id) || {}).sessions || []).length;
  return own + kids(t, id).reduce((s: number, c: any) => s + votes(t, c.id), 0);
}
export const allSessions = (t: any): string[] => [...(t.sessions || []), ...(t.nodes || []).flatMap((n: any) => n.sessions || [])];
export const weekKey = () => keyOf(addDays(today(), -((today().getDay() + 6) % 7)));
export const thisWeek = (t: any) => {
  const w = weekKey();
  return allSessions(t).filter((d) => d >= w).length;
};
export const treesList = () => Object.values(S.trees).sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0)) as any[];
