import { Dimensions } from "react-native";
import { reduceFX } from "./settings";

/** A screen-space box (window coordinates), like getBoundingClientRect(). */
export type Rect = { left: number; top: number; width: number; height: number };
export const rectAt = (x: number, y: number): Rect => ({ left: x, top: y, width: 0, height: 0 });
export const centerOf = (r: Rect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/*
 * Particles follow the prototype's canvas maths, one step per 60 fps frame:
 *   vy += g; vx *= kx; vy *= ky; x += vx + sin(wob)·wobA; y += vy; wob += 0.15; rot += vr
 * FxLayer evaluates the closed form of that recurrence for any frame on the UI thread.
 * Alpha: 1 − max(0, F − fadeStart) / fadeLen, where F is frames since the batch started.
 */
export type Particle = {
  x: number; y: number; vx: number; vy: number;
  g: number; kx: number; ky: number;
  wob: number; wobA: number;
  w: number; h: number; c: string;
  rot: number; vr: number;
  shape: 0 | 1 | 2; // 0 rect, 1 circle, 2 star
  flip: boolean; // confetti flutter (scaleY by cos(wob))
  delay: number; // frames before it starts moving
  fadeStart: number; fadeLen: number; // frames
};
export type Batch = { id: number; t0: number; parts: Particle[]; life: number; fadeAt: number; group: number };

type Listener = () => void;
let nextId = 1;
export const fxStore = {
  batches: [] as Batch[],
  nodes: [] as FxNode[],
  /** frames-clock in ms, kept current by FxLayer (shared value mirror) */
  now: () => Date.now(),
  listeners: new Set<Listener>(),
  emit() {
    this.listeners.forEach((f) => f());
  },
};
export const subscribeFx = (f: Listener) => {
  fxStore.listeners.add(f);
  return () => {
    fxStore.listeners.delete(f);
  };
};

const FRAME = 1000 / 60;
function addBatch(parts: Particle[], group = 0, delayMs = 0) {
  if (!parts.length) return;
  let life = 0;
  for (const p of parts) life = Math.max(life, p.delay + p.fadeStart + p.fadeLen);
  const b: Batch = { id: nextId++, t0: fxStore.now() + delayMs, parts, life: life * FRAME + delayMs, fadeAt: 0, group };
  fxStore.batches = [...fxStore.batches.filter((x) => fxStore.now() - x.t0 < x.life + 100), b];
  fxStore.emit();
}

const W = () => Dimensions.get("window").width;
const H = () => Dimensions.get("window").height;

/** Confetti puff from the centre of a box (gym set ticks, habit ticks, XP landings). */
export function burstAt(r: Rect | null, cols: string[], n = 28, spread = 1) {
  if (!r || reduceFX()) return;
  const ox = r.left + r.width / 2,
    oy = r.top + r.height / 2,
    L = 40 + 20 * spread,
    P: Particle[] = [];
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2,
      v = 1.5 + Math.random() * 5 * spread,
      rr = 1.5 + Math.random() * 2.6;
    P.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2.5, g: 0.2, kx: 0.97, ky: 1, wob: 0, wobA: 0, w: rr * 2, h: rr, c: cols[k % cols.length], rot: Math.random() * 6, vr: 0.25, shape: 0, flip: false, delay: 0, fadeStart: 0, fadeLen: L });
  }
  addBatch(P);
}

/** Generic radial burst with custom physics — used for the day-win (green) and mastery (gold) confetti. */
export function radialBurst(o: { x: number; y: number; n: number; cols: string[]; vMin: number; vRand: number; lift: number; rMin: number; rRand: number; g: number; kx: number; ky: number; vr?: number; vrRand?: number; life: number; delayRand?: number }) {
  if (reduceFX()) return;
  const P: Particle[] = [];
  for (let i = 0; i < o.n; i++) {
    const a = Math.random() * Math.PI * 2,
      v = o.vMin + Math.random() * o.vRand,
      r = o.rMin + Math.random() * o.rRand;
    P.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - o.lift, g: o.g, kx: o.kx, ky: o.ky, wob: 0, wobA: 0, w: r * 2, h: r, c: o.cols[i % o.cols.length], rot: Math.random() * 6, vr: o.vrRand ? Math.random() * o.vrRand - o.vrRand / 2 : o.vr ?? 0.2, shape: 0, flip: false, delay: o.delayRand ? Math.random() * o.delayRand : 0, fadeStart: 0, fadeLen: o.life });
  }
  addBatch(P);
}

/* Celebration colours come from the current theme: accent, gold and white. Set by the theme module. */
export let PARTY = ["#D85A30", "#E0AE2E", "#2F9E6B", "#5B5BD6", "#F29B76", "#F9E08B", "#FFFFFF"];
let palette: () => string[] = () => PARTY;
export const setPaletteSource = (f: () => string[]) => {
  palette = f;
};
export function themePal() {
  PARTY = palette();
  return PARTY;
}

