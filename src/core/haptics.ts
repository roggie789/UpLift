import * as Haptics from "expo-haptics";
import { buzzOn } from "./settings";

/**
 * `buzz(pattern)` mirrors navigator.vibrate(pattern): a number is one pulse of that many ms,
 * an array alternates pulse / pause. Pulses map to haptic impacts sized by their length.
 */
function pulse(ms: number) {
  const style = ms >= 40 ? Haptics.ImpactFeedbackStyle.Heavy : ms >= 18 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light;
  Haptics.impactAsync(style).catch(() => {});
}

export function buzz(p: number | number[]) {
  if (!buzzOn()) return;
  const arr = Array.isArray(p) ? p : [p];
  let t = 0;
  arr.forEach((ms, i) => {
    if (i % 2 === 0) setTimeout(() => pulse(ms), t);
    t += ms;
  });
}

export function tap() {
  if (!buzzOn()) return;
  Haptics.selectionAsync().catch(() => {});
}
