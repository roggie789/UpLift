import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { keyOf, today, uid } from '@/lib/dates';
import { COLORS, DEFAULT_RULES } from '@/lib/habits';
import { multFor, sortWorkouts, tSets, workoutCalc, BADGES, bestE1, e1, heaviest, GYM_COLOR, tplColor } from '@/lib/gym';
import { descendants, kids } from '@/lib/skills';
import type { BodyweightEntry, Grit, Habit, HabitRules, Plan, Profile, Template, Tree, Workout, WExercise } from '@/lib/types';

export type HabitView = 'total' | 'week' | 'month';

type State = {
  habits: Record<string, Habit>;
  rules: HabitRules;
  trees: Record<string, Tree>;
  identity: string;
  profile: Profile;
  workouts: Record<string, Workout>;
  templates: Record<string, Template>;
  active: Workout | null;
  bw: BodyweightEntry[];
  plan: Plan;
  grit: Grit;
  prefs: { habitView: HabitView; hideTips: boolean; idHidden: boolean; skLayout: 'map' | 'list' };
};

type Actions = {
  // habits
  saveHabit: (h: Partial<Habit> & { name: string; icon: string; color: string; desc: string }, id?: string) => string;
  toggleDay: (id: string, day: string) => void;
  archiveHabit: (id: string, on: boolean) => void;
  softDeleteHabit: (id: string, on: boolean) => void;
  removeHabit: (id: string) => void;
  reorderHabits: (ids: string[]) => void;
  setRules: (r: HabitRules) => void;
  purgeDeleted: () => void;
  // skills
  saveTree: (t: { name: string; icon: string; color: string }, id?: string) => string;
  removeTree: (id: string) => void;
  saveNode: (treeId: string, name: string, parent: string | null, id?: string) => string;
  removeNode: (treeId: string, id: string) => void;
  logSession: (treeId: string, nodeId: string | null) => void;
  unlogToday: (treeId: string, nodeId: string | null) => void;
  deleteSession: (treeId: string, nodeId: string | null, index: number) => void;
  setIdentity: (t: string) => void;
  setProfile: (p: Profile) => void;
  // gym
  startWorkout: (name: string, exercises: WExercise[], tpl?: Template) => void;
  updateActive: (fn: (w: Workout) => void) => void;
  discardWorkout: () => void;
  finishWorkout: () => { w: Workout; badges: typeof BADGES } | null;
  saveTemplate: (t: Omit<Template, 'id'>, id?: string) => string;
  removeTemplate: (id: string) => void;
  setPlan: (p: Plan) => void;
  logBodyweight: (kg: number) => void;
  deleteBodyweight: (d: string) => void;
  // grit
  buySkin: (id: string, price: number) => void;
  equipSkin: (id: string) => void;
  setPrefs: (p: Partial<State['prefs']>) => void;
  resetAll: () => void;
};

