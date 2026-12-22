/* GYM-LOGIC — prototype lines 5482–5785. */
import { G, render } from "../core/state";
import { pad, keyOf, parse, addDays } from "../core/dates";
import { KU, UF } from "../core/settings";
import { saveLocal } from "../core/storage";

/* GYM-PAGES owns strengthScore / pplType (gymStats). Lazy require avoids top-level circular calls
   and lets this module compile before that file exists. */
const gymStats = (): any => require("./gymStats");

/* ================= GYM ================= */
/* XP follows the Project Bible:
   ⚠ CHANGED from the Bible (28 Sep 2026, Tom's call — "middle" version). Same shape as the Bible
   (Base × (1 + intensity bonus) × volume × multiplier) but tuned so heavy sets beat light high-rep sets:
   Set XP = 2.5 × (1 + 13 × I^6) × min(reps, 20)^0.45 × exercise multiplier   (28 Sep: bonus raised 9 → 13 so it ramps harder towards 1RM),  where I = min(weight / E1RM, 1.05)
   - The "1 +" floor means every set earns something (warm-ups included).
   - 13 × I^6 is the near-max bonus: worth up to ~14× at your 1RM, fades fast below ~85%.
   - reps^0.45 gives the rep fall-off: 12 reps ≈ 3× one rep. Reps past 20 add nothing.
   - Benchmarks at a 120 kg E1RM: 40×10 = 7 · 60×20 = 11 · 80×12 = 16 · 90×8 = 21 · 100×5 = 28 · 110×3 = 36 · 120×1 = 35 · 125×1 = 44.
   - Bodyweight moves (BW_PCT) count bodyweight × share moved + added kg. No bodyweight logged and 0 kg → I = 0.7.
   E1RM = weight × (1 + reps/30). Baseline = remembered best set (≤20 reps) from the last 14 days (memBest), rising with each ticked set.
   No E1RM on record yet → the set's own E1RM is used.
   Session XP = sum of set XP × streak multiplier, where multiplier = 1 + 0.05 × sessions this month (including this one). */
