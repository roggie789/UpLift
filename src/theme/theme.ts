import { S } from "../core/state";
import { setPaletteSource } from "../core/fx";
import { SKIN_VARS, SKIN_FLIP_LIGHT, SKIN_FLIP_DARK, SKIN_BG, type BgLayer, type Vars } from "./skinData";
import { activeSkin, SKINS } from "./skins";
import { mix } from "./color";

/* Base tokens (:root and :root[data-theme=dark]) plus the section colours every page uses. */
const LIGHT: Vars = {
  bg: "#ECEBE7", surface: "#FFFFFF", "surface-2": "#F8F7F4", ink: "#2C2C2A", muted: "#6D6A63", faint: "#9A968E",
  line: "#E4E1DA", cell: "#E9E6E0", accent: "#D85A30", "accent-ink": "#993C1D", "accent-soft": "#FBE9E1",
  scrim: "rgba(28,28,26,.42)", warn: "#B7791F", bad: "#C23B3B",
  "gold-a": "#F9E08B", "gold-b": "#D9A521", "gold-c": "#A87908", "gold-ink": "#8A6200", "gold-bg1": "#FFF9E6", "gold-bg2": "#FBECBC",
  "h-c": "#2F9E6B", "s-c": "#E3A21A", "g-c": "#EE5423", "n-c": "#5B9BD5", "k-c": "#E3A21A",
  hero1: "#2C2C2A", hero2: "#4A2C1E", "on-accent": "#fff", "tile-ink": "#fff",
};
const DARK: Vars = {
  ...LIGHT,
  bg: "#1A1A19", surface: "#242422", "surface-2": "#2B2B29", ink: "#F1EFEA", muted: "#A8A49B", faint: "#78756E",
  line: "#363532", cell: "#34332F", accent: "#E86C3E", "accent-ink": "#F29B76", "accent-soft": "#3A2419",
  scrim: "rgba(0,0,0,.6)", warn: "#E3A948", bad: "#EE6B6B",
  "gold-a": "#FBE08A", "gold-b": "#E0AE2E", "gold-c": "#B8860B", "gold-ink": "#F4CB5A", "gold-bg1": "#3A2F12", "gold-bg2": "#2A2412",
};

export type Theme = {
  id: string;
  dark: boolean;
  flip: boolean;
  /** skx-outline / skx-metal style family of the theme's Home buttons */
  cls?: string;
  /** Matrix / Terminal style monospace UI */
  mono: boolean;
  bg: string; surface: string; surface2: string; ink: string; muted: string; faint: string; line: string; cell: string;
  accent: string; accentInk: string; accentSoft: string; onAccent: string;
  scrim: string; warn: string; bad: string;
  goldA: string; goldB: string; goldC: string; goldInk: string; goldBg1: string; goldBg2: string;
  /** section colours: habits, skills, gym, nutrition, crafts */
  hc: string; sc: string; gc: string; nc: string; kc: string;
  hero1: string; hero2: string; tileInk: string;
  /** --shadow as an RN boxShadow string (cards) */
  shadow: string;
  /** page background: base colour + soft gradient blobs */
  bgLayers: BgLayer[];
  /** the same layers as an RN backgroundImage string ("" if none) */
  bgImage: string;
  /** raw CSS custom properties, for anything not covered above (e.g. v["rm"]) */
  v: Vars;
};

function bgCss(layers: BgLayer[]) {
  return layers
    .map((l) => (l.t === "r" ? `radial-gradient(${l.rx}% ${l.ry}% at ${l.cx}% ${l.cy}%, ${l.color}, transparent ${l.stop}%)` : `linear-gradient(180deg, ${l.a}, ${l.b})`))
    .join(", ");
}

