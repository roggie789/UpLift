/* GYM-WORKOUT logic — prototype 6761–7319 (juice, complete, actions). UI lives in screens/workout + sheets/GymSheet. */
import { Dimensions, Share, Keyboard } from "react-native";
import { S, G, render, renderModal } from "../core/state";
import { today, keyOf, parse, addDays } from "../core/dates";
import { localStorage, saveLocal, buzz, toast, reduceFX, themePal, confettiField, chime, soundOn, coinTxt, COLORS, KU, fromU } from "../core";
/* HABITS helpers — import when habits.ts is present; fall back so autoTickGym still compiles. */
const monOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
let active: () => any[] = () => [];
let persist: (h: any) => void = () => {};
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const hab = require("./habits");
  if (hab.active) active = hab.active;
  if (hab.persist) persist = hab.persist;
} catch (_) {}
import {
  EX_LIB, EX_MULT, EX_GROUP, exMatch, CARDIO_RATE, exKind, setHasVal, fmtSetSt,
  GYM_COLOR, wList, tSets, tList, e1, isBW, bwOn, ld, wVol, fmtSet, bestE1, sessionE1, memBest, heaviest,
  lastSets, workoutCalc, fmtDur, fmtKg, PLACEMENT, PR_MARGIN, exSessions, realPrs, wXP,
  ACH_TIERS, ACH, ACH_CATS, achVal, achLevel, achFmt, achDesc, achLevels,
  saveActive, persistWorkout, persistTemplate, persistBW, persistPlan, removeTemplate, gid,
} from "./gym";
import {
  isAutoBlank, ensureTrailing, dayColor, tplColor, planFor, PPL, PPL_OF, pplType, trainColor, recentTrainTemplates,
  strengthScore, strTier, gritLayer,
} from "./gymStats";
import {
  friendsList, CLAN_MAX, myClan, clanHistData, chestFor, CHEST, ccSync, CLAN_STATS, fmtKgShort,
} from "./meta";
import * as homeMod from "./home";
const home: any = homeMod;
const GRIT = home.GRIT || { workout: 15, pr: 5 };
const persistProfile = (...a: any[]) => home.persistProfile?.(...a);
/* HOME-A showcase helper — falls back until home exports wkGoals */
const wkGoals = (): any => home.wkGoals?.() ?? { gym: Math.max(1, +((S.profile || {}).gymGoal) || 3) };

/* ---------- gym juice: set ticks / exercise complete (NOT buzz/tap/burstAt/confettiField/chime — those are core) ---------- */

export function celebrateSet(xi: number, si: number, info: any) {
  requestAnimationFrame(() => {
    setWin(info);
    buzz(info.pr ? [30, 40, 60] : 25);
  });
}

let setWinCf: { fade: () => void } | null = null;

/** Close the set reward. Stays up until the user taps. */
export function dismissSetWin() {
  if (!S.gSetWin) return;
  setWinCf?.fade();
  setWinCf = null;
  S.gSetWin = null;
  render();
}

/** Set done: rays + XP roll + chip + confetti. Stays until the user taps. */
export function setWin(info: any) {
  if (reduceFX()) return;
  themePal();
  setWinCf?.fade();
  S.gSetWin = { info, t0: Date.now() };
  render();
  const cf = confettiField();
  setWinCf = cf;
  const W = Dimensions.get("window").width,
    H = Dimensions.get("window").height;
  setTimeout(() => cf.shoot(W / 2, H * 0.5, 0, Math.PI * 2, info.pr ? 110 : 60, info.pr ? 14 : 11), 120);
  if (info.pr) {
    chime(true);
    setTimeout(() => {
      cf.shoot(-10, H + 10, -Math.PI / 3.2, 0.5, 60, 22);
      cf.shoot(W + 10, H + 10, -Math.PI + Math.PI / 3.2, 0.5, 60, 22);
    }, 250);
  }
}

export function celebrateExercise(xi: number, info: any, done: () => void) {
  themePal();
  if (reduceFX()) {
    done();
    toast(`${info.name} complete · +${info.xp} XP`);
    return;
  }
  S.gExWin = { xi, info, done, t0: Date.now() };
  render();
  const cf = confettiField();
  const W = Dimensions.get("window").width,
    H = Dimensions.get("window").height;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    S.gExWin = { ...S.gExWin, out: true };
    render();
    cf.fade();
    setTimeout(() => {
      const d = S.gExWin && S.gExWin.done;
      S.gExWin = null;
      render();
      d && d();
    }, 380);
  };
  (S.gExWin as any)._close = close;
  setTimeout(() => {
    cf.shoot(W / 2, H * 0.36, 0, Math.PI * 2, 110, 15);
    chime(info.pr);
    buzz([30, 50, 30, 50, 80]);
  }, 260);
  setTimeout(() => {
    cf.shoot(-10, H + 10, -Math.PI / 3.2, 0.55, 90, 24);
    cf.shoot(W + 10, H + 10, -Math.PI + Math.PI / 3.2, 0.55, 90, 24);
  }, 420);
  setTimeout(() => {
    cf.shoot(W * 0.2, -20, Math.PI / 2, 0.8, 40, 6);
    cf.shoot(W * 0.8, -20, Math.PI / 2, 0.8, 40, 6);
  }, 900);
}

/* ===== Gym gamified helpers (training grid lives here for GYM-PAGES to import) ===== */
export const GRADES: [string, number, string][] = [
  ["S", 1.3, "#B57BFF"],
  ["A", 1.1, "#E8B41C"],
  ["B", 0.9, "#C9D3DE"],
  ["C", 0.7, "#D08A4E"],
  ["D", 0, "#8A8F98"],
];

export function histMeta() {
  const ws = wList().slice().reverse(),
    M: any = {};
  let best = 0,
    bestId: any = null;
  const xs: number[] = [];
  ws.forEach((w: any, i: number) => {
    const x = wXP(w),
      prev = xs.slice(-10),
      avg = prev.length ? prev.reduce((a, b) => a + b, 0) / prev.length : 0;
    const g = !prev.length ? (["1ST", 0, "#E86C3E"] as any) : GRADES.find(([, r]) => x >= avg * r) || GRADES[4];
    M[w.id] = { xp: x, grade: g, avg, first: !prev.length, num: i + 1 };
    xs.push(x);
    if (x > best) {
      best = x;
      bestId = w.id;
    }
  });
  Object.values(M).forEach((m: any) => (m.pctBest = best ? Math.round((m.xp / best) * 100) : 0));
  if (bestId && ws.length > 1) M[bestId].best = true;
  return M;
}