export const EX_LIB: any = {
  Chest: [
    ["Barbell Flat Bench Press", 1.0],
    ["Barbell Incline Bench Press", 1.07],
    ["Barbell Decline Bench Press", 0.98],
    ["Close-Grip Bench Press", 1.02],
    ["Dumbbell Flat Press", 1.08],
    ["Dumbbell Incline Press", 1.1],
    ["Dumbbell Decline Press", 1.05],
    ["Push-Up", 1.0],
    ["Weighted Push-Up", 1.05],
    ["Dips (Chest Bias)", 1.05],
    ["Weighted Dips", 1.1],
    ["Ring Dips", 1.12],
    ["Machine Chest Press", 0.92],
    ["Plate-Loaded Chest Press", 0.95],
    ["Smith Machine Bench Press", 0.93],
    ["Pec Deck", 0.88],
    ["Cable Chest Fly", 0.88],
    ["Incline Machine Chest Press", 0.92],
    ["Decline Machine Chest Press", 0.92],
    ["Converging Chest Press", 0.92],
    ["Wide Chest Press Machine", 0.92],
    ["Iso-Lateral Chest Press", 0.95],
    ["Iso-Lateral Incline Press", 0.95],
    ["Iso-Lateral Decline Press", 0.95],
    ["Plate-Loaded Incline Press", 0.95],
    ["Smith Machine Incline Press", 0.93],
    ["Smith Machine Decline Press", 0.93],
    ["Cable Chest Press", 0.9],
    ["Cable Crossover", 0.88],
    ["Low-to-High Cable Fly", 0.88],
    ["High-to-Low Cable Fly", 0.88],
    ["Single-Arm Cable Fly", 0.9],
    ["Multi Flight (Chest Fly)", 0.88],
    ["Seated Chest Fly Machine", 0.88],
    ["Dumbbell Fly", 0.9],
    ["Incline Dumbbell Fly", 0.9],
    ["Barbell Floor Press", 1.0],
    ["Dumbbell Floor Press", 1.05],
    ["Svend Press", 0.9],
    ["Landmine Squeeze Press", 1.0],
    ["Incline Push-Up", 1.0],
    ["Decline Push-Up", 1.03],
    ["Deficit Push-Up", 1.03],
    ["Archer Push-Up", 1.08],
    ["Clap Push-Up", 1.05],
  ],
  Shoulders: [
    ["Barbell Overhead Press (Standing)", 1.05],
    ["Barbell Overhead Press (Seated)", 1.03],
    ["Push Press", 1.08],
    ["Dumbbell Shoulder Press (Seated)", 1.1],
    ["Dumbbell Shoulder Press (Standing)", 1.12],
    ["Arnold Press", 1.1],
    ["Single-Arm Dumbbell Press", 1.12],
    ["Single-Arm Landmine Press", 1.1],
    ["Pike Push-Up", 1.08],
    ["Handstand Push-Up (Wall)", 1.15],
    ["Strict Handstand Push-Up", 1.18],
    ["Dumbbell Lateral Raise", 0.85],
    ["Cable Lateral Raise", 0.88],
    ["Front Raise", 0.85],
    ["Rear Delt Machine", 0.88],
    ["Machine Shoulder Press", 0.9],
    ["Smith Machine OHP", 0.92],
    ["Multi Flight (Rear Delt)", 0.88],
    ["Multi Flight (Lateral Raise)", 0.88],
    ["Multi Flight (Front Raise)", 0.88],
    ["Lateral Raise Machine", 0.88],
    ["Reverse Pec Deck", 0.88],
    ["Face Pull", 0.9],
    ["Cable Rear Delt Fly", 0.88],
    ["Bent-Over Dumbbell Rear Delt Fly", 0.9],
    ["Seated Dumbbell Lateral Raise", 0.85],
    ["Lean-Away Lateral Raise", 0.88],
    ["Plate Front Raise", 0.85],
    ["Cable Front Raise", 0.88],
    ["Cable Y-Raise", 0.88],
    ["Barbell Upright Row", 0.95],
    ["Dumbbell Upright Row", 0.95],
    ["Behind-the-Neck Press", 1.05],
    ["Z Press", 1.1],
    ["Landmine Press (Two-Hand)", 1.05],
    ["Plate-Loaded Shoulder Press", 0.93],
    ["Iso-Lateral Shoulder Press", 0.93],
    ["Kettlebell Overhead Press", 1.1],
    ["Bradford Press", 1.05],
    ["Cuban Press", 0.9],
    ["Cable Shoulder Press", 0.9],
    ["Handstand Hold", 1.0],
  ],
  Triceps: [
    ["Weighted Dips (Triceps Bias)", 1.1],
    ["Skull Crushers (EZ Bar)", 0.9],
    ["Dumbbell Skull Crushers", 0.92],
    ["Overhead Dumbbell Extension", 0.9],
    ["Single-Arm Overhead Extension", 0.95],
    ["Triceps Pushdown", 0.88],
    ["Rope Pushdown", 0.88],
    ["Straight Bar Pushdown", 0.88],
    ["Overhead Cable Extension", 0.9],
    ["Machine Dip", 0.92],
    ["Triceps Extension Machine", 0.9],
    ["Cable Kickback", 0.88],
    ["Dumbbell Kickback", 0.9],
    ["JM Press", 1.0],
    ["Tate Press", 0.95],
    ["Single-Arm Cable Pushdown", 0.88],
    ["Reverse-Grip Pushdown", 0.88],
    ["EZ Bar Overhead Extension", 0.9],
    ["Cross-Body Cable Extension", 0.88],
    ["Smith Machine Close-Grip Bench", 0.93],
    ["Seated Dip Machine", 0.92],
    ["Barbell Skull Crushers", 0.9],
    ["Bench Dips", 0.95],
    ["Diamond Push-Up", 1.03],
    ["Assisted Dip", 1.0],
  ],
  Back: [
    ["Conventional Deadlift", 1.05],
    ["Sumo Deadlift", 1.03],
    ["Barbell Bent Over Row", 1.05],
    ["Pendlay Row", 1.07],
    ["T-Bar Row", 1.03],
    ["Pull-Up", 1.05],
    ["Chin-Up", 1.05],
    ["Neutral Grip Pull-Up", 1.07],
    ["Weighted Pull-Up", 1.12],
    ["Weighted Chin-Up", 1.12],
    ["Chest-to-Bar Pull-Up", 1.1],
    ["Muscle-Up", 1.18],
    ["Single Arm Dumbbell Row", 1.1],
    ["Chest Supported Dumbbell Row", 1.03],
    ["Incline Bench Dumbbell Row", 1.05],
    ["Renegade Row", 1.15],
    ["Seated Cable Row", 0.95],
    ["Close Grip Cable Row", 0.95],
    ["Wide Grip Cable Row", 0.95],
    ["Plate Loaded Row", 0.97],
    ["Machine Row", 0.92],
    ["Chest Supported Machine Row", 0.93],
    ["Straight Arm Pulldown", 0.9],
    ["Lat Prayer", 0.9],
    ["Cable Pullover", 0.9],
    ["Lat Pulldown", 0.95],
    ["Wide Grip Lat Pulldown", 0.95],
    ["Close Grip Lat Pulldown", 0.97],
    ["Single Arm Lat Pulldown", 1.02],
    ["Barbell Shrug", 1.0],
    ["Dumbbell Shrug", 1.05],
    ["Behind-The-Back Barbell Shrug", 1.08],
    ["Farmer's Carry", 1.1],
    ["Overhead Carry", 1.08],
    ["Machine Shrug", 0.92],
    ["Cable Upright Row", 0.95],
    ["Rack Pull", 1.0],
    ["Deficit Deadlift", 1.08],
    ["Trap Bar Deadlift", 1.03],
    ["Snatch-Grip Deadlift", 1.08],
    ["Seal Row", 1.03],
    ["Yates Row", 1.03],
    ["Meadows Row", 1.08],
    ["Kroc Row", 1.1],
    ["Landmine Row", 1.03],
    ["Chest Supported T-Bar Row", 0.97],
    ["Iso-Lateral Row", 0.95],
    ["Iso-Lateral High Row", 0.95],
    ["Iso-Lateral Low Row", 0.95],
    ["Iso-Lateral Pulldown", 0.95],
    ["Neutral Grip Lat Pulldown", 0.95],
    ["Reverse Grip Lat Pulldown", 0.95],
    ["Machine Lat Pulldown", 0.93],
    ["Machine Pullover", 0.92],
    ["Dumbbell Pullover", 0.95],
    ["Single-Arm Cable Row", 0.95],
    ["Rope Straight-Arm Pulldown", 0.9],
    ["Smith Machine Row", 0.93],
    ["Trap Bar Shrug", 1.0],
    ["Smith Machine Shrug", 0.92],
    ["Reverse Hyper", 0.95],
    ["Wide Grip Pull-Up", 1.08],
    ["Inverted Row", 1.0],
    ["Back Extension", 1.0],
    ["Dead Hang", 1.0],
    ["Superman Hold", 1.0],
    ["Farmer's Hold", 1.0],
    ["Assisted Pull-Up", 1.0],
    ["Assisted Chin-Up", 1.0],
  ],
  Biceps: [
    ["Barbell Curl", 1.0],
    ["EZ Bar Curl", 1.0],
    ["Dumbbell Curl", 1.02],
    ["Alternating Dumbbell Curl", 1.05],
    ["Incline Dumbbell Curl", 1.08],
    ["Spider Curl", 1.05],
    ["Drag Curl", 1.03],
    ["Zottman Curl", 1.07],
    ["Preacher Curl (EZ Bar)", 0.95],
    ["Machine Preacher Curl", 0.92],
    ["Cable Curl", 0.92],
    ["Rope Cable Curl", 0.92],
    ["Bayesian Cable Curl", 0.95],
    ["Ring Chin-Up", 1.15],
    ["Hammer Curl", 1.02],
    ["Cross-Body Hammer Curl", 1.02],
    ["Rope Hammer Curl", 0.92],
    ["Concentration Curl", 1.0],
    ["Dumbbell Preacher Curl", 0.95],
    ["Cable Preacher Curl", 0.92],
    ["Bicep Curl Machine", 0.9],
    ["Reverse Curl (EZ Bar)", 0.95],
    ["High Cable Curl", 0.9],
    ["21s", 1.0],
    ["Wrist Curl", 0.9],
    ["Reverse Wrist Curl", 0.9],
  ],
  Legs: [
    ["Back Squat", 1.0],
    ["Front Squat", 1.05],
    ["Hack Squat (Barbell)", 0.98],
    ["Romanian Deadlift", 1.03],
    ["Goblet Squat", 1.05],
    ["Bulgarian Split Squat", 1.1],
    ["Dumbbell Step-Up", 1.08],
    ["Dumbbell Romanian Deadlift", 1.03],
    ["Single-Leg Romanian Deadlift", 1.12],
    ["Bodyweight Squat", 0.95],
    ["Jump Squat", 1.0],
    ["Pistol Squat", 1.15],
    ["Leg Press", 0.95],
    ["Smith Machine Squat", 0.92],
    ["Hack Machine Squat", 0.93],
    ["Seated Leg Curl", 0.88],
    ["Lying Leg Curl", 0.88],
    ["Leg Extension", 0.88],
    ["Single-Leg Press", 1.05],
    ["Walking Lunge (Weighted)", 1.1],
    ["Hip Thrust", 1.05],
    ["Single-Leg Hip Thrust", 1.1],
    ["Glute Ham Raise", 1.12],
    ["Good Morning", 1.03],
    ["Standing Calf Raise", 1.05],
    ["Seated Calf Raise", 0.92],
    ["Pendulum Squat", 0.93],
    ["Belt Squat", 0.95],
    ["V-Squat Machine", 0.93],
    ["Horizontal Leg Press", 0.92],
    ["Vertical Leg Press", 0.93],
    ["Box Squat", 1.0],
    ["Pause Squat", 1.05],
    ["Safety Bar Squat", 1.0],
    ["Zercher Squat", 1.05],
    ["Overhead Squat", 1.12],
    ["Smith Machine Split Squat", 0.95],
    ["Smith Machine Lunge", 0.95],
    ["Barbell Lunge", 1.08],
    ["Dumbbell Lunge", 1.08],
    ["Reverse Lunge", 1.08],
    ["Lateral Lunge", 1.08],
    ["Barbell Step-Up", 1.08],
    ["Stiff-Leg Deadlift", 1.03],
    ["Standing Leg Curl", 0.88],
    ["Single-Leg Leg Extension", 0.9],
    ["Hip Abduction Machine", 0.88],
    ["Hip Adduction Machine", 0.88],
    ["Glute Kickback Machine", 0.88],
    ["Cable Glute Kickback", 0.88],
    ["Cable Pull-Through", 0.95],
    ["Barbell Glute Bridge", 1.02],
    ["Hip Thrust Machine", 0.93],
    ["Smith Machine Hip Thrust", 0.93],
    ["Leg Press Calf Raise", 0.92],
    ["Smith Machine Calf Raise", 0.95],
    ["Donkey Calf Raise", 0.95],
    ["Tibialis Raise", 0.9],
    ["Kettlebell Swing", 1.05],
    ["Power Clean", 1.15],
    ["Hang Clean", 1.12],
    ["Clean and Jerk", 1.18],
    ["Snatch", 1.2],
    ["Sissy Squat", 1.05],
    ["Nordic Hamstring Curl", 1.12],
    ["Single-Leg Calf Raise", 1.0],
    ["Wall Sit", 1.0],
    ["Glute Bridge Hold", 1.0],
  ],
  Core: [
    ["Sit-Up", 1.1],
    ["Crunch", 1.05],
    ["Hanging Leg Raise", 1.2],
    ["Ab Wheel Rollout", 1.2],
    ["Russian Twist", 1.05],
    ["Cable Crunch", 1.1],
    ["Weighted Sit-Up", 1.15],
    ["Ab Crunch Machine", 1.05],
    ["Torso Rotation Machine", 1.05],
    ["Cable Woodchopper", 1.05],
    ["Pallof Press", 1.05],
    ["Dumbbell Side Bend", 1.05],
    ["Landmine Rotation", 1.08],
    ["Decline Sit-Up", 1.12],
    ["Hanging Knee Raise", 1.1],
    ["Captain's Chair Leg Raise", 1.12],
    ["Toes-to-Bar", 1.2],
    ["Dragon Flag", 1.2],
    ["V-Up", 1.1],
    ["Bicycle Crunch", 1.05],
    ["Lying Leg Raise", 1.08],
    ["Plank", 1.0],
    ["Side Plank", 1.0],
    ["Hollow Body Hold", 1.0],
    ["L-Sit", 1.0],
    ["Copenhagen Plank", 1.0],
  ],
  Cardio: [
    ["Treadmill Run", 1.0],
    ["Outdoor Run", 1.0],
    ["Treadmill Incline Walk", 1.0],
    ["Walk", 1.0],
    ["Hiking", 1.0],
    ["Stationary Bike", 1.0],
    ["Spin Bike", 1.0],
    ["Recumbent Bike", 1.0],
    ["Cycling (Outdoor)", 1.0],
    ["Assault Bike", 1.0],
    ["Rowing Machine", 1.0],
    ["Ski Erg", 1.0],
    ["Stair Climber", 1.0],
    ["Elliptical", 1.0],
    ["Arc Trainer", 1.0],
    ["VersaClimber", 1.0],
    ["Swimming", 1.0],
    ["Jump Rope", 1.0],
    ["Battle Ropes", 1.0],
    ["Sled Push", 1.0],
    ["Sled Pull", 1.0],
  ],
};
/* Exercise search (19 Oct, Tom): every word must match, and common gym names/abbreviations are understood. */
export const EX_ALIAS: any = {
  "hammer strength": "iso-lateral",
  hammerstrength: "iso-lateral",
  multiflight: "multi flight",
  "multi-flight": "multi flight",
  hyperextension: "back extension",
  hyper: "back extension",
  rdl: "romanian",
  sldl: "stiff-leg",
  ohp: "overhead press",
  db: "dumbbell",
  bb: "barbell",
  kb: "kettlebell",
  ez: "ez bar",
  bench: "bench",
  "pec fly": "fly",
  "chest fly": "fly",
  abductor: "abduction",
  adductor: "adduction",
  tricep: "triceps",
  bicep: "bicep",
  "lat pull": "pulldown",
  "pull down": "pulldown",
  "pull up": "pull-up",
  "chin up": "chin-up",
  "push up": "push-up",
  "sit up": "sit-up",
  "rear delt": "rear delt",
  calf: "calf",
  glute: "glute",
  skullcrusher: "skull crusher",
};
export function exMatch(n: any, q: any) {
  let t = q.toLowerCase();
  Object.entries(EX_ALIAS).forEach(([k, v]: any) => {
    t = t.replace(new RegExp("\\b" + k.replace(/[-]/g, "\\-") + "\\b", "g"), v);
  });
  const h = n.toLowerCase().replace(/[()]/g, "");
  return h.includes(t) || t.split(/\s+/).filter(Boolean).every((w: any) => h.includes(w.replace(/s$/, "")));
}
/* ===== Exercise kinds (19 Oct, Tom) =====
   lift (default): kg × reps.  cardio: minutes (+ optional km), XP per minute by machine.  hold: seconds (+ optional added kg), XP per second.
   assist: assisted machines, the kg box is the ASSIST weight, so the real load is bodyweight − assist (less assist = heavier = PR).
   Cardio/hold sets store st.min / st.km / st.sec (never kg/reps), so they never touch volume, E1RM, PRs or strength score. */