/** Cannons and fountains of flutter confetti; returns controls like the prototype's confettiField(). */
export function confettiField() {
  const group = nextId++;
  let alive = true;
  function shoot(x: number, y: number, ang: number, spread: number, n: number, power: number) {
    if (!alive) return;
    const P: Particle[] = [];
    for (let k = 0; k < n; k++) {
      const a = ang + (Math.random() - 0.5) * spread,
        v = power * (0.55 + Math.random() * 0.6),
        max = 140 + Math.random() * 80,
        r = Math.random();
      P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.28, kx: 0.985, ky: 0.985, wob: Math.random() * 6, wobA: 0.6, w: 5 + Math.random() * 7, h: 3 + Math.random() * 5, c: PARTY[(Math.random() * PARTY.length) | 0], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, shape: r < 0.25 ? 1 : Math.random() < 0.2 ? 2 : 0, flip: true, delay: 0, fadeStart: max * 0.6, fadeLen: max * 0.4 });
    }
    addBatch(P, group);
  }
  return {
    shoot,
    stop() {
      alive = false;
      setTimeout(() => {
        fxStore.batches = fxStore.batches.filter((b) => b.group !== group);
        fxStore.emit();
      }, 50);
    },
    fade() {
      alive = false;
      const t = fxStore.now();
      fxStore.batches = fxStore.batches.map((b) => (b.group === group ? { ...b, fadeAt: t } : b));
      fxStore.emit();
      setTimeout(() => {
        fxStore.batches = fxStore.batches.filter((b) => b.group !== group);
        fxStore.emit();
      }, 550);
    },
  };
}

/* ---------- transient overlay nodes (floats, pills, shockwaves, custom overlays) ---------- */
export type FxNode =
  | { id: number; kind: "float"; x: number; y: number; text: string; color?: string }
  | { id: number; kind: "bigfloat"; x: number; y: number; text: string; sub?: string; cls?: string }
  | { id: number; kind: "fly"; text: string; sub?: string; cls?: string }
  | { id: number; kind: "wave"; x: number; y: number; size: number; color: string }
  | { id: number; kind: "pill"; x: number; y: number; color: string; title: string; sub?: string }
  | { id: number; kind: "custom"; render: (remove: () => void) => any };

type NewNode = FxNode extends infer T ? (T extends { id: number } ? Omit<T, "id"> : never) : never;

export function addFx(node: NewNode, ms: number) {
  const id = nextId++;
  const n = { ...node, id } as FxNode;
  fxStore.nodes = [...fxStore.nodes, n];
  fxStore.emit();
  const remove = () => {
    if (!fxStore.nodes.some((x) => x.id === id)) return;
    fxStore.nodes = fxStore.nodes.filter((x) => x.id !== id);
    fxStore.emit();
  };
  if (ms > 0) setTimeout(remove, ms);
  return remove;
}

/** Small "+15 XP" text that rises 26 px and fades (prototype .xpfloat / floatAt). */
export function floatAt(r: Rect | null, text: string, color?: string) {
  if (!r) return;
  addFx({ kind: "float", x: r.left, y: r.top - 8, text, color }, 900);
}
/** Big pill with optional caption that rises from a box (prototype bigFloat). */
export function bigFloat(r: Rect | null, text: string, sub?: string, cls?: string) {
  if (!r) return;
  addFx({ kind: "bigfloat", x: r.left + r.width / 2, y: r.top - 6, text, sub, cls }, 1300);
}
/** XP grows from a speck in the middle of the screen, springs, holds, then pops into confetti (prototype flyXP). */
export function flyXP(r: Rect | null, text: string, sub?: string, cls?: string, cols?: string[]) {
  if (!r) return;
  const D = 1500,
    T2 = 0.86;
  addFx({ kind: "fly", text, sub, cls }, D + 300);
  const C = cols || ["#D85A30", "#F29B76", "#FFFFFF", "#E0AE2E"];
  const c = rectAt(W() / 2, H() * 0.42);
  setTimeout(() => {
    burstAt(c, C, 90, 2.4);
    setTimeout(() => burstAt(c, C, 40, 1.3), 90);
  }, D * T2 + 40);
}
/** Shockwave ring leaving a box (prototype .hwave). */
export function waveAt(r: Rect, color: string) {
  if (reduceFX()) return;
  addFx({ kind: "wave", x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.max(r.width, r.height), color }, 700);
}
/** "+XP · +coins" pill that pops at a point and floats up (prototype .hpill). */
export function pillAt(x: number, y: number, color: string, title: string, sub?: string) {
  addFx({ kind: "pill", x, y, color, title, sub }, 1300);
}
