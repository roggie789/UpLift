/* Colour helpers standing in for CSS color-mix(in srgb, …) and rgba(). */
type RGBA = [number, number, number, number];

const cache = new Map<string, RGBA>();
export function parseColor(c: string): RGBA {
  const hit = cache.get(c);
  if (hit) return hit;
  let out: RGBA = [0, 0, 0, 1];
  const s = c.trim();
  if (s === "transparent") out = [0, 0, 0, 0];
  else if (s[0] === "#") {
    let h = s.slice(1);
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join("");
    const n = parseInt(h.slice(0, 6), 16);
    out = [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1];
  } else {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      out = [p[0], p[1], p[2], p[3] ?? 1];
    } else if (s === "white") out = [255, 255, 255, 1];
    else if (s === "black") out = [0, 0, 0, 1];
  }
  cache.set(c, out);
  return out;
}
const hex2 = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
export function toCss([r, g, b, a]: RGBA) {
  return a >= 1 ? `#${hex2(r)}${hex2(g)}${hex2(b)}` : `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${+a.toFixed(3)})`;
}

/** color-mix(in srgb, a pct%, b). Mixing with "transparent" gives `a` at pct opacity. */
export function mix(a: string, pct: number, b: string) {
  const A = parseColor(a),
    B = parseColor(b),
    p = pct / 100;
  const aw = A[3] * p,
    bw = B[3] * (1 - p),
    al = aw + bw;
  if (al <= 0) return "rgba(0,0,0,0)";
  return toCss([(A[0] * aw + B[0] * bw) / al, (A[1] * aw + B[1] * bw) / al, (A[2] * aw + B[2] * bw) / al, al]);
}
/** Same colour with a new opacity (0–1). */
export function alpha(c: string, a: number) {
  const [r, g, b, a0] = parseColor(c);
  return toCss([r, g, b, a0 * a]);
}
/** Lighten (amt > 0, towards white) or darken (amt < 0, towards black), amt in -1…1. */
export function shade(c: string, amt: number) {
  return amt >= 0 ? mix("#ffffff", amt * 100, c) : mix("#000000", -amt * 100, c);
}
/** Relative luminance 0–1, for choosing readable text on a colour. */
export function luminance(c: string) {
  const [r, g, b] = parseColor(c).map((v, i) => (i < 3 ? v / 255 : v));
  const f = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
/** CSS hsl() → hex. */
export function hsl(h: number, s: number, l: number) {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12,
    a = s * Math.min(l, 1 - l),
    f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toCss([f(0) * 255, f(8) * 255, f(4) * 255, 1]);
}