export const CARDIO_RATE: any = {
  "Treadmill Run": 4,
  "Outdoor Run": 4,
  "Treadmill Incline Walk": 2.5,
  Walk: 1.5,
  Hiking: 2,
  "Stationary Bike": 3,
  "Spin Bike": 3.5,
  "Recumbent Bike": 2.5,
  "Cycling (Outdoor)": 3,
  "Assault Bike": 5,
  "Rowing Machine": 4.5,
  "Ski Erg": 4.5,
  "Stair Climber": 4.5,
  Elliptical: 3,
  "Arc Trainer": 3.5,
  VersaClimber: 5,
  Swimming: 4,
  "Jump Rope": 5,
  "Battle Ropes": 5,
  "Sled Push": 5,
  "Sled Pull": 4.5,
};
export const HOLD_RATE: any = {
  Plank: 0.25,
  "Side Plank": 0.25,
  "Hollow Body Hold": 0.3,
  "L-Sit": 0.5,
  "Copenhagen Plank": 0.35,
  "Wall Sit": 0.25,
  "Glute Bridge Hold": 0.2,
  "Dead Hang": 0.25,
  "Superman Hold": 0.2,
  "Handstand Hold": 0.4,
  "Farmer's Hold": 0.25,
};
export const ASSISTED = new Set(["Assisted Pull-Up", "Assisted Chin-Up", "Assisted Dip"]);
export const CARDIO_CAP_MIN = 120,
  HOLD_CAP_SEC = 300;
export const exKind = (n: any) => (n in CARDIO_RATE ? "cardio" : n in HOLD_RATE ? "hold" : ASSISTED.has(n) ? "assist" : "lift");
export const setHasVal = (st: any) => (st.kg !== "" && st.kg != null) || (st.reps !== "" && st.reps != null) || !!st.min || !!st.km || !!st.sec;
export function fmtSetSt(name: any, st: any, sep?: any) {
  const k = exKind(name);
  if (k === "cardio") return [st.min ? `${+st.min} min` : "", st.km ? `${+st.km} km` : ""].filter(Boolean).join(" · ") || "–";
  if (k === "hold") return `${+st.sec || 0}s${+st.kg ? ` +${fmtKg(+st.kg)} ${KU()}` : ""}`;
  return fmtSet(name, st.kg, st.reps, sep);
}
export function cardioXP(name: any, st: any) {
  return Math.min(CARDIO_CAP_MIN, +st.min || 0) * (CARDIO_RATE[name] || 3);
}
export function holdXP(name: any, st: any, iso?: any) {
  const bw = bwOn(iso),
    add = +st.kg || 0;
  return Math.min(HOLD_CAP_SEC, +st.sec || 0) * (HOLD_RATE[name] || 0.25) * (1 + Math.min(0.5, bw > 0 ? add / bw : 0));
}
export const EX_MULT: any = {},
  EX_GROUP: any = {};
Object.entries(EX_LIB).forEach(([g, l]: any) =>
  l.forEach(([n, m]: any) => {
    if (!(n in EX_MULT)) {
      EX_MULT[n] = m;
      EX_GROUP[n] = g;
    }
  }),
);
export let GYM_COLOR = "#D85A30";
export const wList = (): any[] => Object.values(G().workouts).sort((a: any, b: any) => (b.end || "").localeCompare(a.end || ""));
export const tSets = (x: any) => (Array.isArray(x.sets) ? x.sets : Array.from({ length: Math.max(1, x.sets || 1) }, () => ({ kg: "", reps: "" })));
export const tList = (): any[] => Object.values(G().templates).sort((a: any, b: any) => (a.name || "").localeCompare(b.name || ""));
export const e1 = (kg: any, r: any) => kg * (1 + r / 30);
/* Bodyweight moves (7 Oct): the load is your bodyweight × the share of it you actually move, plus anything you add
   (belt, vest, dumbbell). The kg box on these exercises means "added kg". Bodyweight = latest log on or before that day. */
export const BW_PCT: any = {
  "Assisted Pull-Up": 1,
  "Assisted Chin-Up": 1,
  "Assisted Dip": 0.95,
  "Incline Push-Up": 0.5,
  "Decline Push-Up": 0.75,
  "Deficit Push-Up": 0.65,
  "Archer Push-Up": 0.8,
  "Clap Push-Up": 0.65,
  "Bench Dips": 0.6,
  "Diamond Push-Up": 0.65,
  "Wide Grip Pull-Up": 1,
  "Inverted Row": 0.6,
  "Back Extension": 0.5,
  "Sissy Squat": 0.5,
  "Nordic Hamstring Curl": 0.5,
  "Single-Leg Calf Raise": 0.9,
  "Decline Sit-Up": 0.45,
  "Hanging Knee Raise": 0.25,
  "Captain's Chair Leg Raise": 0.3,
  "Toes-to-Bar": 0.4,
  "Dragon Flag": 0.6,
  "V-Up": 0.35,
  "Bicycle Crunch": 0.3,
  "Lying Leg Raise": 0.3,
  "Pull-Up": 1,
  "Chin-Up": 1,
  "Neutral Grip Pull-Up": 1,
  "Weighted Pull-Up": 1,
  "Weighted Chin-Up": 1,
  "Chest-to-Bar Pull-Up": 1,
  "Muscle-Up": 1,
  "Ring Chin-Up": 1,
  "Dips (Chest Bias)": 0.95,
  "Weighted Dips": 0.95,
  "Ring Dips": 0.95,
  "Weighted Dips (Triceps Bias)": 0.95,
  "Push-Up": 0.65,
  "Weighted Push-Up": 0.65,
  "Pike Push-Up": 0.7,
  "Handstand Push-Up (Wall)": 0.9,
  "Strict Handstand Push-Up": 0.95,
  "Bodyweight Squat": 0.85,
  "Jump Squat": 0.85,
  "Pistol Squat": 0.85,
  "Glute Ham Raise": 0.5,
  "Sit-Up": 0.4,
  Crunch: 0.3,
  "Hanging Leg Raise": 0.35,
  "Ab Wheel Rollout": 0.5,
  "Russian Twist": 0.3,
  "Weighted Sit-Up": 0.4,
};
/* Bodyweight XP balance (12 Oct, Tom): bodyweight moves earn less than loaded lifts, so push-ups ≠ bench and an easy sit-up
   isn't worth a heavy set. Set XP × (0.3 + 0.7 × share of bodyweight moved), plus added weight ÷ bodyweight, capped at ×1.
   Hard moves stay full: pull-up/muscle-up ×1 · dip ×0.97 · HSPU ×0.93–0.97. Light moves drop: push-up ×0.76 · sit-up ×0.58 · crunch ×0.51. */