export function gradeBadgeMeta(m: any) {
  const [g, , c] = m.grade;
  return { g, c, title: g === "1ST" ? "Your first session" : `Grade ${g}: ${m.avg ? Math.round((m.xp / m.avg) * 100) : 100}% of your recent average` };
}

export const BTIER: any = {
  bronze: { a: "#FFD9B0", b: "#C97B3D", c: "#7A3A14", f1: "#E59A5C", f2: "#8C4A1E", label: "Bronze" },
  silver: { a: "#FFFFFF", b: "#B8C3CE", c: "#5F6B7A", f1: "#D7DEE6", f2: "#7D8A99", label: "Silver" },
  gold: { a: "#FFF4B8", b: "#E8B931", c: "#8A6200", f1: "#F7D25C", f2: "#B8860B", label: "Gold" },
  diamond: { a: "#E8FCFF", b: "#7FD6F5", c: "#3B3FB0", f1: "#8FE3FF", f2: "#5B5BD6", label: "Diamond" },
  obsidian: { a: "#B9B4D6", b: "#5A5672", c: "#15131D", f1: "#6E6A86", f2: "#26232F", label: "Obsidian" },
  master: { a: "#F3E6FF", b: "#A46BFF", c: "#4A1A9E", f1: "#B985FF", f2: "#6A2BD1", label: "Master" },
};

export function badgePath(shape: string) {
  const P = (pts: number[][]) => "M" + pts.map((p) => p.map((v) => v.toFixed(1)).join(" ")).join(" L") + " Z";
  const star = (n: number, R: number, r: number, cx = 50, cy = 54) => {
    const o: number[][] = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (Math.PI * i) / n - Math.PI / 2,
        rr = i % 2 ? r : R;
      o.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
    return P(o);
  };
  return shape === "shield"
    ? "M50 4 L94 18 V52 C94 80 74 98 50 108 C26 98 6 80 6 52 V18 Z"
    : shape === "hex"
      ? P([
          [50, 2],
          [95, 28],
          [95, 80],
          [50, 106],
          [5, 80],
          [5, 28],
        ])
      : shape === "oct"
        ? P([
            [31, 4],
            [69, 4],
            [96, 31],
            [96, 77],
            [69, 104],
            [31, 104],
            [4, 77],
            [4, 31],
          ])
        : shape === "diamond"
          ? P([
              [50, 2],
              [98, 54],
              [50, 106],
              [2, 54],
            ])
          : shape === "star"
            ? star(8, 52, 40)
            : star(16, 50, 43);
}

export function badgeSVG(b: any, on: boolean) {
  const T = BTIER[b.tier || "gold"],
    id = "bg" + b.id,
    d = badgePath(b.shape);
  return `<svg viewBox="0 0 100 110" class="bsvg" aria-hidden="true"><defs>
    <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.a}"/><stop offset=".45" stop-color="${T.b}"/><stop offset="1" stop-color="${T.c}"/></linearGradient>
    <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${T.f1}"/><stop offset="1" stop-color="${T.f2}"/></linearGradient>
    <radialGradient id="${id}g" cx=".35" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient><clipPath id="${id}k"><path d="${d}"/></clipPath></defs>
    <path d="${d}" fill="rgba(0,0,0,.35)" transform="translate(0 4)"/>
    <path d="${d}" fill="url(#${id}r)"/>
    <path d="${d}" fill="url(#${id}f)" transform="translate(50 54) scale(.8) translate(-50 -54)" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <path d="${d}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.5" transform="translate(50 54) scale(.88) translate(-50 -54)"/>
    <path d="${d}" fill="url(#${id}g)"/>${on ? gritLayer(id + "k", d, "ach" + b.id + (b.tier || "")) : ""}</svg>`;
}

/* ---------- PR layout helpers (used by PRsPage) ---------- */
export const PR_ORDER = [
  "Barbell Flat Bench Press",
  "Barbell Incline Bench Press",
  "Close-Grip Bench Press",
  "Barbell Decline Bench Press",
  "Barbell Overhead Press (Standing)",
  "Barbell Overhead Press (Seated)",
  "Push Press",
  "Dumbbell Flat Press",
  "Dumbbell Incline Press",
  "Weighted Dips",
  "Dumbbell Shoulder Press (Seated)",
  "Conventional Deadlift",
  "Sumo Deadlift",
  "Trap Bar Deadlift",
  "Deficit Deadlift",
  "Rack Pull",
  "Barbell Bent Over Row",
  "Pendlay Row",
  "T-Bar Row",
  "Weighted Pull-Up",
  "Pull-Up",
  "Weighted Chin-Up",
  "Chin-Up",
  "Single Arm Dumbbell Row",
  "Lat Pulldown",
  "Seated Cable Row",
  "Back Squat",
  "Front Squat",
  "Hack Squat (Barbell)",
  "Hack Machine Squat",
  "Box Squat",
  "Pause Squat",
  "Safety Bar Squat",
  "Romanian Deadlift",
  "Leg Press",
  "Bulgarian Split Squat",
  "Hip Thrust",
];
export const prRank = (n: string) => {
  const i = PR_ORDER.indexOf(n);
  return i < 0 ? 999 : i;
};
export const BWC = "#2E9CA6";

export function prRows() {
  const names = [...new Set(wList().flatMap((w: any) => (w.exercises || []).map((x: any) => x.name)))];
  return names
    .map((n) => {
      let bE = 0,
        bEd = "",
        bW = 0,
        bWs = "",
        bR = 0,
        bRd = "",
        bRs = "",
        one = false;
      wList().forEach((w: any) =>
        (w.exercises || []).forEach((x: any) => {
          if (x.name !== n) return;
          x.sets.forEach((s: any) => {
            if (!s.done) return;
            const k = ld(n, s, w.end);
            if ((+s.reps || 0) > bR) {
              bR = +s.reps;
              bRd = w.end;
              bRs = fmtSet(n, s.kg, s.reps);
            }
            if (+s.reps === 1 && k > 0 && (k > bE || (k === bE && !one))) {
              bE = k;
              bEd = w.end;
              one = true;
            } else if (s.reps > 1 && s.reps <= 12 && k > 0 && e1(k, s.reps) > bE) {
              bE = e1(k, s.reps);
              bEd = w.end;
              one = false;
            }
            if (k > bW) {
              bW = k;
              bWs = isBW(n) ? fmtSet(n, s.kg, s.reps) + " (" + fmtKg(k) + " " + KU() + ")" : fmtKg(s.kg) + " " + KU() + " × " + s.reps;
            }
          });
        })
      );
      const bwx = isBW(n) && !/^Weighted/.test(n);
      return { n, bE, bEd: bwx ? bRd : bEd, bWs, bR, bRs, bwx, one };
    })
    .filter((r) => r.bE || r.bWs || r.bR)
    .sort((a, b) => b.bEd.localeCompare(a.bEd));
}

