import { tap } from "./haptics";
import type { Rect } from "./fx";

/**
 * Stand-in for the prototype's clicked `<button data-a=… data-id=… data-v=…>`.
 * Handlers read `b.dataset.v`, `b.dataset.id`, etc. exactly as before, and call
 * `b.getBoundingClientRect()` for effects (measured from the pressed view in window coordinates).
 */
export type Btn = {
  dataset: Record<string, string | undefined>;
  getBoundingClientRect: () => Rect;
  disabled?: boolean;
  /** Extra values a screen wants to hand over (e.g. text from an input). */
  value?: any;
};

/** Returns true when it handled the action. Same contract as gymAction / homeAction / skillAction. */
export type Handler = (a: string, b: Btn, ev?: any) => boolean | void;

const handlers: Array<{ match: (a: string) => boolean; fn: Handler }> = [];

/** Register a handler for actions matching a prefix (e.g. "g-") or a predicate. Order of registration = priority. */
export function registerHandler(match: string | ((a: string) => boolean), fn: Handler) {
  handlers.push({ match: typeof match === "string" ? (a) => a.startsWith(match) : match, fn });
}

export const makeBtn = (data: Record<string, any> = {}, rect?: Rect | null, disabled?: boolean, value?: any): Btn => {
  const ds: Record<string, string | undefined> = {};
  for (const k in data) if (data[k] !== undefined && data[k] !== null) ds[k] = String(data[k]);
  const r = rect || { left: 0, top: 0, width: 0, height: 0 };
  return { dataset: ds, getBoundingClientRect: () => r, disabled, value };
};

/**
 * Route an action the way the prototype's document click handler did:
 * haptic tick, then the first registered handler that claims it.
 */
export function dispatch(a: string, b: Btn, ev?: any) {
  const bg = a === "close-bg" || a.endsWith("-close-bg");
  if (!b.disabled && a !== "set-buzz" && !bg) tap();
  if (bg) ev = { target: b };
  for (const h of handlers) {
    if (!h.match(a)) continue;
    try {
      if (h.fn(a, b, ev)) return;
    } catch (e) {
      console.warn("action failed", a, e);
      return;
    }
  }
}

/** Shorthand for code paths: act("toggle", { id, day }). */
export function act(a: string, data: Record<string, any> = {}, rect?: Rect | null) {
  dispatch(a, makeBtn({ a, ...data }, rect));
}