/* Core boost (12 Oct, Tom): core moves keep at least ×0.85 of the bodyweight factor, and Core multipliers are raised to 1.05–1.2. */
export function bwXpF(name: any, st: any, iso?: any) {
  const p = BW_PCT[name];
  if (!p) return 1;
  if (ASSISTED.has(name)) {
    const bw = bwOn(iso);
    return bw > 0 ? Math.max(0.4, 1 - 0.6 * (+st.kg || 0) / bw) : 0.7;
  }
  const bw = bwOn(iso),
    add = +st.kg || 0;
  const f = Math.min(1, 0.3 + 0.7 * p + (bw > 0 ? add / bw : 0));
  return EX_GROUP[name] === "Core" ? Math.max(0.85, f) : f;
}
export const isBW = (n: any) => n in BW_PCT;
export function bwOn(iso?: any) {
  const L = (G().bw || []).slice().sort((a: any, b: any) => a.d.localeCompare(b.d));
  if (!L.length) return 0;
  const d = (iso || new Date().toISOString()).slice(0, 10);
  let v = L[0].kg;
  L.forEach((e: any) => {
    if (e.d <= d) v = e.kg;
  });
  return +v || 0;
}
export function ld(name: any, st: any, iso?: any) {
  const kg = +st.kg || 0,
    p = BW_PCT[name];
  const kd = exKind(name);
  if (kd === "cardio" || kd === "hold") return 0;
  if (kd === "assist") return Math.max(0, bwOn(iso) * p - kg);
  if (!p) return kg;
  return kg + bwOn(iso) * p;
}
/* Total kg lifted for a workout, always worked out from its sets so bodyweight moves count (7 Oct). */
export function wVol(w: any) {
  return (w.exercises || []).reduce(
    (b: any, x: any) => b + (x.sets || []).reduce((c: any, st: any) => c + (st.done !== false ? ld(x.name, st, w.end) * (+st.reps || 0) : 0), 0),
    0,
  );
}
export function fmtSet(name: any, kg: any, reps: any, sep?: any) {
  const k = +kg || 0;
  if (ASSISTED.has(name)) return (k ? "BW−" + fmtKg(k) : "BW") + (sep || " × ") + reps;
  return (isBW(name) ? (k ? "BW+" + fmtKg(k) : "BW") : fmtKg(k)) + (sep || " × ") + reps;
}
export function bestE1(name: any, beforeISO: any, days?: any) {
  let best = 0;
  const lim = days ? new Date(new Date(beforeISO).getTime() - days * 864e5).toISOString() : "";
  wList().forEach((w: any) => {
    if (w.end >= beforeISO || (lim && w.end < lim)) return;
    (w.exercises || []).forEach((x: any) => {
      if (x.name !== name) return;
      (x.sets || []).forEach((st: any) => {
        const k = ld(name, st, w.end);
        if (st.done && st.reps > 0 && st.reps <= 12 && k > 0) best = Math.max(best, e1(k, st.reps));
      });
    });
  });
  return best;
}
/* Baseline for intensity: your best E1RM on this exercise in the 30 days before this workout.
   No history yet → the best set in THIS workout sets the baseline (sets ≤12 reps preferred), so heavier sets still earn more on day one. */
export function sessionE1(x: any, at: any) {
  let b = 0,
    any = 0;
  (x.sets || []).forEach((st: any) => {
    const kg = ld(x.name, st, at),
      r = +st.reps || 0;
    if (!st.done || kg <= 0 || r <= 0) return;
    const v = e1(kg, r);
    any = Math.max(any, v);
    if (r <= 12) b = Math.max(b, v);
  });
  return b || any;
}
/* Remembered best set (7 Oct, Tom): each exercise remembers its best set (highest E1RM, up to 20 reps) from the last
   14 days. Matching or beating it refreshes the 14 days; if you stop doing the exercise it drops out and the baseline
   falls back to whatever you've done since (or this session's sets). */
export const MEM_DAYS = 14;
export function memBest(name: any, beforeISO: any) {
  const lim = new Date(new Date(beforeISO).getTime() - MEM_DAYS * 864e5).toISOString();
  let b: any = null;
  wList().forEach((w: any) => {
    if (!w.end || w.end >= beforeISO || w.end < lim) return;
    (w.exercises || []).forEach((x: any) => {
      if (x.name !== name) return;
      (x.sets || []).forEach((st: any) => {
        const k = ld(name, st, w.end),
          r = +st.reps || 0;
        if (!st.done || k <= 0 || r <= 0 || r > 20) return;
        const v = e1(k, r);
        if (!b || v > b.e1 + 0.01) b = { e1: v, kg: st.kg, reps: r, at: w.end };
      });
    });
  });
  return b;
}
export function xBase(x: any, at: any) {
  const m = memBest(x.name, at);
  return (m && m.e1) || sessionE1(x, at);
}
export function heaviest(name: any, beforeISO?: any) {
  let best = 0;
  wList().forEach((w: any) => {
    if (beforeISO && w.end >= beforeISO) return;
    (w.exercises || []).forEach((x: any) => {
      if (x.name === name)
        (x.sets || []).forEach((st: any) => {
          const k = ld(name, st, w.end);
          if (st.done && k > best) best = k;
        });
    });
  });
  return best;
}
/* Fatigue bonus: every working set you've already done on this exercise (≥60% of your E1RM) makes the next set worth +10% more, up to +40%. Warm-ups don't build it. */
export const FATIGUE = { step: 0.1, cap: 0.4, working: 0.6 };
export function setXP(kg: any, reps: any, mult: any, base?: any) {
  if (!reps || reps <= 0) return 0;
  const own = e1(kg, reps),
    b = base || own;
  const I = kg <= 0 ? 0.7 : b > 0 ? Math.min(kg / b, 1.05) : 0;
  return 2.5 * (1 + 13 * Math.pow(I, 6)) * Math.pow(Math.min(reps, 20), 0.45) * mult;
} /* see formula notes above */
/* Workouts saved before the ÷10 rebalance hold 10× XP; new ones are marked xs:1. */
export const wXP = (w: any) => (w.xs === 1 ? w.xp || 0 : Math.round((w.xp || 0) / 10));
export function sessionsThisMonth(iso: any) {
  const d = new Date(iso),
    k = d.getFullYear() + "-" + pad(d.getMonth() + 1);
  return wList().filter((w: any) => (w.end || "").slice(0, 7) === k && w.end < iso).length;
}
export function streakMult(iso: any) {
  return 1 + 0.05 * (sessionsThisMonth(iso) + 1);
}
export function lastSets(name: any) {
  for (const w of wList()) {
    const x = (w.exercises || []).find((x: any) => x.name === name);
    if (x) {
      const d = (x.sets || []).filter((s: any) => s.done);
      if (d.length) return d;
    }
  }
  return [];
}
export function workoutCalc(w: any) {
  const at = w.start;
  let raw = 0,
    sets = 0,
    vol = 0;
  const per: any[] = [];
  /* Running E1RM (7 Oct): the baseline starts at your 30-day best and RISES with every set you tick. A set can never be
     measured against a baseline lower than its own E1RM, so beating an old/light baseline no longer pays the near-max bonus. */
  (w.exercises || []).forEach((x: any) => {
    const mb = memBest(x.name, at);
    let base = mb ? mb.e1 : 0;
    const mult = x.mult || 1;
    let xx = 0;
    let work = 0;
    const kd = exKind(x.name);
    (x.sets || []).forEach((st: any) => {
      if (!st.done) return;
      if (kd === "cardio" || kd === "hold") {
        const v = (kd === "cardio" ? cardioXP(x.name, st) : holdXP(x.name, st, w.end || at)) * mult;
        st._fat = 1;
        st._xp = v;
        xx += v;
        raw += v;
        sets++;
        return;
      }
      const kg = ld(x.name, st, w.end || at),
        rp = +st.reps || 0;
      if (kg > 0 && rp > 0) base = Math.max(base, e1(kg, rp));
      const I = kg <= 0 ? 0.7 : base > 0 ? kg / base : 1;
      const fat = 1 + Math.min(FATIGUE.cap, FATIGUE.step * work);
      if (rp > 0 && I >= FATIGUE.working) work++;
      st._fat = fat;
      const v = setXP(kg, rp, mult, base) * fat * bwXpF(x.name, st, w.end || at);
      st._xp = v;
      xx += v;
      raw += v;
      sets++;
      vol += kg * (+st.reps || 0);
    });
    per.push(xx);
  });
  const m = streakMult(w.end || new Date().toISOString());
  return { raw, sets, vol, mult: m, xp: Math.round(raw * m), per };
}
export function fmtDur(ms: any) {
  const m = Math.max(0, Math.round(ms / 60000));
  return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + pad(m % 60) + "m";
}
export function fmtKg(v: any) {
  return (Math.round(v * UF() * 10) / 10).toLocaleString("en-GB");
}

/* badges: worked out from history, never stored */
export const PLACEMENT = 3,
  PR_MARGIN = 0.02;