export function battleLogData(ws: any[]) {
  const goal = Math.max(1, +wkGoals().gym || 3),
    M: any = {},
    mo: string[] = [];
  ws.forEach((w: any) => {
    const mon = monOf(parse(keyOf(new Date(w.end)))),
      mk = keyOf(mon).slice(0, 7),
      wk = keyOf(mon);
    if (!M[mk]) {
      M[mk] = { weeks: {}, order: [] as string[], d: new Date(mon.getFullYear(), mon.getMonth(), 1) };
      mo.push(mk);
    }
    const m = M[mk];
    if (!m.weeks[wk]) {
      m.weeks[wk] = [];
      m.order.push(wk);
    }
    m.weeks[wk].push(w);
  });
  if (!S.hInit && mo.length) {
    S.hInit = 1;
    S.hMonth = mo[0];
    S.hWeek = M[mo[0]].order[0];
  }
  return { goal, M, mo, tm: keyOf(today()).slice(0, 7) };
}

/* ---------- Workout complete ---------- */
export function fanfare() {
  if (!soundOn()) return;
  chime(true);
}

export function playComplete() {
  themePal();
  if (S.gDone) S.gDone.played = false;
  render();
  if (reduceFX()) {
    if (S.gDone) S.gDone.played = true;
    render();
    return;
  }
  const cf = confettiField(),
    W = Dimensions.get("window").width,
    H = Dimensions.get("window").height,
    alive = () => !!S.gDone;
  setTimeout(() => {
    cf.shoot(W / 2, H * 0.3, 0, Math.PI * 2, 150, 17);
    fanfare();
    buzz([40, 60, 40, 60, 120]);
  }, 300);
  setTimeout(() => {
    cf.shoot(-10, H + 10, -Math.PI / 3.1, 0.6, 120, 27);
    cf.shoot(W + 10, H + 10, -Math.PI + Math.PI / 3.1, 0.6, 120, 27);
  }, 480);
  (
    [
      [0.22, 0.22, 1150],
      [0.8, 0.18, 1450],
      [0.5, 0.12, 1800],
      [0.15, 0.4, 2150],
      [0.85, 0.38, 2450],
    ] as [number, number, number][]
  ).forEach(([x, y, d]) =>
    setTimeout(() => {
      if (alive()) cf.shoot(W * x, H * y, 0, Math.PI * 2, 55, 9);
    }, d)
  );
  for (let k = 0; k < 4; k++)
    setTimeout(
      () => {
        if (alive()) {
          cf.shoot(W * 0.25, -20, Math.PI / 2, 0.9, 25, 5);
          cf.shoot(W * 0.75, -20, Math.PI / 2, 0.9, 25, 5);
        }
      },
      1000 + k * 700
    );
  setTimeout(() => cf.fade(), 5200);
  setTimeout(() => {
    if (S.gDone) {
      S.gDone.played = true;
      render();
    }
  }, 2600);
}

/* ---------- actions ---------- */
export function newWorkout(name: string, exs: any[], tpl?: any) {
  G().active = { id: gid("w"), name, start: new Date().toISOString(), exercises: exs, ...(tpl ? { tplId: tpl.id, color: tplColor(tpl) } : {}) };
  G().screen = "home";
  saveActive(true);
  render();
}

export const gymWord = (n: string) => /\b(gym|workouts?|train(ing)?|lift(ing)?|weights)\b/i.test(n || "");
export const isGymHabit = (_h: any) => false; /* 14 Oct (Tom): auto-tick from workouts removed */
export function autoTickGym(dayKey: string) {
  const out: string[] = [];
  active().forEach((h: any) => {
    if (!isGymHabit(h)) return;
    const days = new Set(h.days || []);
    if (days.has(dayKey)) return;
    days.add(dayKey);
    persist({ ...h, days: [...days].sort() });
    out.push(h.name);
  });
  return out;
}

export function startWorkoutEdit(id: string) {
  const g = G(),
    o = g.workouts[id];
  if (!o) return;
  if (g.active && !g.active.editOf) {
    toast("Finish or discard the workout in progress first.");
    return;
  }
  const a = JSON.parse(JSON.stringify(o));
  a.editOf = id;
  a.exercises = (a.exercises || []).map((x: any) => ({ ...x, fin: true, sets: (x.sets || []).map((t: any) => ({ ...t, done: true })) }));
  g.active = a;
  S.gArmed = null;
  S.gOpen = null;
  S.gPeek = null;
  S.section = "gym";
  saveActive(true);
  render();
}

