import { useMemo } from 'react';
import { sortWorkouts } from '@/lib/gym';
import { gritEarned, playerLvl, playerXP } from '@/lib/player';
import { treeList, useStore } from './store';

/** Everything Home and the Shop need, recomputed only when the data changes. */
export function usePlayer() {
  const habits = useStore(s => s.habits);
  const rules = useStore(s => s.rules);
  const trees = useStore(s => s.trees);
  const workouts = useStore(s => s.workouts);
  const grit = useStore(s => s.grit);
  return useMemo(() => {
    const hs = Object.values(habits), ts = treeList(trees), ws = sortWorkouts(Object.values(workouts));
    const xp = playerXP(hs, rules, ts, ws);
    const L = playerLvl(xp.total);
    const earned = gritEarned(hs, ts, ws, L.L, grit);
    return { xp, L, balance: Math.max(0, earned - (grit.spent || 0)) };
  }, [habits, rules, trees, workouts, grit]);
}
export function useWorkouts() {
  const workouts = useStore(s => s.workouts);
  return useMemo(() => sortWorkouts(Object.values(workouts)), [workouts]);
}