/* how many finished workouts included this exercise before the given time */
export function exSessions(name: any, beforeISO?: any) {
  return wList().filter(
    (w: any) =>
      w.end &&
      (!beforeISO || w.end < beforeISO) &&
      (w.exercises || []).some((x: any) => x.name === name && (x.sets || []).some((s: any) => s.done !== false)),
  ).length;
}
/* PRs that count for badges and Gold (older saved PRs without the flag still count) */
export const realPrs = (w: any) => (w.prs || []).filter((p: any) => p.real !== false).length;
export const BADGES: any[] = [
  {
    id: "first",
    cat: "Milestones",
    name: "First Rep",
    desc: "Finish your first workout",
    icon: "dumbbell",
    tier: "bronze",
    shape: "shield",
    prog: (ws: any) => [ws.length, 1],
    test: (ws: any) => ws.length >= 1,
  },
  {
    id: "five",
    cat: "Milestones",
    name: "Regular",
    desc: "Finish 5 workouts",
    icon: "flame",
    tier: "silver",
    shape: "hex",
    prog: (ws: any) => [ws.length, 5],
    test: (ws: any) => ws.length >= 5,
  },
  {
    id: "ten",
    cat: "Milestones",
    name: "Committed",
    desc: "Finish 10 workouts",
    icon: "target",
    tier: "gold",
    shape: "oct",
    prog: (ws: any) => [ws.length, 10],
    test: (ws: any) => ws.length >= 10,
  },
  {
    id: "twentyfive",
    cat: "Milestones",
    name: "Iron Habit",
    desc: "Finish 25 workouts",
    icon: "trophy",
    tier: "diamond",
    shape: "star",
    prog: (ws: any) => [ws.length, 25],
    test: (ws: any) => ws.length >= 25,
  },
  {
    id: "pr1",
    cat: "PRs",
    name: "PR Hunter",
    desc: "Set your first PR",
    icon: "zap",
    tier: "bronze",
    shape: "diamond",
    prog: (ws: any) => [ws.reduce((a: any, w: any) => a + realPrs(w), 0), 1],
    test: (ws: any) => ws.some((w: any) => realPrs(w)),
  },
  {
    id: "pr10",
    cat: "PRs",
    name: "PR Machine",
    desc: "Set 10 PRs",
    icon: "sparkles",
    tier: "gold",
    shape: "cog",
    prog: (ws: any) => [ws.reduce((a: any, w: any) => a + realPrs(w), 0), 10],
    test: (ws: any) => ws.reduce((a: any, w: any) => a + realPrs(w), 0) >= 10,
  },
  {
    id: "ton",
    cat: "Volume",
    name: "Ton Up",
    desc: "Lift 1,000 kg of volume in one workout",
    icon: "chevron-up",
    tier: "silver",
    shape: "shield",
    prog: (ws: any) => [Math.max(0, ...ws.map((w: any) => wVol(w))), 1000],
    test: (ws: any) => ws.some((w: any) => wVol(w) >= 1000),
  },
  {
    id: "tenk",
    cat: "Volume",
    name: "Heavy Day",
    desc: "Lift 10,000 kg of volume in one workout",
    icon: "hammer",
    tier: "gold",
    shape: "hex",
    prog: (ws: any) => [Math.max(0, ...ws.map((w: any) => wVol(w))), 10000],
    test: (ws: any) => ws.some((w: any) => wVol(w) >= 10000),
  },
  {
    id: "month10",
    cat: "Consistency",
    name: "Double Digits",
    desc: "Finish 10 workouts in one month",
    icon: "calculator",
    tier: "diamond",
    shape: "cog",
    prog: (ws: any) => {
      const c: any = {};
      ws.forEach((w: any) => {
        const k = (w.end || "").slice(0, 7);
        c[k] = (c[k] || 0) + 1;
      });
      return [Math.max(0, ...Object.values(c).map(Number)), 10];
    },
    test: (ws: any) => {
      const c: any = {};
      ws.forEach((w: any) => {
        const k = (w.end || "").slice(0, 7);
        c[k] = (c[k] || 0) + 1;
      });
      return Object.values(c).some((v: any) => v >= 10);
    },
  },
];

/* ---------- 50 more badges (12 Oct, Tom) ----------
   All worked out from workout history (never stored). B(id, category, name, description, icon, tier, shape, measure, target):
   the badge is earned when measure(ws) ≥ target, and locked badges show measure / target as progress. */
/* 19 Oct (Tom): research-backed lifting milestones (forums / app reviews): plates on the big three, the 1000 lb club,
   reps at bodyweight, weekly (not daily) consistency, years of training, fun "you've lifted a blue whale" totals. */