const initial: State = {
  habits: {},
  rules: DEFAULT_RULES,
  trees: {},
  identity: '',
  profile: { name: 'You', color: '#D85A30' },
  workouts: {},
  templates: {},
  active: null,
  bw: [],
  plan: { dates: {}, weekly: {} },
  grit: { claims: [], spent: 0, owned: [], skin: 'default' },
  prefs: { habitView: 'total', hideTips: false, idHidden: false, skLayout: 'map' },
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,

      saveHabit: (h, id) => {
        const hs = get().habits;
        if (id && hs[id]) {
          set({ habits: { ...hs, [id]: { ...hs[id], ...h } } });
          return id;
        }
        const nid = uid('h');
        const order = Object.values(hs).filter(x => !x.archived && !x.deleted).reduce((m, x) => Math.max(m, x.order), -1) + 1;
        set({ habits: { ...hs, [nid]: { id: nid, order, start: keyOf(today()), days: [], archived: false, ...h } as Habit } });
        return nid;
      },
      toggleDay: (id, day) => {
        const h = get().habits[id];
        if (!h) return;
        const days = new Set(h.days);
        days.has(day) ? days.delete(day) : days.add(day);
        set({ habits: { ...get().habits, [id]: { ...h, days: [...days].sort() } } });
      },
      archiveHabit: (id, on) => {
        const h = get().habits[id];
        const order = Object.values(get().habits).filter(x => !x.archived && !x.deleted).reduce((m, x) => Math.max(m, x.order), -1) + 1;
        set({ habits: { ...get().habits, [id]: { ...h, archived: on, archivedAt: on ? new Date().toISOString() : undefined, order: on ? h.order : order } } });
      },
      softDeleteHabit: (id, on) => {
        const h = get().habits[id];
        const order = Object.values(get().habits).filter(x => !x.archived && !x.deleted).reduce((m, x) => Math.max(m, x.order), -1) + 1;
        set({ habits: { ...get().habits, [id]: on ? { ...h, deleted: true, deletedAt: new Date().toISOString() } : { ...h, deleted: false, deletedAt: undefined, archived: false, order } } });
      },
      removeHabit: id => { const hs = { ...get().habits }; delete hs[id]; set({ habits: hs }); },
      reorderHabits: ids => {
        const hs = { ...get().habits };
        ids.forEach((id, i) => { if (hs[id]) hs[id] = { ...hs[id], order: i }; });
        set({ habits: hs });
      },
      setRules: r => set({ rules: r }),
      purgeDeleted: () => {
        const hs = { ...get().habits };
        let changed = false;
        Object.values(hs).forEach(h => {
          if (h.deleted && Date.now() - new Date(h.deletedAt || Date.now()).getTime() > 30 * 864e5) { delete hs[h.id]; changed = true; }
        });
        if (changed) set({ habits: hs });
      },

      saveTree: (t, id) => {
        const ts = get().trees;
        if (id && ts[id]) { set({ trees: { ...ts, [id]: { ...ts[id], ...t } } }); return id; }
        const nid = uid('t');
        const order = Object.values(ts).reduce((m, x) => Math.max(m, x.order), -1) + 1;
        set({ trees: { ...ts, [nid]: { id: nid, ...t, order, created: keyOf(today()), sessions: [], nodes: [] } } });
        return nid;
      },
      removeTree: id => { const ts = { ...get().trees }; delete ts[id]; set({ trees: ts }); },
      saveNode: (treeId, name, parent, id) => {
        const t = clone(get().trees[treeId]);
        let nid = id;
        if (id) { const n = t.nodes.find(x => x.id === id); if (n) n.name = name; }
        else { nid = uid('n'); t.nodes.push({ id: nid, name, parent, order: kids(t, parent).length, sessions: [] }); }
        set({ trees: { ...get().trees, [treeId]: t } });
        return nid!;
      },
      removeNode: (treeId, id) => {
        const t = clone(get().trees[treeId]);
        const gone = new Set([id, ...descendants(t, id)]);
        t.nodes = t.nodes.filter(n => !gone.has(n.id));
        set({ trees: { ...get().trees, [treeId]: t } });
      },
      logSession: (treeId, nodeId) => {
        const t = clone(get().trees[treeId]);
        const k = keyOf(today());
        if (nodeId) t.nodes.find(n => n.id === nodeId)!.sessions.push(k); else t.sessions.push(k);
        set({ trees: { ...get().trees, [treeId]: t } });
      },
      unlogToday: (treeId, nodeId) => {
        const t = clone(get().trees[treeId]);
        const arr = nodeId ? t.nodes.find(n => n.id === nodeId)?.sessions : t.sessions;
        if (arr) { const i = arr.lastIndexOf(keyOf(today())); if (i >= 0) arr.splice(i, 1); }
        set({ trees: { ...get().trees, [treeId]: t } });
      },
      deleteSession: (treeId, nodeId, index) => {
        const t = clone(get().trees[treeId]);
        const arr = nodeId ? t.nodes.find(n => n.id === nodeId)?.sessions : t.sessions;
        arr?.splice(index, 1);
        set({ trees: { ...get().trees, [treeId]: t } });
      },
      setIdentity: identity => set({ identity }),
      setProfile: profile => set({ profile }),

      startWorkout: (name, exercises, tpl) =>
        set({ active: { id: uid('w'), name, start: new Date().toISOString(), exercises, ...(tpl ? { tplId: tpl.id, color: tplColor(tpl) } : {}) } }),
      updateActive: fn => { const a = get().active; if (!a) return; const w = clone(a); fn(w); set({ active: w }); },
      discardWorkout: () => set({ active: null }),
      finishWorkout: () => {
        const a = get().active;
        if (!a) return null;
        const before = sortWorkouts(Object.values(get().workouts));
        const w: Workout = clone(a);
        w.end = new Date().toISOString();
        w.exercises = w.exercises
          .map(x => ({ ...x, sets: x.sets.filter(s => s.done).map(s => ({ kg: +s.kg || 0, reps: +s.reps || 0, done: true })) }))
          .filter(x => x.sets.length);
        const c = workoutCalc(before, w);
        const prs: { name: string; label: string }[] = [];
        w.exercises.forEach(x => {
          let bE = 0, hk = 0;
          let bS: (typeof x.sets)[number] | null = null;
          x.sets.forEach(s => { const kg = +s.kg, r = +s.reps; if (r <= 12 && kg > 0 && e1(kg, r) > bE) { bE = e1(kg, r); bS = s; } hk = Math.max(hk, kg); });
          const had = before.some(o => o.exercises.some(y => y.name === x.name));
          const prevE = bestE1(before, x.name, a.start, 0), prevH = heaviest(before, x.name, a.start);
          if (had && bE > prevE && bS) prs.push({ name: x.name, label: `${+(bS as any).kg} kg × ${+(bS as any).reps} (E1RM ${Math.round(bE)})` });
          else if (had && hk > prevH) prs.push({ name: x.name, label: `heaviest ${hk} kg` });
        });
        Object.assign(w, { xp: c.xp, sets: c.sets, volume: Math.round(c.vol), mult: c.mult, prs });
        const had = new Set(BADGES.filter(b => b.test(before)).map(b => b.id));
        const after = [...before, w];
        const badges = BADGES.filter(b => !had.has(b.id) && b.test(after));
        set({ workouts: { ...get().workouts, [w.id]: w }, active: null });
        return { w, badges };
      },
      saveTemplate: (t, id) => {
        const nid = id || uid('tp');
        set({ templates: { ...get().templates, [nid]: { id: nid, ...t } } });
        return nid;
      },
      removeTemplate: id => { const ts = { ...get().templates }; delete ts[id]; set({ templates: ts }); },
      setPlan: plan => set({ plan }),
      logBodyweight: kg => { const d = keyOf(today()); set({ bw: [...get().bw.filter(e => e.d !== d), { d, kg }] }); },
      deleteBodyweight: d => set({ bw: get().bw.filter(e => e.d !== d) }),

      buySkin: (id, price) => { const g = get().grit; set({ grit: { ...g, spent: g.spent + price, owned: [...g.owned, id], skin: id } }); },
      equipSkin: id => set({ grit: { ...get().grit, skin: id } }),
      setPrefs: p => set({ prefs: { ...get().prefs, ...p } }),
      resetAll: () => set(clone(initial)),
    }),
    { name: 'upliftxp-v1', storage: createJSONStorage(() => AsyncStorage), version: 1 },
  ),
);