function build(id: string, mode: "light" | "dark", flip: boolean, free: boolean): Theme {
  const dark = mode === "dark";
  let v: Vars = { ...(dark ? DARK : LIGHT) };
  if (!free) v = { ...v, ...(SKIN_VARS[id] || {}) };
  if (flip) {
    const a = v.accent;
    if (dark)
      v = { ...v, bg: mix(a, 6, "#0D0D0F"), surface: mix(a, 7, "#17171A"), "surface-2": mix(a, 8, "#1E1E22"), cell: mix(a, 10, "#212125"), line: mix(a, 14, "#2A2A2F"), ink: "#F2F1EE", muted: mix(a, 12, "#A4A4A4"), faint: "#6E6E72", "accent-ink": mix(a, 55, "#fff"), "accent-soft": mix(a, 22, "#17171A"), ...(SKIN_FLIP_DARK[id] || {}) };
    else
      v = { ...v, bg: mix(a, 7, "#F5F4F1"), surface: mix(a, 2, "#FFFFFF"), "surface-2": mix(a, 4, "#FAFAF8"), cell: mix(a, 9, "#EFEEEB"), line: mix(a, 14, "#E3E1DC"), ink: "#1D1C1A", muted: mix(a, 10, "#66645F"), faint: "#9C9A94", "accent-ink": mix(a, 65, "#000"), "accent-soft": mix(a, 14, "#fff"), ...(SKIN_FLIP_LIGHT[id] || {}) };
  }
  let bgLayers: BgLayer[] = [];
  if (free && !dark)
    bgLayers = [
      { t: "r", rx: 85, ry: 45, cx: 0, cy: 0, color: "rgba(47,158,107,.12)", stop: 70 },
      { t: "r", rx: 85, ry: 45, cx: 100, cy: 12, color: "rgba(238,84,35,.13)", stop: 70 },
      { t: "r", rx: 100, ry: 55, cx: 50, cy: 112, color: "rgba(238,84,35,.08)", stop: 70 },
    ];
  else if (flip) bgLayers = [{ t: "r", rx: 120, ry: 60, cx: 50, cy: -10, color: mix(v.accent, dark ? 16 : 12, "transparent"), stop: 60 }];
  else if (!free) bgLayers = (SKIN_BG[id] && SKIN_BG[id].layers) || [];
  const sk = SKINS.find((z) => z.id === id);
  const shadow =
    id === "mono" && !free ? (dark ? "4px 4px 0px #fff" : "4px 4px 0px #000")
    : flip ? (dark ? "0px 1px 2px rgba(0,0,0,.45)" : "0px 1px 2px rgba(0,0,0,.07)")
    : dark ? (free ? "0px 1px 2px rgba(0,0,0,.3)" : "0px 1px 2px rgba(0,0,0,.45)")
    : "0px 1px 2px rgba(44,44,42,.06), 0px 4px 14px rgba(44,44,42,.05)";
  return {
    id, dark, flip, cls: sk?.cls, mono: id === "matrix" || id === "terminal",
    bg: v.bg, surface: v.surface, surface2: v["surface-2"], ink: v.ink, muted: v.muted, faint: v.faint, line: v.line, cell: v.cell,
    accent: v.accent, accentInk: v["accent-ink"], accentSoft: v["accent-soft"], onAccent: v["on-accent"] || "#fff",
    scrim: v.scrim, warn: v.warn, bad: v.bad,
    goldA: v["gold-a"], goldB: v["gold-b"], goldC: v["gold-c"], goldInk: v["gold-ink"], goldBg1: v["gold-bg1"], goldBg2: v["gold-bg2"],
    hc: v["h-c"], sc: v["s-c"], gc: v["g-c"], nc: v["n-c"], kc: v["k-c"] || v["s-c"],
    hero1: v.hero1, hero2: v.hero2, tileInk: v["tile-ink"] || "#fff",
    shadow,
    bgLayers, bgImage: bgCss(bgLayers), v,
  };
}

const memo = new Map<string, Theme>();
let current: Theme = build("default", "light", false, true);

/** The theme for the current state (preview, owned skin, light/dark). Cheap to call: memoised per skin+mode. */
export function getTheme(): Theme {
  const a = activeSkin();
  const key = `${a.id}|${a.mode}|${a.flip}`;
  let t = memo.get(key);
  if (!t) {
    t = build(a.id, a.mode, a.flip, a.free);
    memo.set(key, t);
  }
  current = t;
  return t;
}
/** Last computed theme without recomputing (safe outside render). */
export const T = () => current;
/** Hook form. The root re-renders on every render(), so this always reflects S. */
export const useT = () => getTheme();

setPaletteSource(() => {
  const t = current;
  return [t.accent || "#D85A30", t.goldB || "#E0AE2E", t.accent || "#D85A30", "#FFFFFF", t.goldA || "#F9E08B"];
});

/** Re-export for screens that want the raw prototype flag. */
export const previewing = () => !!S.previewSkin;