export const plateKg = (n: any) => (KU() === "lb" ? (45 + 90 * n) / 2.20462 : 20 + 40 * n); /* n plates a side on a standard bar */
export const kgToPlates = (kg: any) => {
  let n = 0;
  for (const t of [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8]) if (kg >= plateKg(t) - 0.01) n = t;
  return n;
};
export const VOL_OBJ: any = [
  [1500, "a car"],
  [6000, "an elephant"],
  [12000, "a double-decker bus"],
  [50000, "a train carriage"],
  [150000, "a blue whale"],
  [400000, "a jumbo jet"],
];
export const BX: any = {
  heavyOn: (ws: any, names: any) => {
    let m = 0;
    ws.forEach((w: any) =>
      (w.exercises || []).forEach((x: any) => {
        if (!names.includes(x.name)) return;
        (x.sets || []).forEach((s: any) => {
          if (s.done !== false && (+s.reps || 0) > 0) m = Math.max(m, ld(x.name, s, w.end));
        });
      }),
    );
    return m;
  },
  plates: (ws: any, names: any) => kgToPlates(BX.heavyOn(ws, names)),
  clubLb: (ws: any) => Math.round((BX.heavyOn(ws, BENCH) + BX.heavyOn(ws, SQUAT) + BX.heavyOn(ws, DEAD)) * 2.20462),
  bwReps: (ws: any, names: any) => {
    let m = 0;
    ws.forEach((w: any) => {
      const bw = bwOn(w.end);
      if (!bw) return;
      (w.exercises || []).forEach((x: any) => {
        if (!names.includes(x.name)) return;
        (x.sets || []).forEach((s: any) => {
          if (s.done !== false && ld(x.name, s, w.end) >= bw - 0.01) m = Math.max(m, +s.reps || 0);
        });
      });
    });
    return m;
  },
  weeksTrained: (ws: any) =>
    new Set(
      ws.map((w: any) => {
        const d = new Date(w.end);
        return keyOf(addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7)));
      }),
    ).size,
  sets: (ws: any) =>
    ws.reduce((a: any, w: any) => a + (w.exercises || []).reduce((b: any, x: any) => b + (x.sets || []).filter((s: any) => s.done !== false).length, 0), 0),
  reps: (ws: any) =>
    ws.reduce(
      (a: any, w: any) => a + (w.exercises || []).reduce((b: any, x: any) => b + (x.sets || []).reduce((c: any, s: any) => c + (s.done !== false ? +s.reps || 0 : 0), 0), 0),
      0,
    ),
  vol: (ws: any) => ws.reduce((a: any, w: any) => a + wVol(w), 0),
  prs: (ws: any) => ws.reduce((a: any, w: any) => a + realPrs(w), 0),
  maxPrs: (ws: any) => Math.max(0, ...ws.map((w: any) => realPrs(w))),
  exN: (ws: any) => new Set(ws.flatMap((w: any) => (w.exercises || []).map((x: any) => x.name))).size,
  maxEx: (ws: any) => Math.max(0, ...ws.map((w: any) => (w.exercises || []).length)),
  maxSets: (ws: any) =>
    Math.max(
      0,
      ...ws.map((w: any) => (w.exercises || []).reduce((b: any, x: any) => b + (x.sets || []).filter((s: any) => s.done !== false).length, 0)),
    ),
  days: (ws: any) => [...new Set(ws.map((w: any) => keyOf(new Date(w.end))))].sort(),
  streak: (ws: any) => {
    let best = 0,
      run = 0,
      prev: any = null;
    BX.days(ws).forEach((k: any) => {
      run = prev && keyOf(addDays(parse(prev), 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
    });
    return best;
  },
  weekRun: (ws: any, n: any) => {
    const c: any = {};
    ws.forEach((w: any) => {
      const d = new Date(w.end),
        m = addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));
      const k = keyOf(m);
      c[k] = (c[k] || 0) + 1;
    });
    let best = 0;
    Object.keys(c)
      .sort()
      .forEach((k) => {
        let r = 0,
          x = parse(k);
        while (c[keyOf(x)] >= n) {
          r++;
          x = addDays(x, -7);
        }
        best = Math.max(best, r);
      });
    return best;
  },
  maxWeek: (ws: any) => {
    const c: any = {};
    ws.forEach((w: any) => {
      const d = new Date(w.end),
        m = addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));
      const k = keyOf(m);
      c[k] = (c[k] || 0) + 1;
    });
    return Math.max(0, ...Object.values(c).map(Number));
  },
  months: (ws: any) => new Set(ws.map((w: any) => (w.end || "").slice(0, 7))).size,
  hour: (ws: any, f: any) => ws.filter((w: any) => f(new Date(w.start).getHours())).length,
  weekend: (ws: any) => ws.filter((w: any) => [0, 6].includes(new Date(w.end).getDay())).length,
  mins: (ws: any) => ws.map((w: any) => (new Date(w.end).getTime() - new Date(w.start).getTime()) / 60000),
  longest: (ws: any) => Math.max(0, ...BX.mins(ws)),
  quick: (ws: any) => BX.mins(ws).filter((m: any) => m > 0 && m <= 30).length,
  type: (ws: any, t: any) => ws.filter((w: any) => gymStats().pplType(w.exercises, true) === t).length,
  pplWeek: (ws: any) => {
    const c: any = {};
    ws.forEach((w: any) => {
      const t = gymStats().pplType(w.exercises, true);
      if (!t) return;
      const d = new Date(w.end),
        m = keyOf(addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7)));
      (c[m] = c[m] || new Set()).add(t);
    });
    return Object.values(c).some((x: any) => x.has("push") && x.has("pull") && x.has("legs")) ? 1 : 0;
  },
  pplWeeks: (ws: any) => {
    const c: any = {};
    ws.forEach((w: any) => {
      const t = gymStats().pplType(w.exercises, true);
      if (!t) return;
      const d = new Date(w.end),
        m = keyOf(addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7)));
      (c[m] = c[m] || new Set()).add(t);
    });
    return Object.values(c).filter((x: any) => x.has("push") && x.has("pull") && x.has("legs")).length;
  },
  monthMax: (ws: any) => {
    const c: any = {};
    ws.forEach((w: any) => {
      const k = (w.end || "").slice(0, 7);
      c[k] = (c[k] || 0) + 1;
    });
    return Math.max(0, ...Object.values(c).map(Number));
  },
  coreW: (ws: any) => ws.filter((w: any) => (w.exercises || []).some((x: any) => EX_GROUP[x.name] === "Core")).length,
  bwSets: (ws: any) =>
    ws.reduce(
      (a: any, w: any) => a + (w.exercises || []).reduce((b: any, x: any) => b + (isBW(x.name) ? (x.sets || []).filter((s: any) => s.done !== false).length : 0), 0),
      0,
    ),
  heavy: (ws: any) => {
    let m = 0;
    ws.forEach((w: any) =>
      (w.exercises || []).forEach((x: any) =>
        (x.sets || []).forEach((s: any) => {
          if (s.done !== false) m = Math.max(m, ld(x.name, s, w.end));
        }),
      ),
    );
    return Math.round(m);
  },
  maxReps: (ws: any) => {
    let m = 0;
    ws.forEach((w: any) =>
      (w.exercises || []).forEach((x: any) =>
        (x.sets || []).forEach((s: any) => {
          if (s.done !== false) m = Math.max(m, +s.reps || 0);
        }),
      ),
    );
    return m;
  },
  singles: (ws: any) =>
    ws.reduce(
      (a: any, w: any) => a + (w.exercises || []).reduce((b: any, x: any) => b + (x.sets || []).filter((s: any) => s.done !== false && +s.reps === 1).length, 0),
      0,
    ),
  ratio: (ws: any, names: any) => {
    let m = 0;
    ws.forEach((w: any) => {
      const bw = bwOn(w.end);
      if (!bw) return;
      (w.exercises || []).forEach((x: any) => {
        if (!names.includes(x.name)) return;
        (x.sets || []).forEach((s: any) => {
          const r = +s.reps || 0;
          if (s.done === false || r <= 0 || r > 12) return;
          m = Math.max(m, e1(ld(x.name, s, w.end), r) / bw);
        });
      });
    });
    return Math.floor(m * 100) / 100;
  },
  bestReps: (ws: any, names: any) => {
    let m = 0;
    ws.forEach((w: any) =>
      (w.exercises || []).forEach((x: any) => {
        if (names.includes(x.name))
          (x.sets || []).forEach((s: any) => {
            if (s.done !== false) m = Math.max(m, +s.reps || 0);
          });
      }),
    );
    return m;
  },
  tplW: (ws: any) => ws.filter((w: any) => w.tplId).length,
  str: () => gymStats().strengthScore().total,
  strArea: () => Math.min(...["push", "pull", "legs"].map((k) => gymStats().strengthScore().area[k])),
  strMax: () => Math.max(...["push", "pull", "legs"].map((k) => gymStats().strengthScore().area[k])),
  bw: () => (G().bw || []).length,
  tpls: () => Object.keys(G().templates || {}).length,
  xp: (ws: any) => ws.reduce((a: any, w: any) => a + wXP(w), 0),
  bigXp: (ws: any) => Math.max(0, ...ws.map((w: any) => wXP(w))),
};
export const BENCH = ["Barbell Flat Bench Press"],
  SQUAT = ["Back Squat"],
  DEAD = ["Conventional Deadlift", "Sumo Deadlift"],
  OHP = ["Barbell Overhead Press (Standing)", "Barbell Overhead Press (Seated)"],
  PULLS = ["Pull-Up", "Chin-Up", "Neutral Grip Pull-Up", "Chest-to-Bar Pull-Up"],
  PUSHUPS = ["Push-Up"];