// ---------- selectors ----------
export const activeHabits = (hs: Record<string, Habit>) =>
  Object.values(hs).filter(h => !h.archived && !h.deleted).sort((a, b) => a.order - b.order);
export const archivedHabits = (hs: Record<string, Habit>) =>
  Object.values(hs).filter(h => h.archived && !h.deleted).sort((a, b) => (b.archivedAt || '').localeCompare(a.archivedAt || ''));
export const deletedHabits = (hs: Record<string, Habit>) =>
  Object.values(hs).filter(h => h.deleted).sort((a, b) => (b.deletedAt || '').localeCompare(a.deletedAt || ''));
export const treeList = (ts: Record<string, Tree>) => Object.values(ts).sort((a, b) => a.order - b.order);
export const templateList = (ts: Record<string, Template>) => Object.values(ts).sort((a, b) => a.name.localeCompare(b.name));
export const newExercise = (name: string): WExercise => ({ name, mult: multFor(name), sets: [{ kg: '', reps: '', done: false }] });
export const exercisesFromTemplate = (t: Template): WExercise[] =>
  t.exercises.map(x => ({ name: x.name, mult: multFor(x.name), tpl: tSets(x), sets: tSets(x).map(() => ({ kg: '' as const, reps: '' as const, done: false })) }));
export { COLORS, GYM_COLOR };
