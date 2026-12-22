import { useEffect } from "react";
import { Easing, useSharedValue, withDelay, withRepeat, withTiming, cancelAnimation, type SharedValue, type EasingFunction } from "react-native-reanimated";

/** CSS easing keywords as Reanimated easings. */
export const EASE = {
  linear: Easing.linear,
  ease: Easing.bezierFn(0.25, 0.1, 0.25, 1),
  easeIn: Easing.bezierFn(0.42, 0, 1, 1),
  easeOut: Easing.bezierFn(0, 0, 0.58, 1),
  easeInOut: Easing.bezierFn(0.42, 0, 0.58, 1),
  /** cubic-bezier(x1,y1,x2,y2) */
  bz: (x1: number, y1: number, x2: number, y2: number) => Easing.bezierFn(x1, y1, x2, y2),
};

/**
 * Evaluate a CSS @keyframes track at progress p (0–1).
 * offsets: keyframe offsets (ascending, 0…1); values: number at each offset;
 * eases: optional per-segment easing (segment i runs offsets[i] → offsets[i+1]), like a keyframe's `easing`.
 */
export function kf(p: number, offsets: number[], values: number[], eases?: (EasingFunction | null | undefined)[]): number {
  "worklet";
  const n = offsets.length;
  if (p <= offsets[0]) return values[0];
  if (p >= offsets[n - 1]) return values[n - 1];
  let i = 0;
  while (i < n - 2 && p > offsets[i + 1]) i++;
  const span = offsets[i + 1] - offsets[i];
  let u = span > 0 ? (p - offsets[i]) / span : 1;
  const e = eases && eases[i];
  if (e) u = e(u);
  return values[i] + (values[i + 1] - values[i]) * u;
}

/**
 * A 0→1 progress value that starts on mount, like a CSS animation.
 * `easing` applies to the whole run (CSS animation-timing-function on a 2-keyframe animation);
 * for multi-keyframe tracks keep it linear and pass per-segment eases to kf().
 */
export function useProgress(ms: number, opts: { delay?: number; easing?: EasingFunction; loop?: boolean; reverse?: boolean; run?: boolean } = {}): SharedValue<number> {
  const p = useSharedValue(0);
  const { delay = 0, easing = Easing.linear, loop = false, reverse = false, run = true } = opts;
  useEffect(() => {
    if (!run) return;
    p.value = 0;
    const t = withTiming(1, { duration: ms, easing });
    p.value = withDelay(delay, loop ? withRepeat(t, -1, reverse) : t);
    return () => cancelAnimation(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, delay, loop, run]);
  return p;
}
