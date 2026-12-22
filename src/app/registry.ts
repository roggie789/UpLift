import type React from "react";

/**
 * Plug-in points for the domain modules (habits, home, meta, gym, sheets).
 * Each domain exposes a `registerX()` that is called once at startup from src/app/setup.ts.
 */

/** Global overlays drawn above the page (preview bar, tours, onboarding, mastery celebration, workout complete, …). */
export type Overlay = { key: string; z: number; C: React.ComponentType };
export const overlays: Overlay[] = [];
export function registerOverlay(key: string, C: React.ComponentType, z = 50) {
  if (overlays.some((o) => o.key === key)) return;
  overlays.push({ key, z, C });
  overlays.sort((a, b) => a.z - b.z);
}

/** Runs after every render() (like code at the end of the prototype's renderInner, e.g. checkLevelUp). */
export const renderHooks: Array<() => void> = [];
export function registerRenderHook(f: () => void) {
  renderHooks.push(f);
}

/**
 * Android hardware back. Return true when handled. Checked newest-first before the shell's defaults
 * (close sheet → leave sub-screen → go Home).
 */
export const backHandlers: Array<() => boolean> = [];
export function registerBack(f: () => boolean) {
  backHandlers.unshift(f);
}

/** Extra "is a sheet/modal open?" checks, so the swipe pager and back button stay out of the way. */
export const modalChecks: Array<() => boolean> = [];
export function registerModalCheck(f: () => boolean) {
  modalChecks.push(f);
}