export const B = (id: any, cat: any, name: any, desc: any, icon: any, tier: any, shape: any, fn: any, target: any) => ({
  id,
  cat,
  name,
  desc,
  icon,
  tier,
  shape,
  prog: (ws: any) => [fn(ws), target],
  test: (ws: any) => fn(ws) >= target,
});
BADGES.push(
  B("w50", "Milestones", "Half Century", "Finish 50 workouts", "trophy", "diamond", "oct", (ws: any) => ws.length, 50),
  B("w100", "Milestones", "Centurion", "Finish 100 workouts", "crown", "diamond", "star", (ws: any) => ws.length, 100),
  B("w250", "Milestones", "Lifer", "Finish 250 workouts", "gem", "diamond", "cog", (ws: any) => ws.length, 250),
  B("sets100", "Milestones", "Set Stacker", "Finish 100 sets", "list-checks", "bronze", "shield", BX.sets, 100),
  B("sets1k", "Milestones", "Thousand Sets", "Finish 1,000 sets", "list-checks", "gold", "hex", BX.sets, 1000),
  B("reps1k", "Milestones", "Rep Counter", "Do 1,000 reps", "chevron-up", "bronze", "diamond", BX.reps, 1000),
  B("reps10k", "Milestones", "Rep Machine", "Do 10,000 reps", "zap", "gold", "star", BX.reps, 10000),
  B("xp5k", "Milestones", "XP Grinder", "Earn 5,000 gym XP", "sparkles", "silver", "hex", BX.xp, 5000),
  B("bigxp", "Milestones", "Big Session", "Earn 500 XP in one workout", "flame", "gold", "diamond", BX.bigXp, 500),

  B("vol100k", "Volume", "Heavy Hauler", "Lift 100,000 kg in total", "hammer", "silver", "oct", BX.vol, 100000),
  B("vol1m", "Volume", "Million Club", "Lift 1,000,000 kg in total", "gem", "diamond", "star", BX.vol, 1000000),
  B("vol20k", "Volume", "Truckload", "Lift 20,000 kg in one workout", "hammer", "diamond", "cog", (ws: any) => Math.max(0, ...ws.map((w: any) => wVol(w))), 20000),
  B("sets30", "Volume", "Marathon", "Finish 30 sets in one workout", "list-checks", "gold", "shield", BX.maxSets, 30),
  B("ex8", "Volume", "Full Menu", "Do 8 exercises in one workout", "shapes", "silver", "hex", BX.maxEx, 8),

  B("streak3", "Consistency", "Three in a Row", "Train 3 days in a row", "flame", "bronze", "shield", BX.streak, 3),
  B("streak7", "Consistency", "Week Warrior", "Train 7 days in a row", "flame", "gold", "star", BX.streak, 7),
  B("wk3", "Consistency", "Three a Week", "Train 3 times in one week", "calendar-days", "bronze", "hex", BX.maxWeek, 3),
  B("wk5", "Consistency", "Five a Week", "Train 5 times in one week", "calendar-days", "gold", "oct", BX.maxWeek, 5),
  B("run4", "Consistency", "Month Strong", "Train 3+ times a week for 4 weeks in a row", "target", "gold", "shield", (ws: any) => BX.weekRun(ws, 3), 4),
  B("run12", "Consistency", "Iron Will", "Train 3+ times a week for 12 weeks in a row", "gem", "diamond", "star", (ws: any) => BX.weekRun(ws, 3), 12),
  B("months3", "Consistency", "Season Pass", "Train in 3 different months", "calendar-days", "silver", "diamond", BX.months, 3),
  B("months12", "Consistency", "Year Round", "Train in 12 different months", "sun", "diamond", "cog", BX.months, 12),
  B(
    "month20",
    "Consistency",
    "Twenty Club",
    "Finish 20 workouts in one month",
    "calculator",
    "diamond",
    "oct",
    (ws: any) => {
      const c: any = {};
      ws.forEach((w: any) => {
        const k = (w.end || "").slice(0, 7);
        c[k] = (c[k] || 0) + 1;
      });
      return Math.max(0, ...Object.values(c).map(Number));
    },
    20,
  ),

  B("early", "Habits", "Early Bird", "Start 5 workouts before 7am", "sunrise", "silver", "shield", (ws: any) => BX.hour(ws, (h: any) => h < 7), 5),
  B("night", "Habits", "Night Owl", "Start 5 workouts after 9pm", "moon", "silver", "hex", (ws: any) => BX.hour(ws, (h: any) => h >= 21), 5),
  B("lunch", "Habits", "Lunch Lifter", "Start 5 workouts between 12 and 2pm", "coffee", "bronze", "diamond", (ws: any) => BX.hour(ws, (h: any) => h >= 12 && h < 14), 5),
  B("weekend", "Habits", "Weekender", "Finish 10 workouts on a weekend", "sun", "silver", "oct", BX.weekend, 10),
  B("long", "Habits", "Long Haul", "Train for 90 minutes in one go", "timer", "gold", "shield", BX.longest, 90),
  B("quick", "Habits", "In and Out", "Finish 5 workouts in 30 minutes or less", "timer", "bronze", "hex", BX.quick, 5),
  B("tpl1", "Habits", "Planner", "Save your first template", "notebook-pen", "bronze", "diamond", BX.tpls, 1),
  B("tpl10", "Habits", "By the Book", "Finish 10 workouts from a template", "list-checks", "silver", "shield", BX.tplW, 10),
  B("bw10", "Habits", "Weigh-In", "Log your bodyweight 10 times", "person-standing", "silver", "hex", BX.bw, 10),

  B("push10", "Split", "Push Day", "Finish 10 push-focused workouts", "chevron-up", "silver", "shield", (ws: any) => BX.type(ws, "push"), 10),
  B("pull10", "Split", "Pull Day", "Finish 10 pull-focused workouts", "chevron-down", "silver", "shield", (ws: any) => BX.type(ws, "pull"), 10),
  B("legs10", "Split", "Leg Day", "Finish 10 leg-focused workouts", "footprints", "gold", "shield", (ws: any) => BX.type(ws, "legs"), 10),
  B("ppl", "Split", "Rotation", "Do push, pull and legs in the same week", "network", "gold", "star", BX.pplWeek, 1),
  B("core10", "Split", "Core Day", "Train core in 10 workouts", "target", "silver", "oct", BX.coreW, 10),
  B("bw100", "Split", "Bodyweight", "Finish 100 bodyweight sets", "person-standing", "gold", "hex", BX.bwSets, 100),
  B("ex20", "Split", "Explorer", "Try 20 different exercises", "globe", "silver", "diamond", BX.exN, 20),

  B("pr25", "PRs", "PR Legend", "Set 25 PRs", "crown", "diamond", "star", BX.prs, 25),
  B("pr3day", "PRs", "Hat Trick", "Set 3 PRs in one workout", "zap", "gold", "oct", BX.maxPrs, 3),
  B("heavy100", "PRs", "Triple Digits", "Lift 100 kg in a single set", "hammer", "silver", "shield", BX.heavy, 100),
  B("heavy200", "PRs", "Double Ton", "Lift 200 kg in a single set", "hammer", "diamond", "cog", BX.heavy, 200),
  B("single", "PRs", "Max Out", "Do 5 single-rep sets", "target", "silver", "diamond", BX.singles, 5),
  B("reps30", "PRs", "Burnout", "Do 30 reps in a single set", "flame", "silver", "hex", BX.maxReps, 30),
  B("bench1", "Strength", "Bodyweight Bench", "Bench press your bodyweight (E1RM)", "dumbbell", "gold", "shield", (ws: any) => BX.ratio(ws, BENCH), 1),
  B("squat15", "Strength", "Squat 1.5×", "Squat 1.5× your bodyweight (E1RM)", "footprints", "gold", "hex", (ws: any) => BX.ratio(ws, SQUAT), 1.5),
  B("dead2", "Strength", "Deadlift 2×", "Deadlift 2× your bodyweight (E1RM)", "hammer", "diamond", "oct", (ws: any) => BX.ratio(ws, DEAD), 2),
  B("ohp075", "Strength", "Overhead", "Overhead press 0.75× your bodyweight (E1RM)", "chevron-up", "gold", "diamond", (ws: any) => BX.ratio(ws, OHP), 0.75),
  B("pull10r", "Strength", "Ten Pull-Ups", "Do 10 pull-ups in one set", "chevron-down", "gold", "star", (ws: any) => BX.bestReps(ws, PULLS), 10),
  B("push50", "Strength", "Fifty Push-Ups", "Do 50 push-ups in one set", "person-standing", "gold", "shield", (ws: any) => BX.bestReps(ws, PUSHUPS), 50),
  B("str35", "Strength", "Gold Strength", "Reach Gold strength (score 35)", "trophy", "gold", "hex", BX.str, 35),
  B("str65", "Strength", "Obsidian Strength", "Reach Obsidian strength (score 65)", "gem", "diamond", "cog", BX.str, 65),
  B("str80", "Strength", "Master Strength", "Reach Master strength (score 80)", "crown", "diamond", "star", BX.str, 80),
  B("allround", "Strength", "All-Rounder", "Score 30+ in Push, Pull, Legs and Core", "network", "gold", "star", BX.strArea, 30),
);

/* ================= ACHIEVEMENTS (12 Oct, Tom) =================
   Clash Royale–style: each achievement levels up. Level 1 is easy, every level asks for more, and the emblem's metal
   climbs with the level: L1 Bronze · L2 Silver · L3 Gold · L4 Diamond · L5 Obsidian · L6 Master (purple).
   A(id, section, name, what-it-measures, icon, shape, measure(ws), [6 targets], unit). Worked out from history, never stored. */