export function saveWorkoutEdit() {
  const a = G().active,
    id = a.editOf,
    o = G().workouts[id] || {};
  const w = JSON.parse(JSON.stringify(a));
  delete w.editOf;
  w.id = id;
  w.start = o.start || a.start;
  w.end = o.end || a.end;
  {
    const L = { value: a.editLen };
    delete w.editLen;
    if (+L.value > 0) w.end = new Date(new Date(w.start).getTime() + Math.min(600, +L.value) * 6e4).toISOString();
  }
  w.exercises = w.exercises
    .filter((x: any) => x.sets.some((t: any) => t.done))
    .map((x: any) => {
      const y: any = {
        ...x,
        sets: x.sets
          .filter((t: any) => t.done)
          .map((t: any) => ({
            kg: +t.kg || 0,
            reps: +t.reps || 0,
            done: true,
            ...(+t.min ? { min: +t.min } : {}),
            ...(+t.km ? { km: +t.km } : {}),
            ...(+t.sec ? { sec: +t.sec } : {}),
            ...(t.at ? { at: t.at } : {}),
          })),
      };
      delete y.fin;
      return y;
    });
  if (!w.exercises.length) {
    toast("No sets left. Use Delete if you want to remove this workout.");
    return;
  }
  const before = wList().filter((x: any) => x.id !== id),
    c = workoutCalc(w),
    prs: any[] = [];
  w.exercises.forEach((x: any) => {
    let bE = 0,
      bS: any = null,
      hk = 0;
    x.sets.forEach((t: any) => {
      const k = ld(x.name, t, w.end);
      if (t.reps <= 12 && k > 0 && e1(k, t.reps) > bE) {
        bE = e1(k, t.reps);
        bS = t;
      }
      hk = Math.max(hk, k);
    });
    const prevE = bestE1(x.name, w.start, 0),
      prevH = heaviest(x.name, w.start);
    const had = before.some((q: any) => q.end < w.start && (q.exercises || []).some((y: any) => y.name === x.name));
    const real = exSessions(x.name, w.start) >= PLACEMENT;
    if (had && bE > prevE && bS)
      prs.push({
        name: x.name,
        label: `${isBW(x.name) ? fmtSet(x.name, bS.kg, bS.reps) : fmtKg(bS.kg) + " " + KU() + " × " + bS.reps} (E1RM ${fmtKg(bE)})`,
        real: real && bE >= prevE * (1 + PR_MARGIN),
      });
    else if (had && hk > prevH) prs.push({ name: x.name, label: `heaviest ${fmtKg(hk)} ${KU()}`, real: real && hk >= prevH * (1 + PR_MARGIN) });
  });
  Object.assign(w, { xp: c.xp, xs: 1, sets: c.sets, volume: Math.round(c.vol), mult: c.mult, prs });
  w.exercises.forEach((x: any) => x.sets.forEach((t: any) => {
    delete t._xp;
    delete t._fat;
  }));
  const wasNew = a.pastNew;
  delete w.pastNew;
  persistWorkout(w);
  G().active = null;
  saveActive(true);
  S.gymSheet = null;
  S.gOpen = id;
  renderModal();
  render();
  toast(wasNew ? "Past workout added." : "Workout updated.");
}

export function removeWorkout(id: string) {
  delete G().workouts[id];
  if (S.gOpen === id) S.gOpen = null;
  render();
  saveLocal();
  toast("Workout deleted.");
}

export function wLastSetAt(w: any) {
  let t = 0;
  (w.exercises || []).forEach((x: any) =>
    (x.sets || []).forEach((s: any) => {
      if (s.done && s.at) t = Math.max(t, new Date(s.at).getTime());
    })
  );
  return t || null;
}
export function wLenSuggest(w: any) {
  const st = new Date(w.start).getTime(),
    last = wLastSetAt(w);
  if (last) return Math.max(1, Math.round((last - st) / 6e4) + 3);
  const n = (w.exercises || []).reduce((a: number, x: any) => a + (x.sets || []).filter((s: any) => s.done).length, 0);
  return Math.max(10, n * 3);
}
export function wLeftOpen(w: any) {
  const now = Date.now(),
    st = new Date(w.start).getTime(),
    last = wLastSetAt(w);
  return now - st > 3 * 36e5 || (last && now - last > 30 * 6e4);
}

export function finishWorkout() {
  const a = G().active;
  let end = new Date().toISOString();
  const lenIn = S.gymSheet && S.gymSheet.type === "finish" ? S.gymSheet.flen : null;
  if (lenIn && +lenIn > 0) end = new Date(new Date(a.start).getTime() + Math.min(600, +lenIn) * 6e4).toISOString();
  const w = JSON.parse(JSON.stringify(a));
  w.end = end;
  w.exercises = w.exercises.map((x: any) => ({
    ...x,
    sets: x.sets
      .filter((s: any) => s.done)
      .map((s: any) => ({
        kg: +s.kg || 0,
        reps: +s.reps || 0,
        done: true,
        ...(+s.min ? { min: +s.min } : {}),
        ...(+s.km ? { km: +s.km } : {}),
        ...(+s.sec ? { sec: +s.sec } : {}),
        ...(s.at ? { at: s.at } : {}),
      })),
  }));
  const before = wList();
  const c = workoutCalc(w);
  const prs: any[] = [];
  w.exercises.forEach((x: any) => {
    let bE = 0,
      bS: any = null,
      hk = 0;
    x.sets.forEach((s: any) => {
      const k = ld(x.name, s, end);
      if (s.reps <= 12 && k > 0 && e1(k, s.reps) > bE) {
        bE = e1(k, s.reps);
        bS = s;
      }
      hk = Math.max(hk, k);
    });
    const prevE = bestE1(x.name, a.start, 0),
      prevH = heaviest(x.name, a.start);
    const had = before.some((o: any) => (o.exercises || []).some((y: any) => y.name === x.name));
    const prior = exSessions(x.name, a.start),
      real = prior >= PLACEMENT;
    if (had && bE > prevE && bS)
      prs.push({
        name: x.name,
        label: `${isBW(x.name) ? fmtSet(x.name, bS.kg, bS.reps) : fmtKg(bS.kg) + " " + KU() + " × " + bS.reps} (E1RM ${fmtKg(bE)})`,
        real: real && bE >= prevE * (1 + PR_MARGIN),
      });
    else if (had && hk > prevH) prs.push({ name: x.name, label: `heaviest ${fmtKg(hk)} ${KU()}`, real: real && hk >= prevH * (1 + PR_MARGIN) });
  });
  Object.assign(w, { xp: c.xp, xs: 1, sets: c.sets, volume: Math.round(c.vol), mult: c.mult, prs });
  w.exercises.forEach((x: any) =>
    x.sets.forEach((s: any) => {
      delete s._xp;
      delete s._fat;
    })
  );
  const had = achLevels(before);
  persistWorkout(w);
  G().active = null;
  saveActive(true);
  const now = achLevels(wList()),
    badges = ACH.filter((a: any) => now[a.id] > had[a.id]).map((a: any) => ({ name: a.name, level: now[a.id], tier: ACH_TIERS[now[a.id] - 1] }));
  const ticked = autoTickGym(keyOf(new Date(end)));
  S.gDone = { w, mult: c.mult, badges, ticked };
  S.gymSheet = null;
  renderModal();
  render();
  playComplete();
}

export function syncTpl() {
  /* name kept live on S.gymSheet.name via Input onChange */
}

