/**
 * HOME-SHEETS non-UI helpers (prototype 5042–5480 + skill persist helpers they need).
 * dayDone lives in HOME-A — import, don't copy.
 */
import { S, G, render, renderModal } from "../core/state";
import { saveLocal } from "../core/storage";
import { kids } from "../core/util";

/** Depth-first list of every node id under `id` (prototype `descendants`). */
export function descendants(t: any, id: any): string[] {
  const out: string[] = [];
  kids(t, id).forEach((c: any) => {
    out.push(c.id);
    out.push(...descendants(t, c.id));
  });
  return out;
}

/** Local-only persist (prototype `persistTree`). */
export function persistTree(t: any) {
  S.trees[t.id] = t;
  render();
  saveLocal();
}

/** Local-only remove (prototype `removeTree`). */
export function removeTree(id: any) {
  delete S.trees[id];
  render();
  saveLocal();
}

/**
 * Pull draft field values into `S.skillSheet`.
 * In RN, inputs write straight onto the sheet object via onChangeText (no DOM);
 * this still clamps `count` the way the prototype did after reading `#k-count`.
 */
export function syncSheet() {
  const k = S.skillSheet;
  if (!k) return;
  if (k.count != null) k.count = Math.max(0, parseInt(String(k.count), 10) || 0);
}

/** Re-render the open skill sheet (same as `renderModal` in RN). */
export function refreshSkillSheet() {
  renderModal();
}