export const ACH_TIERS = ["bronze", "silver", "gold", "diamond", "obsidian", "master"];
export const A = (id: any, cat: any, name: any, what: any, icon: any, shape: any, fn: any, lv: any, unit?: any) => ({
  id,
  cat,
  name,
  what,
  icon,
  shape,
  fn,
  lv,
  unit: unit || "",
});
export const ACH: any[] = [
  A("workouts", "Milestones", "Workouts", "Finish {n} workouts", "dumbbell", "shield", (ws: any) => ws.length, [1, 10, 25, 50, 100, 250]),
  A("sets", "Milestones", "Set Stacker", "Finish {n} sets", "list-checks", "hex", BX.sets, [50, 250, 1000, 2500, 5000, 10000]),
  A("reps", "Milestones", "Rep Machine", "Do {n} reps", "chevron-up", "diamond", BX.reps, [500, 2500, 10000, 25000, 50000, 100000]),
  A("xp", "Milestones", "XP Grinder", "Earn {n} gym XP", "sparkles", "star", BX.xp, [1000, 5000, 15000, 40000, 100000, 250000]),
  A("bigxp", "Milestones", "Big Session", "Earn {n} XP in one workout", "flame", "oct", BX.bigXp, [100, 200, 300, 500, 750, 1000]),
  A("streak", "Consistency", "Never Miss a Week", "Train at least once a week for {n} weeks in a row", "flame", "shield", (ws: any) => BX.weekRun(ws, 1), [
    2, 4, 8, 12, 26, 52,
  ]) /* 19 Oct: was a daily streak — people say rest days shouldn't break streaks */,
  A("longgame", "Consistency", "The Long Game", "Train in {n} different weeks", "calendar-days", "star", BX.weeksTrained, [4, 12, 26, 52, 104, 260]),
  A("week", "Consistency", "Busy Week", "Train {n} times in one week", "calendar-days", "hex", BX.maxWeek, [2, 3, 4, 5, 6, 7]),
  A("weekrun", "Consistency", "Iron Will", "Train 3+ times a week for {n} weeks in a row", "target", "star", (ws: any) => BX.weekRun(ws, 3), [2, 4, 8, 12, 26, 52]),
  A("month", "Consistency", "Monthly Grind", "Finish {n} workouts in one month", "calculator", "oct", BX.monthMax, [4, 8, 12, 16, 20, 25]),
  A("months", "Consistency", "Year Round", "Train in {n} different months", "sun", "cog", BX.months, [1, 3, 6, 9, 12, 24]),
  A("volday", "Volume", "Heavy Day", "Lift {n} in one workout", "hammer", "shield", (ws: any) => Math.max(0, ...ws.map((w: any) => wVol(w))), [
    1000, 5000, 10000, 15000, 20000, 30000,
  ], "kg"),
  A("volobj", "Volume", "Heavyweight", "Lift the weight of {n} in total", "gem", "cog", BX.vol, VOL_OBJ.map((o: any) => o[0]), "obj"),
  A("voltotal", "Volume", "Iron Mover", "Lift {n} in total", "gem", "star", BX.vol, [10000, 50000, 100000, 250000, 500000, 1000000], "kg"),
  A("setsday", "Volume", "Marathon", "Finish {n} sets in one workout", "list-checks", "hex", BX.maxSets, [10, 15, 20, 25, 30, 40]),
  A("exday", "Volume", "Full Menu", "Do {n} exercises in one workout", "shapes", "diamond", BX.maxEx, [4, 6, 8, 10, 12, 15]) /* harder 19 Oct */,
  A("push", "Split", "Push Day", "Finish {n} push-focused workouts", "chevron-up", "shield", (ws: any) => BX.type(ws, "push"), [1, 5, 10, 25, 50, 100]),
  A("pull", "Split", "Pull Day", "Finish {n} pull-focused workouts", "chevron-down", "shield", (ws: any) => BX.type(ws, "pull"), [1, 5, 10, 25, 50, 100]),
  A("legs", "Split", "Leg Day", "Finish {n} leg-focused workouts", "footprints", "shield", (ws: any) => BX.type(ws, "legs"), [1, 5, 10, 25, 50, 100]),
  A("core", "Split", "Core Day", "Train core in {n} workouts", "target", "oct", BX.coreW, [1, 5, 10, 25, 50, 100]),
  A("ppl", "Split", "Rotation", "Hit push, pull and legs in the same week {n} times", "network", "star", BX.pplWeeks, [1, 2, 4, 8, 16, 32]),
  A("bw", "Split", "Bodyweight", "Finish {n} bodyweight sets", "person-standing", "hex", BX.bwSets, [10, 50, 100, 250, 500, 1000]),
  A("explore", "Split", "Explorer", "Try {n} different exercises", "globe", "diamond", BX.exN, [10, 20, 35, 50, 75, 100]) /* harder 19 Oct */,
  A("prs", "PRs", "PR Hunter", "Set {n} PRs (after placement)", "zap", "diamond", BX.prs, [1, 5, 10, 25, 50, 100]),
  A("prday", "PRs", "Hat Trick", "Set {n} PRs in one workout", "crown", "star", BX.maxPrs, [1, 2, 3, 4, 5, 6]),
  A("heavy", "PRs", "Heavy Hitter", "Lift {n} in a single set", "hammer", "cog", BX.heavy, [60, 80, 100, 140, 180, 220], "kg"),
  A("singles", "PRs", "Max Out", "Do {n} single-rep sets", "target", "hex", BX.singles, [1, 5, 10, 25, 50, 100]),
  A("burnout", "PRs", "Burnout", "Do {n} reps in a single set", "flame", "oct", BX.maxReps, [20, 30, 40, 50, 75, 100]) /* harder 19 Oct */,
  A("plbench", "Plates", "Bench Plates", "Bench press {n}", "dumbbell", "shield", (ws: any) => BX.plates(ws, BENCH), [1, 1.5, 2, 2.5, 3, 4], "pl"),
  A("plsquat", "Plates", "Squat Plates", "Squat {n}", "footprints", "hex", (ws: any) => BX.plates(ws, SQUAT), [1, 2, 2.5, 3, 4, 5], "pl"),
  A("pldead", "Plates", "Dead Plates", "Deadlift {n}", "hammer", "oct", (ws: any) => BX.plates(ws, DEAD), [1, 2, 3, 4, 5, 6], "pl"),
  A("club", "Plates", "The Club", "Join the {n}: best bench + squat + deadlift", "crown", "star", BX.clubLb, [500, 750, 1000, 1250, 1500, 2000], "club"),
  A("bwbench", "Strength", "Bodyweight Bench", "Bench your bodyweight for {n} reps in one set", "dumbbell", "diamond", (ws: any) => BX.bwReps(ws, BENCH), [
    1, 3, 5, 8, 10, 15,
  ]),
  A("bench", "Strength", "Bench Boss", "Bench press {n} your bodyweight (E1RM)", "dumbbell", "shield", (ws: any) => BX.ratio(ws, BENCH), [0.5, 0.75, 1, 1.25, 1.5, 2], "x"),
  A("squat", "Strength", "Squat King", "Squat {n} your bodyweight (E1RM)", "footprints", "hex", (ws: any) => BX.ratio(ws, SQUAT), [0.75, 1, 1.25, 1.5, 2, 2.5], "x"),
  A("dead", "Strength", "Deadlifter", "Deadlift {n} your bodyweight (E1RM)", "hammer", "oct", (ws: any) => BX.ratio(ws, DEAD), [1, 1.25, 1.5, 2, 2.5, 3], "x"),
  A("ohp", "Strength", "Overhead", "Overhead press {n} your bodyweight (E1RM)", "chevron-up", "diamond", (ws: any) => BX.ratio(ws, OHP), [0.4, 0.5, 0.6, 0.75, 0.9, 1.1], "x"),
  A("pullups", "Strength", "Pull-Up Pro", "Do {n} pull-ups in one set", "chevron-down", "star", (ws: any) => BX.bestReps(ws, PULLS), [1, 5, 8, 10, 15, 20]),
  A("pushups", "Strength", "Push-Up Pro", "Do {n} push-ups in one set", "person-standing", "shield", (ws: any) => BX.bestReps(ws, PUSHUPS), [10, 20, 30, 40, 50, 75]),
  A("str", "Strength", "Strength Score", "Reach a strength score of {n}", "trophy", "star", BX.str, [10, 30, 60, 75, 85, 95]),
  A("allround", "Strength", "All-Rounder", "Score {n}+ in Push, Pull, Legs and Core", "network", "cog", BX.strArea, [10, 20, 30, 40, 50, 65]),
  A("early", "Habits", "Early Bird", "Start {n} workouts before 7am", "sunrise", "shield", (ws: any) => BX.hour(ws, (h: any) => h < 7), [1, 5, 10, 25, 50, 100]),
  A("night", "Habits", "Night Owl", "Start {n} workouts after 9pm", "moon", "hex", (ws: any) => BX.hour(ws, (h: any) => h >= 21), [1, 5, 10, 25, 50, 100]),
  A("weekend", "Habits", "Weekender", "Finish {n} workouts on a weekend", "sun", "oct", BX.weekend, [1, 5, 10, 25, 50, 100]),
  A("long", "Habits", "Long Haul", "Train for {n} in one go", "timer", "diamond", BX.longest, [45, 60, 75, 90, 120, 150], "min"),
  A("quick", "Habits", "In and Out", "Finish {n} workouts in 30 minutes or less", "timer", "hex", BX.quick, [1, 5, 10, 25, 50, 100]),
  A("tpl", "Habits", "By the Book", "Finish {n} workouts from a template", "notebook-pen", "shield", BX.tplW, [1, 5, 10, 25, 50, 100]),
  A("weigh", "Habits", "Weigh-In", "Log your bodyweight {n} times", "person-standing", "star", BX.bw, [1, 5, 10, 25, 50, 100]),
];
export const ACH_CATS = ["Milestones", "Plates", "Strength", "PRs", "Consistency", "Volume", "Split", "Habits"];
export const achVal = (a: any, ws: any) => a.fn(ws) || 0;
export const achLevel = (a: any, v: any) => a.lv.filter((t: any) => v >= t).length;
export const achFmt = (a: any, n: any) =>
  a.unit === "pl"
    ? `${n} plate${n === 1 ? "" : "s"} (${Math.round(plateKg(n) * UF())} ${KU()})`
    : a.unit === "club"
      ? KU() === "lb"
        ? `${Number(n).toLocaleString("en-GB")} lb club`
        : `${Number(n).toLocaleString("en-GB")} lb club (${Math.round(n / 2.20462)} kg)`
      : a.unit === "obj"
        ? (VOL_OBJ.find((o: any) => o[0] === n) || [])[1] || `${Math.round(n * UF()).toLocaleString("en-GB")} ${KU()}`
        : a.unit === "kg"
          ? `${Math.round(n * UF()).toLocaleString("en-GB")} ${KU()}`
          : a.unit === "x"
            ? `${n}×`
            : a.unit === "min"
              ? `${n} min`
              : Number(n).toLocaleString("en-GB");
export const achDesc = (a: any, n: any) => {
  let t = a.what.replace("{n}", achFmt(a, n));
  if (n === 1) t = t.replace(/\b1 ([A-Za-z-]+?)s\b/, "1 $1");
  return t;
};
export const achTotal = () => ACH.length * 6;
export function achLevels(ws: any) {
  const o: any = {};
  ACH.forEach((a) => (o[a.id] = achLevel(a, achVal(a, ws))));
  return o;
}

/* ---------- persistence ---------- */
let gActiveT: any;
export function saveActive(now?: any) {
  clearTimeout(gActiveT);
  const go = () => {
    saveLocal();
  };
  now ? go() : (gActiveT = setTimeout(go, 500));
}
export function persistWorkout(w: any) {
  G().workouts[w.id] = w;
  saveLocal();
}
export function persistTemplate(t: any) {
  G().templates[t.id] = t;
  render();
  saveLocal();
}
export function persistBW() {
  render();
  saveLocal();
}
export function persistPlan() {
  render();
  saveLocal();
}
export function removeTemplate(id: any) {
  delete G().templates[id];
  render();
  saveLocal();
}
export const gid = (p: any) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