/** Apply a typed set-field draft (prototype document input handler for data-g). */
export function applySetField(k: string, xi: number, si: number, raw: string) {
  const g = G();
  if (!g.active) return;
  const st = g.active.exercises[xi].sets[si];
  const val = String(raw).replace(",", ".");
  st[k] =
    val === ""
      ? ""
      : k === "reps"
        ? Math.max(0, Math.round((parseFloat(val) || 0) * 2) / 2)
        : k === "kg"
          ? Math.max(0, fromU(parseFloat(val) || 0))
          : k === "sec"
            ? Math.max(0, Math.round(parseFloat(val) || 0))
            : Math.max(0, Math.round((parseFloat(val) || 0) * 100) / 100);
  if (st.auto && raw !== "") {
    st.auto = false;
    const x = g.active.exercises[xi];
    ensureTrailing(x);
  }
  saveActive();
}

export function gymAction(a: string, b: any, _ev?: any): boolean {
  const g = G(),
    xi = +b.dataset.x!,
    si = +b.dataset.s!,
    id = b.dataset.id,
    v = b.dataset.v;
  if (!a.startsWith("g-")) return false;
  if (!["g-discard", "g-del-ex", "g-tpl-del", "g-wdel"].includes(a)) S.gArmed = null;
  switch (a) {
    case "g-gtview":
      S.gtView = v;
      S.gMonth = 0;
      try {
        localStorage.setItem("upliftxp-gtview", v!);
      } catch (e) {}
      render();
      return true;
    case "g-cal-m":
      S.gMonth = Math.max(-24, Math.min(3, (S.gMonth || 0) + +v!));
      render();
      return true;
    case "g-tpl-color":
      syncTpl();
      S.gymSheet.color = v;
      renderModal();
      return true;
    case "g-plan": {
      const cur = planFor(v),
        P = G().plan || {};
      S.gymSheet = { type: "plan", d: v, pick: cur || null, weekly: !!(P.weekly && P.weekly[parse(v!).getDay()] && !(v! in (P.dates || {}))) };
      renderModal();
      return true;
    }
    case "g-plan-pick":
      S.gymSheet.pick = S.gymSheet.pick === v ? null : v;
      renderModal();
      return true;
    case "g-plan-weekly":
      S.gymSheet.weekly = !S.gymSheet.weekly;
      renderModal();
      return true;
    case "g-plan-save":
    case "g-plan-clear": {
      const k = S.gymSheet,
        P = (G().plan = JSON.parse(JSON.stringify(G().plan || { dates: {}, weekly: {} })));
      P.dates = P.dates || {};
      P.weekly = P.weekly || {};
      const dow = parse(k.d).getDay();
      if (a === "g-plan-clear") {
        if (P.weekly[dow] && !(k.d in P.dates) && k.weekly) {
          delete P.weekly[dow];
        } else if (P.weekly[dow]) P.dates[k.d] = null;
        else delete P.dates[k.d];
      } else if (k.weekly) {
        if (!k.pick) {
          delete P.weekly[dow];
        } else {
          P.weekly[dow] = { id: k.pick, from: k.d };
        }
        delete P.dates[k.d];
      } else {
        if (k.pick) P.dates[k.d] = k.pick;
        else if (P.weekly[dow]) P.dates[k.d] = null;
        else delete P.dates[k.d];
      }
      S.gymSheet = null;
      renderModal();
      persistPlan();
      return true;
    }
    case "g-cal-day":
      if (S.gymSheet) {
        S.gymSheet = null;
        renderModal();
      }
      S.gHistBack = g.screen;
      S.gOpen = v;
      {
        const w = g.workouts[v!];
        if (w) {
          const mon = monOf(parse(keyOf(new Date(w.end))));
          S.hMonth = keyOf(mon).slice(0, 7);
          S.hWeek = keyOf(mon);
        }
      }
      g.screen = "history";
      render();
      return true;
    case "g-friend":
      S.gFriend = v;
      S.frBack = false;
      g.screen = "friend";
      render();
      return true;
    case "g-peek-x":
      S.gPeek = null;
      render();
      return true;
    case "g-screen":
      if (S.gymSheet) {
        S.gymSheet = null;
        renderModal();
      }
      if (g.active) {
        S.gPeek = v === "home" || v === "start" ? null : v;
        render();
        return true;
      }
      if (v === "history") S.gHistBack = g.screen;
      g.screen = v;
      render();
      return true;
    case "g-strtoggle":
      S.strOpen = !S.strOpen;
      render();
      return true;
    case "g-chest": {
      const C = myClan();
      if (!C) return true;
      const W = clanHistData("w").find((x: any) => x.wk === v),
        ch = chestFor(W);
      if (!ch || (C.claims || {})[v!]) return true;
      setTimeout(() => {
        const C2 = myClan();
        S.profile = { ...S.profile, clanCoins: +(S.profile.clanCoins || 0) + ch.coins, clan: { ...C2, claims: { ...(C2.claims || {}), [v!]: ch.coins } } };
        persistProfile();
        render();
        toast(`${CHEST[ch.t].n} · +${coinTxt(ch.coins)}`);
      }, 650);
      return true;
    }
    case "g-chmode":
      S.chMode = v;
      render();
      return true;
    case "g-clannew":
      S.cc = null;
      g.screen = "clancreate";
      render();
      return true;
    case "g-cccol":
      ccSync();
      S.cc.color = v;
      render();
      return true;
    case "g-ccinv": {
      ccSync();
      const L = S.cc.inv,
        i = L.indexOf(v);
      if (i > -1) L.splice(i, 1);
      else {
        if (L.length + 1 >= CLAN_MAX) {
          toast(`Clans are up to ${CLAN_MAX} people`);
          return true;
        }
        L.push(v);
      }
      render();
      return true;
    }
    case "g-cccreate": {
      ccSync();
      const n = (S.cc.name || "").trim();
      if (n.length < 3) {
        toast("Give your clan a name (3+ letters)");
        return true;
      }
      S.profile = {
        ...S.profile,
        clanColor: S.cc.color,
        clan: {
          name: n,
          leader: true,
          code: n
            .toUpperCase()
            .replace(/[^A-Z]/g, "")
            .slice(0, 4)
            .padEnd(4, "X") +
            "-" +
            (100 + Math.floor(Math.random() * 900)),
          members: [],
          invited: [...S.cc.inv],
          created: keyOf(today()),
        },
      };
      S.cc = null;
      persistProfile();
      g.screen = "clan";
      render();
      toast(`${n} created${S.profile.clan.invited.length ? ` · ${S.profile.clan.invited.length} invite${S.profile.clan.invited.length === 1 ? "" : "s"} sent` : ""}`);
      return true;
    }
    case "g-clanjoin":
      S.skillSheet = { type: "clanjoin" };
      renderModal();
      return true;
    case "g-clanacc":
      S.profile = { ...S.profile, clan: { name: "Iron Pact", demo: true, leader: false, code: "IRON-482", members: [], invited: [] } };
      persistProfile();
      render();
      toast("You joined Iron Pact");
      return true;
    case "g-clandec":
      S.profile = { ...S.profile, clanInvNo: true };
      persistProfile();
      render();
      return true;
    case "g-pendacc": {
      const C = myClan();
      if (!C) return true;
      C.invited = (C.invited || []).filter((x: any) => x !== v);
      C.members = [...(C.members || []), v];
      S.profile = { ...S.profile, clan: { ...C } };
      persistProfile();
      render();
      const f = friendsList().find((x: any) => x.id === v);
      toast(`${f ? f.name : "They"} joined`);
      return true;
    }
    case "g-clanset":
      S.skillSheet = { type: "clanset", name: myClan().name, col: myClan().color || "#7B5CE0", inv: [], leave: false };
      renderModal();
      return true;
    case "g-clancol":
      S.skillSheet = { type: "clancol", c: (S.profile && S.profile.clanColor) || "#E8572A" };
      renderModal();
      return true;
    case "g-clanstat":
      S.skillSheet = { type: "clanstat", v: CLAN_STATS[(S.profile || {}).clanStat] ? (S.profile || {}).clanStat : "sessions" };
      renderModal();
      return true;
    case "g-nudge": {
      const f = friendsList().find((x: any) => x.id === v);
      toast(`Nudge sent to ${f ? f.name : "them"} 💪`);
      return true;
    }
    case "g-prfav": {
      const L = [...((S.profile && S.profile.prFav) || [])],
        i = L.indexOf(v);
      if (i < 0) L.push(v);
      else L.splice(i, 1);
      S.profile = { ...S.profile, prFav: L };
      persistProfile();
      render();
      toast(i < 0 ? "Added to favourites" : "Removed from favourites");
      return true;
    }
    case "g-strength":
      S.gStrFull = true;
      buzz(20);
      render();
      return true;
    case "g-str-close":
      S.gStrFull = false;
      render();
      return true;
    case "g-str-share": {
      const Sc = strengthScore();
      try {
        Share.share({
          title: "My UpliftXP strength",
          message: `My UpliftXP strength: ${Sc.total}/100 (${strTier(Sc.total).tier}) · Push ${Sc.area.push} · Pull ${Sc.area.pull} · Legs ${Sc.area.legs}`,
        }).catch(() => {});
      } catch (e) {}
      return true;
    }
    case "g-freestyle":
      newWorkout("Freestyle", []);
      return true;
    case "g-past":
      if (g.active) {
        toast("Finish or discard the workout in progress first.");
        return true;
      }
      S.gymSheet = { type: "past", d: keyOf(addDays(today(), -1)), t: "18:00", len: 60 };
      renderModal();
      return true;
    case "g-past-len":
      S.gymSheet.len = +v!;
      renderModal();
      return true;
    case "g-past-go": {
      const k = S.gymSheet,
        [y, mo, da] = k.d.split("-").map(Number),
        [h, mi] = (k.t || "18:00").split(":").map(Number),
        st = new Date(y, mo - 1, da, h || 0, mi || 0);
      if (st > new Date()) {
        toast("That's in the future.");
        return true;
      }
      const nid = gid("w");
      g.active = { id: nid, name: "Freestyle", start: st.toISOString(), end: new Date(+st + k.len * 6e4).toISOString(), exercises: [], editOf: nid, editLen: k.len, pastNew: true };
      S.gymSheet = null;
      renderModal();
      g.screen = "home";
      saveActive(true);
      render();
      return true;
    }
    case "g-from-tpl": {
      const t = g.templates[id!];
      newWorkout(
        t.name,
        (t.exercises || []).map((x: any) => ({ name: x.name, mult: EX_MULT[x.name] ?? 1, tpl: tSets(x), sets: tSets(x).map(() => ({ kg: "", reps: "", done: false })) })),
        t
      );
      return true;
    }
    case "g-discard":
      if (S.gArmed === "discard") {
        S.gArmed = null;
        const ed = g.active && g.active.editOf;
        g.active = null;
        saveActive(true);
        render();
        toast(ed ? "Cancelled. Nothing changed." : "Workout discarded.");
      } else {
        S.gArmed = "discard";
        render();
      }
      return true;
    case "g-add-ex":
      S.gymReturn = S.gymSheet && S.gymSheet.type === "tpl" ? S.gymSheet : null;
      S.gymSheet = { type: "picker", q: "", focus: true };
      renderModal();
      return true;
    case "g-pk-group":
      S.gymSheet.group = v === "All" ? null : v;
      renderModal();
      return true;
    case "g-kbdone":
      Keyboard.dismiss();
      return true;
    case "g-qclear":
      S.gymSheet.q = "";
      renderModal();
      return true;
    case "g-mm-open":
      S.gymSheet = { type: "muscle", m: v };
      renderModal();
      return true;
    case "g-mm-add": {
      if (!g.active) return true;
      S.gymReturn = null;
      S.gPeek = null;
      const name = v!,
        mult = EX_MULT[name] ?? 1;
      g.active.exercises.push({ name, mult, sets: [{ kg: "", reps: "", done: false }] });
      S.gymSheet = null;
      S.gNewEx = g.active.exercises.length - 1;
      renderModal();
      saveActive();
      render();
      S.gNewEx = null;
      buzz(15);
      toast(`Added ${name}.`);
      return true;
    }
    case "g-exfav": {
      const L = [...((S.profile || {}).exFav || [])],
        i = L.indexOf(v);
      if (i < 0) L.push(v);
      else L.splice(i, 1);
      S.profile = { ...S.profile, exFav: L };
      persistProfile();
      renderModal();
      return true;
    }
    case "g-pick": {
      const name = v!,
        mult = EX_MULT[name] ?? 1;
      if (S.gymReturn) {
        const t = S.gymReturn;
        t.exercises.push({ name, sets: [{ kg: "", reps: "" }] });
        S.gymSheet = t;
        S.gymReturn = null;
        renderModal();
        return true;
      }
      g.active.exercises.push({ name, mult, sets: [{ kg: "", reps: "", done: false }] });
      S.gymSheet = null;
      S.gNewEx = g.active.exercises.length - 1;
      renderModal();
      saveActive();
      render();
      S.gNewEx = null;
      buzz(15);
      return true;
    }
    case "g-add-set": {
      const x = g.active.exercises[xi];
      ensureTrailing(x);
      const last = x.sets[x.sets.length - 1];
      x.sets.push({ kg: last ? last.kg : "", reps: last ? last.reps : "", done: false, user: true });
      saveActive();
      render();
      return true;
    }
    case "g-del-set": {
      const x = g.active.exercises[xi];
      x.sets.splice(si, 1);
      ensureTrailing(x);
      saveActive();
      render();
      return true;
    }
    case "g-del-ex":
      if (S.gArmed === "ex" + xi) {
        S.gArmed = null;
        g.active.exercises.splice(xi, 1);
        saveActive();
        render();
      } else {
        S.gArmed = "ex" + xi;
        render();
      }
      return true;
    case "g-copy-set": {
      const x = g.active.exercises[xi],
        src0 = x.sets[si];
      if (!x || !src0) return true;
      const src: any = { ...src0 };
      const ph = lastSets(x.name)[si] || ((x.tpl || [])[si] && (x.tpl[si].kg !== "" || x.tpl[si].reps !== "") ? { kg: +x.tpl[si].kg || 0, reps: x.tpl[si].reps } : null);
      ["kg", "reps", "min", "km", "sec"].forEach((k) => {
        if ((src[k] === "" || src[k] == null) && ph && ph[k] != null && ph[k] !== "") src[k] = ph[k];
      });
      if (!["kg", "reps", "min", "sec"].some((k) => src[k] !== "" && src[k] != null && +src[k] > 0)) {
        toast("Nothing to copy yet. Fill in this set first.");
        return true;
      }
      let ti = x.sets.findIndex((o: any, i: number) => i > si && !o.done && !isAutoBlank(o));
      if (ti < 0) {
        x.sets.push({ kg: "", reps: "", done: false, auto: false, user: true });
        ti = x.sets.length - 1;
      }
      const t = x.sets[ti];
      ["kg", "reps", "min", "km", "sec"].forEach((k) => {
        if (src[k] !== undefined) t[k] = src[k];
      });
      t.auto = false;
      ensureTrailing(x);
      saveActive();
      render();
      return true;
    }
    case "g-done": {
      const x = g.active.exercises[xi],
        st = x.sets[si];
      st.auto = false;
      const kd = exKind(x.name);
      if (!st.done && (kd === "cardio" || kd === "hold")) {
        const prev = lastSets(x.name)[si];
        if (kd === "cardio") {
          if (!st.min && prev && prev.min) {
            st.min = prev.min;
            if (!st.km && prev.km) st.km = prev.km;
          }
          if (!(+st.min > 0)) {
            toast("Add the minutes first.");
            return true;
          }
        } else {
          if (!st.sec && prev && prev.sec) {
            st.sec = prev.sec;
            if (st.kg === "" && prev.kg) st.kg = prev.kg;
          }
          if (!(+st.sec > 0)) {
            toast("Add the seconds first.");
            return true;
          }
        }
        st.done = true;
        st.at = new Date().toISOString();
        saveActive();
        render();
        workoutCalc(g.active);
        celebrateSet(xi, si, { n: si + 1, xp: Math.round(x.sets[si]._xp || 0), fat: 1, pr: false });
        return true;
      }
      if (!st.done) {
        const tp = (x.tpl || [])[si];
        const prev = lastSets(x.name)[si] || (tp && tp.reps !== "" ? { kg: +tp.kg || 0, reps: +tp.reps } : null);
        if (st.kg === "" && prev) st.kg = prev.kg;
        if (st.reps === "" && prev) st.reps = prev.reps;
        if (!(+st.reps > 0)) {
          toast("Add the reps for this set first.");
          return true;
        }
        if (st.kg === "") st.kg = 0;
        const hist = bestE1(x.name, g.active.start, 0),
          mine = e1(+st.kg || 0, +st.reps || 0),
          others = Math.max(0, ...x.sets.filter((o: any) => o.done && o !== st).map((o: any) => e1(+o.kg || 0, +o.reps || 0)));
        st.done = true;
        st.at = new Date().toISOString();
        saveActive();
        render();
        workoutCalc(g.active);
        celebrateSet(xi, si, { n: si + 1, xp: Math.round(x.sets[si]._xp || 0), fat: x.sets[si]._fat || 1, pr: hist > 0 && +st.kg > 0 && mine > hist && mine > others });
      } else {
        st.done = false;
        saveActive();
        render();
      }
      return true;
    }
    case "g-ex-fin": {
      const x = g.active.exercises[xi],
        unt = x.sets.filter((s: any) => !s.done && !isAutoBlank(s) && setHasVal(s)).length;
      if (unt && S.gArmed !== "fin" + xi) {
        S.gArmed = "fin" + xi;
        render();
        return true;
      }
      S.gArmed = null;
      const c0 = workoutCalc(g.active),
        hist = bestE1(x.name, g.active.start, 0);
      x.sets = x.sets.filter((s: any) => s.done);
      const bs = x.sets.slice().sort((a: any, b2: any) => e1(+b2.kg || 0, +b2.reps || 0) - e1(+a.kg || 0, +a.reps || 0))[0],
        pr = !!(bs && hist > 0 && +bs.kg > 0 && e1(+bs.kg, +bs.reps) > hist);
      const kd0 = exKind(x.name),
        info = {
          name: x.name,
          vol: kd0 === "lift" ? Math.round(x.sets.reduce((aa: number, st: any) => aa + (+st.kg || 0) * (+st.reps || 0), 0)) : 0,
          xp: Math.round(c0.per[xi] || 0),
          sets: x.sets.length,
          best:
            kd0 === "cardio"
              ? `${x.sets.reduce((aa: number, t: any) => aa + (+t.min || 0), 0)} min` +
                (x.sets.some((t: any) => +t.km) ? ` · ${Math.round(x.sets.reduce((aa: number, t: any) => aa + (+t.km || 0), 0) * 100) / 100} km` : "")
              : kd0 === "hold"
                ? `best ${Math.max(0, ...x.sets.map((t: any) => +t.sec || 0))}s`
                : bs
                  ? fmtSet(x.name, bs.kg, bs.reps)
                  : "",
          pr: kd0 === "cardio" || kd0 === "hold" ? false : pr,
        };
      celebrateExercise(xi, info, () => {
        x.fin = true;
        saveActive();
        render();
      });
      return true;
    }
    case "g-ex-edit": {
      const x = g.active.exercises[xi];
      x.fin = false;
      ensureTrailing(x);
      saveActive();
      render();
      return true;
    }
    case "g-finish":
      if (g.active && g.active.editOf) {
        saveWorkoutEdit();
        return true;
      }
      S.gymSheet = { type: "finish", flen: wLeftOpen(g.active) ? wLenSuggest(g.active) : null };
      renderModal();
      return true;
    case "g-finish-yes":
      finishWorkout();
      return true;
    case "g-done-tpl":
      S.gDone.tplOpen = true;
      S.gDone.played = true;
      render();
      return true;
    case "g-done-savetpl": {
      const name = (S.gDone.tplName || "").trim() || S.gDone.w.name;
      const w = S.gDone.w;
      persistTemplate({ id: gid("t"), name, exercises: w.exercises.map((x: any) => ({ name: x.name, sets: x.sets.map((s: any) => ({ kg: s.kg, reps: s.reps })) })) });
      S.gDone.saved = name;
      S.gDone.played = true;
      render();
      return true;
    }
    case "g-done-close":
      S.gDone = null;
      g.screen = "home";
      render();
      return true;
    case "g-wedit":
      startWorkoutEdit(id!);
      return true;
    case "g-wdel":
      if (S.gArmed === "wdel" + id) {
        S.gArmed = null;
        removeWorkout(id!);
      } else {
        S.gArmed = "wdel" + id;
        render();
      }
      return true;
    case "g-hist":
      S.gOpen = S.gOpen === id ? null : id;
      render();
      return true;
    case "g-hmonth":
      S.hMonth = S.hMonth === v ? null : v;
      render();
      return true;
    case "g-hweek":
      S.hWeek = S.hWeek === v ? null : v;
      render();
      return true;
    case "g-save-tpl-from": {
      const w = g.workouts[id!],
        T = w.tplId && g.templates[w.tplId];
      S.skillSheet = { type: "tplfrom", wid: id, name: T ? T.name : w.name && w.name !== "Freestyle" ? w.name : "", mode: T ? "update" : "new", tid: T ? T.id : null };
      renderModal();
      return true;
    }
    case "g-tpl-new":
      S.gymSheet = { type: "tpl", id: null, name: "", color: COLORS[(tList().length * 5 + 3) % COLORS.length], exercises: [], focus: true };
      renderModal();
      return true;
    case "g-tpl-edit": {
      const t = g.templates[id!];
      S.gymSheet = { type: "tpl", id, name: t.name, color: tplColor(t), exercises: JSON.parse(JSON.stringify((t.exercises || []).map((x: any) => ({ name: x.name, sets: tSets(x) })))) };
      renderModal();
      return true;
    }
    case "g-tpl-addset": {
      syncTpl();
      const x = S.gymSheet.exercises[xi],
        l = x.sets[x.sets.length - 1];
      x.sets.push({ kg: l ? l.kg : "", reps: l ? l.reps : "" });
      renderModal();
      return true;
    }
    case "g-tpl-delset": {
      syncTpl();
      const x = S.gymSheet.exercises[xi];
      x.sets.splice(si, 1);
      if (!x.sets.length) x.sets.push({ kg: "", reps: "" });
      renderModal();
      return true;
    }
    case "g-sort":
      S.gSort = v;
      render();
      return true;
    case "g-exd":
      S.gEx = v;
      g.screen = "exdetail";
      render();
      return true;
    case "g-bw-add": {
      const raw = (S.gBwDraft || "").replace(",", ".");
      const kg = fromU(parseFloat(raw));
      if (!(kg > 0)) {
        toast("Enter your bodyweight in " + KU() + ".");
        return true;
      }
      const d = keyOf(today());
      g.bw = (g.bw || []).filter((e: any) => e.d !== d).concat([{ d, kg }]);
      persistBW();
      toast("Logged " + fmtKg(kg) + " " + KU() + ".");
      return true;
    }
    case "g-bw-card": {
      const raw = ((S.gBwCard && S.gBwCard[xi]) || "").replace(",", ".");
      const kg = fromU(parseFloat(raw));
      if (!(kg > 0)) {
        toast("Enter your bodyweight in " + KU() + ".");
        return true;
      }
      const d = keyOf(today());
      g.bw = (g.bw || []).filter((e: any) => e.d !== d).concat([{ d, kg }]);
      persistBW();
      toast("Bodyweight saved: " + fmtKg(kg) + " " + KU() + ".");
      return true;
    }
    case "g-bw-del":
      g.bw = (g.bw || []).filter((e: any) => e.d !== v);
      persistBW();
      return true;
    case "g-tpl-rm":
      S.gymSheet.exercises.splice(xi, 1);
      syncTpl();
      renderModal();
      return true;
    case "g-tpl-save": {
      syncTpl();
      const k = S.gymSheet;
      k.name = (k.name || "").trim();
      if (!k.name) {
        k.err = true;
        renderModal();
        return true;
      }
      persistTemplate({ id: k.id || gid("t"), name: k.name, color: k.color || GYM_COLOR, exercises: k.exercises });
      S.gymSheet = null;
      renderModal();
      toast("Template saved.");
      return true;
    }
    case "g-tpl-del":
      if (S.gArmed === "tpl" + id) {
        S.gArmed = null;
        removeTemplate(id!);
      } else {
        S.gArmed = "tpl" + id;
        render();
      }
      return true;
  }
  return false;
}

/* Re-exports used by training-grid consumers (GYM-PAGES) */
export { dayColor, tplColor, planFor, PPL, trainColor, recentTrainTemplates, fmtKgShort, GRIT, realPrs, ACH, ACH_CATS, ACH_TIERS, achVal, achLevel, achFmt, achDesc, wList, tList, tSets, wXP, GYM_COLOR, EX_LIB, EX_MULT, EX_GROUP, exMatch, CARDIO_RATE, exKind, setHasVal, fmtSetSt, fmtSet, fmtKg, fmtDur, isBW, bwOn, ld, e1, bestE1, sessionE1, memBest, lastSets, workoutCalc, wVol, isAutoBlank, ensureTrailing, pplType, PPL_OF };
