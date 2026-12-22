/* Ported from UpliftXP-prototype.html GYM-PAGES (6119–6760) — logic + SVG string helpers. */

// @ts-nocheck

import { S, G } from "../core/state";

import { keyOf, parse, addDays, today } from "../core/dates";

import { COLORS } from "../core";

import { UF } from "../core/settings";

import { wList, e1, ld, bwOn, wXP, workoutCalc, exKind, EX_MULT, EX_GROUP, realPrs } from "./gym";

import * as gymLogic from "./gym";

import { wkGoals } from "./home";
import { monOf } from "./habits";

import { mix } from "../theme/color";

import { T } from "../theme/theme";

export const gymColor = () => (gymLogic as any).GYM_COLOR || "#D85A30";

export const setGymColor = (c) => { try { (gymLogic as any).GYM_COLOR = c; } catch (_) {} };



export const MUS={chest:["Chest","push"],shoulders:["Shoulders","push"],triceps:["Triceps","push"],
  lats:["Lats & upper back","pull"],traps:["Traps","pull"],reardelts:["Rear delts","pull"],biceps:["Biceps","pull"],forearms:["Forearms","pull"],lowerback:["Lower back","pull"],
  quads:["Quads","legs"],hamstrings:["Hamstrings","legs"],glutes:["Glutes","legs"],adductors:["Inner thighs","legs"],calves:["Calves","legs"],
  abs:["Abs","core"],obliques:["Obliques","core"]};
export const MUS_TARGET=10;
/* exercise → muscles. Returns {p:[main], s:[helpers]}. Rules by keyword, checked in order; first match wins. */
export const MUS_RULES=[
  [/wrist curl/i,["forearms"],[]],
  [/hammer curl|reverse curl|zottman/i,["biceps","forearms"],[]],
  [/ring chin|chin-up|chin up/i,["lats","biceps"],["forearms","reardelts"]],
  [/leg curl|nordic|glute ham/i,["hamstrings"],["glutes","calves"]],
  [/curl|21s/i,["biceps"],["forearms"]],
  [/tibialis|calf/i,["calves"],[]],
  [/adduction/i,["adductors"],[]],
  [/abduction/i,["glutes"],[]],
  [/lateral lunge/i,["adductors","quads","glutes"],["hamstrings"]],
  [/leg extension|sissy|wall sit/i,["quads"],[]],
  [/hip thrust|glute bridge|glute kickback|pull-through/i,["glutes"],["hamstrings"]],
  [/kettlebell swing/i,["glutes","hamstrings"],["lowerback","forearms","shoulders"]],
  [/power clean|hang clean|clean and jerk|snatch$/i,["quads","glutes","traps"],["hamstrings","shoulders","lowerback"]],
  [/romanian|stiff-leg|good morning/i,["hamstrings","glutes"],["lowerback","forearms"]],
  [/deadlift|rack pull/i,["hamstrings","glutes","lowerback"],["traps","lats","forearms","quads"]],
  [/back extension|reverse hyper|superman/i,["lowerback"],["glutes","hamstrings"]],
  [/leg press/i,["quads","glutes"],["adductors"]],
  [/lunge|split squat|step-up/i,["quads","glutes"],["adductors","hamstrings"]],
  [/squat/i,["quads","glutes"],["adductors","lowerback"]],
  [/shrug/i,["traps"],["forearms"]],
  [/farmer|dead hang/i,["forearms"],["traps","lats"]],
  [/overhead carry/i,["shoulders","traps"],["abs","forearms"]],
  [/face pull|rear delt|reverse pec deck|cuban/i,["reardelts"],["traps","shoulders"]],
  [/upright row/i,["shoulders","traps"],["biceps"]],
  [/lateral raise|y-raise/i,["shoulders"],["traps"]],
  [/front raise/i,["shoulders"],["chest"]],
  [/handstand hold/i,["shoulders"],["triceps","abs"]],
  [/renegade/i,["lats"],["abs","biceps","reardelts"]],
  [/\brow\b/i,["lats"],["biceps","reardelts","traps"]],
  [/close-grip bench|jm press|diamond|bench dips|triceps bias|machine dip|seated dip/i,["triceps"],["chest","shoulders"]],
  [/skull|pushdown|extension|kickback|tate press/i,["triceps"],[]],
  [/dip/i,["chest","triceps"],["shoulders"]],
  [/overhead press|ohp|shoulder press|push press|arnold|z press|bradford|behind-the-neck|landmine press|pike push|handstand push|kettlebell overhead|single-arm dumbbell press/i,["shoulders"],["triceps","traps"]],
  [/fly|crossover|pec deck|svend|squeeze/i,["chest"],["shoulders"]],
  [/push-up/i,["chest"],["triceps","shoulders","abs"]],
  [/bench|chest press|floor press|flat press|incline press|decline press/i,["chest"],["triceps","shoulders"]],
  [/pull-up|pull up|pulldown|muscle-up|lat prayer|pullover|straight-arm|straight arm/i,["lats"],["biceps","reardelts","forearms"]],
  [/copenhagen/i,["adductors","obliques"],[]],
  [/twist|woodchop|rotation|side bend|pallof|bicycle|side plank/i,["obliques"],["abs"]],
  [/hanging|captain|toes-to-bar/i,["abs"],["obliques","forearms"]],
  [/leg raise/i,["abs"],["obliques"]],
  [/sit-up|crunch|ab wheel|dragon|v-up|hollow|l-sit|plank|ab crunch/i,["abs"],["obliques"]]];
export const _musMemo={};
export function exMuscles(n){if(n in _musMemo)return _musMemo[n];let r={p:[],s:[]};
  if(exKind(n)!=="cardio"&&(n in EX_MULT||(G().customMus||{})[n])){const c=(G().customMus||{})[n];if(c)r=c;else for(const[re,p,s]of MUS_RULES)if(re.test(n)){r={p,s};break}}
  return _musMemo[n]=r}
/* sets per muscle over the rolling last 7 days (+ which exercises fed it) */
export function musWeek(){const since=Date.now()-7*864e5,out={};Object.keys(MUS).forEach(k=>out[k]={sets:0,ex:{},last:null});
  wList().forEach(w=>{const t=new Date(w.end||w.start).getTime();if(!(t>=since))return;(w.exercises||[]).forEach(x=>{const m=exMuscles(x.name),n=(x.sets||[]).filter(s=>s.done).length;if(!n)return;
    const add=(k,f)=>{const o=out[k];if(!o)return;o.sets+=n*f;o.ex[x.name]=(o.ex[x.name]||0)+n*f;if(!o.last||t>o.last)o.last=t};m.p.forEach(k=>add(k,1));m.s.forEach(k=>add(k,.5))})});
  return out}
export const musLvl=v=>v<=0?0:v<5?1:v<10?2:3;

/* The figure: original simple-shape anatomy. Left half is drawn, then mirrored for the right half. */
export const MUS_FRONT={traps:"M53 33 L45 40 L55 39 Z",shoulders:"M44 41 C35 41 30 48 30 58 L38 60 C38 52 41 46 47 43 Z",
  chest:"M48 43 L58.5 42 L58.5 61 C52 64 45 63 40 59 C40 51 42 46 48 43 Z",biceps:"M30 61 L38 62 C38.5 70 38 76 36.5 80 C33 82 30 81 28 78 C27.5 72 28.5 66 30 61 Z",
  forearms:"M27.5 82 L36.5 84 C35.5 92 34.5 99 33.5 106 L27 105 C25.5 97 25.5 89 27.5 82 Z",
  abs:"M51.5 65 H58.5 V73 H51.5 Z M51.5 75 H58.5 V83 H51.5 Z M51.5 85 H58.5 V94 H51.5 Z M52 96 H58.5 V104 C55.5 104 53 101 52 96 Z",
  obliques:"M41 62 L49.5 66 L49.5 96 C45.5 95 42.5 91 41.5 85 C40.5 77 40.5 69 41 62 Z",
  quads:"M42 106 C47 107 51 109 54.5 112 L54 151 C50 156 45.5 156 43 152 C39 139 38.5 120 42 106 Z",
  adductors:"M56.5 112 L59 114 L59 138 C58 141 57 143 56 145 Z",
  calves:"M43 163 C46 161 51 161 53.5 163 C53.5 175 52 188 50.5 197 L46.5 197 C43.5 187 42 174 43 163 Z"};
export const MUS_BACK={traps:"M60 30 L53 33 L44 41 L52 46 L60 63 Z",reardelts:"M43.5 41 C35 41 30 48 30 57 L38 59 C38 51 41 46 46.5 44 Z",
  triceps:"M30 59.5 L38 60.5 C38.5 68 38 75 36.5 80 C33 82 30 81 28 78 C27.5 71 28.5 65 30 59.5 Z",forearms:"M27.5 82 L36.5 84 C35.5 92 34.5 99 33.5 106 L27 105 C25.5 97 25.5 89 27.5 82 Z",
  lats:"M51.5 47.5 L58.5 64 L58.5 80 C54 87 47.5 89 44 85.5 C41 76 40.5 63 42 50.5 Z",lowerback:"M52 84 L58.5 81.5 L58.5 100 L50.5 100 C50.5 94 51 89 52 84 Z",
  glutes:"M42.5 101.5 L58.5 102 L58.5 124 C52 128.5 45.5 127 41.5 121 C40.5 113 41 106 42.5 101.5 Z",
  hamstrings:"M41.5 125 C46 128.5 52 130 55.5 129 L54.5 156 C50.5 160 45.5 160 43 156.5 C40 147 39.5 135 41.5 125 Z",
  calves:"M42.5 164 C46 159.5 52 159.5 55 165 C56 176 53.5 188 50.5 197 L46.5 197 C42.5 187 40.5 175 42.5 164 Z"};

export const fmtSetsN = (v) => (Math.round(v * 2) / 2).toString();

export function musSuggest(k){const mine={},lib=[];wList().forEach(w=>(w.exercises||[]).forEach(x=>{if(exMuscles(x.name).p.includes(k))mine[x.name]=(mine[x.name]||0)+1}));
  /* library picks: lifts where this muscle is the main focus first, and no more than 2 of the same type (…Deadlift, …Curl) so the list is varied */
  Object.keys(EX_MULT).forEach(n=>{const m=exMuscles(n);if(m.p.includes(k)&&!(n in mine))lib.push([n,m.p[0]===k?0:1,m.p.length])});
  lib.sort((a,b)=>a[1]-b[1]||a[2]-b[2]);const seen={},pick=[];Object.keys(mine).forEach(n=>{const t=n.split(" ").pop();seen[t]=(seen[t]||0)+1});
  for(const[n]of lib){const t=n.replace(/\s*\(.*\)$/,"").split(" ").pop();if((seen[t]||0)>=2)continue;seen[t]=(seen[t]||0)+1;pick.push(n);if(pick.length>=6)break}
  return [...Object.entries(mine).sort((a,b)=>b[1]-a[1]).map(x=>[x[0],true]),...pick.map(n=>[n,false])].slice(0,7)}

export const PPL={push:{name:"Push",c:"#D85A30"},pull:{name:"Pull",c:"#5B5BD6"},legs:{name:"Legs",c:"#2F9E6B"},core:{name:"Core",c:"#D9A521"},cardio:{name:"Cardio",c:"#E0457B"}};
/* 29 Nov (Tom): Monochrome swaps the Push/Pull/Legs/Core/Cardio colours for clear grey steps */
export const PPL_ORIG=Object.fromEntries(Object.entries(PPL).map(([k,v])=>[k,v.c]));
export const PPL_THEME={ember:"#E5383B,#FFA62B,#FF6B3D,#FFD166,#FF8C5A",neon:"#FF2EC4,#00E5FF,#39FF14,#FFE600,#B967FF",pastel:"#F7B3C6,#CFA9E8,#9FE3C6,#FDDF88,#F9A98B",forest:"#347338,#6E9E68,#A5BF99,#8FB08A,#1F5A34",ocean:"#FF8C69,#1F78C2,#2EC4C4,#F2D27A,#4FD6A5",galaxy:"#FF6FB5,#6CA8FF,#4FD1C5,#FFC85A,#7C6CFF",cyberpunk:"#FF2A6D,#00E5FF,#05FFA1,#F9F871,#B967FF",mars:"#D4492A,#E8A33A,#C9785A,#F2C14E,#F08A55",carbon:"#E5322D,#29B6F6,#B8BEC6,#F2C14E,#FF7A45",chrome:"#3A4352,#8FB8DA,#9BC7B5,#C9A85A,#AEB6C2",concrete:"#F2B705,#7DA4B8,#5C5C5A,#E0782A,#A3A39C",terminal:"#33FF66,#33D6FF,#FFB000,#E6FF4D,#FF5F56",matrix:"#00FF41,#00C83A,#7DFFA0,#B8FF5C,#008F11",glitch:"#FF003C,#00F0FF,#F5F500,#B26BFF,#FFFFFF",vhs:"#FC5185,#3FC1C9,#F6D55C,#ED553B,#A78BFA",y2k:"#FF5FCF,#3AD0FF,#B6F23A,#FFC23A,#7B61FF",arcade:"#FF4D4D,#3BA7FF,#2EE6A6,#FFD23F,#C26BFF",midnight:"#8A7BFF,#5CC8FF,#4FD1C5,#F2C14E,#FF8FB1",zen:"#B5835A,#8FA9A3,#7C9A6A,#C9A85A,#C98B8B",focus:"#2D6CDF,#6E9BEA,#2B2B2B,#8A8A8A,#B9CDF3",pgold:"#E6B437,#B8860B,#F2D27A,#8C6A1C,#FFF1B8",pdiamond:"#74CFF5,#B7C6FF,#9EF0E0,#F7B7E0,#2A8FD0"};
/* 29 Nov (Tom): every theme gets its own Push/Pull/Legs/Core/Cardio colours (grid + key) */
export function pplTheme(id,dark){if(id==="mono")return pplMono(true,dark);const t=PPL_THEME[id];const ks=Object.keys(PPL);ks.forEach((k,i)=>{PPL[k].c=t?t.split(",")[i]:PPL_ORIG[k]});setGymColor(t?t.split(",")[0]:"#D85A30")}
export function pplMono(on,dark){const L={push:"#111111",pull:"#4A4A4A",legs:"#7E7E7E",core:"#AAAAAA",cardio:"#CFCFCF"},D={push:"#FFFFFF",pull:"#BDBDBD",legs:"#8A8A8A",core:"#5C5C5C",cardio:"#383838"};for(const k in PPL)PPL[k].c=on?(dark?D:L)[k]:PPL_ORIG[k];setGymColor(on?(dark?"#FFFFFF":"#111111"):"#D85A30")}
export const PPL_OF={Chest:"push",Shoulders:"push",Triceps:"push",Back:"pull",Biceps:"pull",Legs:"legs",Core:"core",Cardio:"cardio"};
/* Strength card (12 Oct): Push / Pull / Legs / Core each level up from the XP earned on that kind of exercise
   (set XP incl. fatigue + month bonus, recalculated from finished workouts). Uses the player level curve.
   Custom exercises you type in don't count towards a strength (we can't tell what they train). */
export const STR=[["push","Bench","#D85A30"],["pull","Deadlift","#5B5BD6"],["legs","Squat","#2F9E6B"]];
/* Top Trumps strength (14 Oct, from the Notion bible): compound lifts only, Core removed.
   Score = min(100, 100 × (E1RM ÷ (bodyweight × target))^0.6). Push = bench, Pull = deadlift, Legs = squat.
   Total = (push + pull + legs) ÷ 3 (Notion's bench+squat+deadlift /300, shown out of 100). */
export const STR_LIFTS={push:{"Barbell Flat Bench Press":1.8},pull:{"Conventional Deadlift":3,"Sumo Deadlift":3},legs:{"Back Squat":2.5}};
/* Female targets (14 Oct): male targets scaled by the female:male elite ratio from StrengthLog standards
   (bench ≈0.67, squat ≈0.84, deadlift ≈0.80) → bench 1.2×, squat 2.1×, deadlift 2.4× bodyweight. */
export const STR_LIFTS_F={push:{"Barbell Flat Bench Press":1.2},pull:{"Conventional Deadlift":2.4,"Sumo Deadlift":2.4},legs:{"Back Squat":2.1}};
/* 23 Nov (Tom): variants count towards the lift badges. Each variant's target = main lift target × how strong it typically is vs the main lift
   (e.g. incline bench ≈ 85% of flat bench, so an incline E1RM of 85 scores like a flat bench of 100). Dumbbell presses are per dumbbell. First-pass ratios to tune. */
export const STR_VARIANTS={push:{"Barbell Incline Bench Press":.85,"Barbell Decline Bench Press":1.05,"Close-Grip Bench Press":.9,"Smith Machine Bench Press":1,"Smith Machine Incline Press":.85,"Dumbbell Flat Press":.4,"Dumbbell Incline Press":.35},
  legs:{"Front Squat":.85,"Safety Bar Squat":.9,"Box Squat":.95,"Pause Squat":.9,"Smith Machine Squat":1,"Zercher Squat":.8,"Hack Squat (Barbell)":.75},
  pull:{"Trap Bar Deadlift":1.05,"Deficit Deadlift":.92,"Snatch-Grip Deadlift":.85,"Rack Pull":1.15,"Romanian Deadlift":.75,"Stiff-Leg Deadlift":.72}};
export const strWithVar=B=>{const o={};for(const a in B){const base=Object.values(B[a])[0];o[a]={...Object.fromEntries(Object.entries(STR_VARIANTS[a]||{}).map(([n,f])=>[n,+(base*f).toFixed(3)])),...B[a]}}return o};
export const STR_LIFTS_V=strWithVar(STR_LIFTS),STR_LIFTS_FV=strWithVar(STR_LIFTS_F);
export const strLifts=()=>(S.profile&&S.profile.sex==="female")?STR_LIFTS_FV:STR_LIFTS_V;
export const strOf=n=>EX_GROUP[n]==="Core"?"core":PPL_OF[EX_GROUP[n]]||null;
export let _strCache=null;
export function strengthXP(){const ws=wList(),key=ws.length+"|"+(ws[0]&&ws[0].end)+"|"+(G().bw||[]).length;if(_strCache&&_strCache.key===key)return _strCache.v;
  const v={push:0,pull:0,legs:0,core:0},best={};ws.forEach(w=>{const c=workoutCalc(JSON.parse(JSON.stringify(w)));(w.exercises||[]).forEach((x,i)=>{const k=strOf(x.name);if(!k)return;v[k]+=(c.per[i]||0)*c.mult;
    (x.sets||[]).forEach(st=>{const r=+st.reps||0;if(st.done===false||r<=0||r>12)return;const e=e1(ld(x.name,st,w.end),r);if(!best[k]||e>best[k].e)best[k]={e,name:x.name}})})});
  _strCache={key,v:{xp:v,best}};return _strCache.v}
/* Strength score (12 Oct, Tom): 0–100 per area from strength-to-weight.
   Each exercise has an "elite" ratio = E1RM ÷ bodyweight that scores 100 (bodyweight moves include the bodyweight share).
   Exercise score = 100 × (ratio ÷ elite)^1.5, capped 100 (the curve makes the top end hard to reach). Sets up to 20 reps count. Area score = your best exercise score in that area over the last 90 days.
   Strength score = average of all four areas (an untrained area counts as 0 and pulls it down). Badge tier by score: Bronze <30 · Silver 30+ · Gold 60+ · Diamond 75+ · Obsidian 85+ · Master 95+ (changed 13 Oct) (purple).
   Elite ratios are first-pass numbers to tune while testing. Dumbbell lifts are per dumbbell. */
export const ELITE={/* 19 Oct: big library expansion (machines, cables, variations) */"Incline Machine Chest Press":1.3,"Decline Machine Chest Press":1.6,"Converging Chest Press":1.4,"Wide Chest Press Machine":1.4,"Iso-Lateral Chest Press":2.0,"Iso-Lateral Incline Press":1.8,"Iso-Lateral Decline Press":2.0,"Plate-Loaded Incline Press":1.8,"Smith Machine Incline Press":1.6,"Smith Machine Decline Press":1.9,"Cable Chest Press":0.8,"Cable Crossover":0.5,"Low-to-High Cable Fly":0.4,"High-to-Low Cable Fly":0.45,"Single-Arm Cable Fly":0.25,"Multi Flight (Chest Fly)":1.0,"Seated Chest Fly Machine":1.1,"Dumbbell Fly":0.45,"Incline Dumbbell Fly":0.4,"Barbell Floor Press":1.8,"Dumbbell Floor Press":0.7,"Svend Press":0.3,"Landmine Squeeze Press":0.8,"Incline Push-Up":1.8,"Decline Push-Up":1.8,"Deficit Push-Up":1.8,"Archer Push-Up":1.8,"Clap Push-Up":1.8,"Multi Flight (Rear Delt)":0.8,"Multi Flight (Lateral Raise)":0.6,"Multi Flight (Front Raise)":0.6,"Lateral Raise Machine":0.7,"Reverse Pec Deck":0.8,"Face Pull":0.5,"Cable Rear Delt Fly":0.3,"Bent-Over Dumbbell Rear Delt Fly":0.25,"Seated Dumbbell Lateral Raise":0.3,"Lean-Away Lateral Raise":0.25,"Plate Front Raise":0.35,"Cable Front Raise":0.3,"Cable Y-Raise":0.2,"Barbell Upright Row":0.9,"Dumbbell Upright Row":0.35,"Behind-the-Neck Press":1.2,"Z Press":1.1,"Landmine Press (Two-Hand)":1.0,"Plate-Loaded Shoulder Press":1.3,"Iso-Lateral Shoulder Press":1.2,"Kettlebell Overhead Press":0.5,"Bradford Press":1.1,"Cuban Press":0.3,"Cable Shoulder Press":0.8,"Triceps Extension Machine":1.0,"Cable Kickback":0.25,"Dumbbell Kickback":0.25,"JM Press":1.2,"Tate Press":0.4,"Single-Arm Cable Pushdown":0.35,"Reverse-Grip Pushdown":0.8,"EZ Bar Overhead Extension":0.8,"Cross-Body Cable Extension":0.3,"Smith Machine Close-Grip Bench":1.5,"Seated Dip Machine":2.0,"Barbell Skull Crushers":1.0,"Bench Dips":2.0,"Diamond Push-Up":1.8,"Rack Pull":3.5,"Deficit Deadlift":3.0,"Trap Bar Deadlift":3.4,"Snatch-Grip Deadlift":2.8,"Seal Row":1.3,"Yates Row":1.8,"Meadows Row":0.8,"Kroc Row":0.8,"Landmine Row":1.5,"Chest Supported T-Bar Row":1.8,"Iso-Lateral Row":1.6,"Iso-Lateral High Row":1.4,"Iso-Lateral Low Row":1.5,"Iso-Lateral Pulldown":1.5,"Neutral Grip Lat Pulldown":1.3,"Reverse Grip Lat Pulldown":1.3,"Machine Lat Pulldown":1.3,"Machine Pullover":1.0,"Dumbbell Pullover":0.6,"Single-Arm Cable Row":0.7,"Rope Straight-Arm Pulldown":0.6,"Smith Machine Row":1.4,"Trap Bar Shrug":2.5,"Smith Machine Shrug":2.0,"Reverse Hyper":1.0,"Wide Grip Pull-Up":1.9,"Inverted Row":2.0,"Back Extension":1.5,"Hammer Curl":0.5,"Cross-Body Hammer Curl":0.45,"Rope Hammer Curl":0.7,"Concentration Curl":0.35,"Dumbbell Preacher Curl":0.35,"Cable Preacher Curl":0.7,"Bicep Curl Machine":0.8,"Reverse Curl (EZ Bar)":0.7,"High Cable Curl":0.35,"21s":0.7,"Wrist Curl":0.6,"Reverse Wrist Curl":0.4,"Pendulum Squat":2.5,"Belt Squat":2.5,"V-Squat Machine":2.5,"Horizontal Leg Press":3.5,"Vertical Leg Press":4.0,"Box Squat":2.6,"Pause Squat":2.4,"Safety Bar Squat":2.5,"Zercher Squat":2.0,"Overhead Squat":1.5,"Smith Machine Split Squat":1.0,"Smith Machine Lunge":1.0,"Barbell Lunge":1.4,"Dumbbell Lunge":0.6,"Reverse Lunge":0.6,"Lateral Lunge":0.5,"Barbell Step-Up":1.2,"Stiff-Leg Deadlift":2.4,"Standing Leg Curl":0.5,"Single-Leg Leg Extension":0.7,"Hip Abduction Machine":1.5,"Hip Adduction Machine":1.5,"Glute Kickback Machine":1.0,"Cable Glute Kickback":0.4,"Cable Pull-Through":1.2,"Barbell Glute Bridge":3.0,"Hip Thrust Machine":3.0,"Smith Machine Hip Thrust":3.0,"Leg Press Calf Raise":4.0,"Smith Machine Calf Raise":2.5,"Donkey Calf Raise":2.5,"Tibialis Raise":0.3,"Kettlebell Swing":0.8,"Power Clean":1.5,"Hang Clean":1.4,"Clean and Jerk":1.6,"Snatch":1.25,"Sissy Squat":1.5,"Nordic Hamstring Curl":1.5,"Single-Leg Calf Raise":1.5,"Ab Crunch Machine":1.2,"Torso Rotation Machine":1.0,"Cable Woodchopper":0.6,"Pallof Press":0.4,"Dumbbell Side Bend":0.5,"Landmine Rotation":0.5,"Decline Sit-Up":1.4,"Hanging Knee Raise":1.0,"Captain's Chair Leg Raise":0.9,"Toes-to-Bar":0.9,"Dragon Flag":1.0,"V-Up":1.0,"Bicycle Crunch":1.0,"Lying Leg Raise":0.9,"Barbell Flat Bench Press":2,"Barbell Incline Bench Press":1.75,"Barbell Decline Bench Press":2.1,"Close-Grip Bench Press":1.8,"Dumbbell Flat Press":.8,"Dumbbell Incline Press":.72,"Dumbbell Decline Press":.82,"Push-Up":1.8,"Weighted Push-Up":2,"Dips (Chest Bias)":2.2,"Weighted Dips":2.2,"Ring Dips":2,"Machine Chest Press":1.9,"Smith Machine Bench Press":2,
 "Barbell Overhead Press (Standing)":1.35,"Barbell Overhead Press (Seated)":1.4,"Push Press":1.7,"Dumbbell Shoulder Press (Seated)":.6,"Dumbbell Shoulder Press (Standing)":.55,"Arnold Press":.5,"Pike Push-Up":1.6,"Handstand Push-Up (Wall)":1.9,"Strict Handstand Push-Up":1.8,"Dumbbell Lateral Raise":.35,"Machine Shoulder Press":1.4,
 "Weighted Dips (Triceps Bias)":2.2,"Skull Crushers (EZ Bar)":1,"Triceps Pushdown":1,"Rope Pushdown":.9,
 "Conventional Deadlift":3.25,"Sumo Deadlift":3.25,"Barbell Bent Over Row":1.75,"Pendlay Row":1.7,"T-Bar Row":1.8,"Pull-Up":2,"Chin-Up":2.1,"Neutral Grip Pull-Up":2.05,"Weighted Pull-Up":2,"Weighted Chin-Up":2.1,"Chest-to-Bar Pull-Up":1.9,"Muscle-Up":1.7,"Single Arm Dumbbell Row":.9,"Seated Cable Row":1.75,"Lat Pulldown":1.6,"Barbell Shrug":3,"Dumbbell Shrug":1.1,
 "Barbell Curl":1,"EZ Bar Curl":1,"Dumbbell Curl":.45,"Ring Chin-Up":2,
 "Back Squat":2.75,"Front Squat":2.25,"Romanian Deadlift":2.5,"Goblet Squat":1,"Bulgarian Split Squat":.75,"Bodyweight Squat":2.5,"Pistol Squat":2.2,"Leg Press":5,"Hip Thrust":3.5,"Good Morning":1.5,"Hack Machine Squat":3.5,"Leg Extension":1.5,"Seated Leg Curl":1.2,"Lying Leg Curl":1.1,"Standing Calf Raise":3,
 "Sit-Up":1.2,"Crunch":1,"Hanging Leg Raise":.9,"Ab Wheel Rollout":1.2,"Russian Twist":.9,"Weighted Sit-Up":1.4,"Cable Crunch":1.5,
 /* 14 Oct: every lift now has its own ratio (no loose group defaults); machines/cables set lower because stacks read heavy */
 "Plate-Loaded Chest Press":2,"Pec Deck":1.2,"Cable Chest Fly":0.5,"Single-Arm Dumbbell Press":0.55,"Single-Arm Landmine Press":0.8,"Cable Lateral Raise":0.3,"Front Raise":0.3,"Rear Delt Machine":0.8,"Smith Machine OHP":1.4,"Dumbbell Skull Crushers":0.35,"Overhead Dumbbell Extension":0.5,"Single-Arm Overhead Extension":0.25,"Straight Bar Pushdown":1,"Overhead Cable Extension":0.9,"Machine Dip":2,"Chest Supported Dumbbell Row":0.75,"Incline Bench Dumbbell Row":0.75,"Renegade Row":0.5,"Close Grip Cable Row":1.75,"Wide Grip Cable Row":1.5,"Plate Loaded Row":2,"Machine Row":1.75,"Chest Supported Machine Row":1.75,"Straight Arm Pulldown":0.8,"Lat Prayer":0.8,"Cable Pullover":0.8,"Wide Grip Lat Pulldown":1.5,"Close Grip Lat Pulldown":1.6,"Single Arm Lat Pulldown":0.8,"Behind-The-Back Barbell Shrug":2.5,"Farmer's Carry":1.2,"Overhead Carry":0.6,"Machine Shrug":3,"Cable Upright Row":1,"Alternating Dumbbell Curl":0.45,"Incline Dumbbell Curl":0.4,"Spider Curl":0.4,"Drag Curl":0.9,"Zottman Curl":0.4,"Preacher Curl (EZ Bar)":0.9,"Machine Preacher Curl":1,"Cable Curl":0.9,"Rope Cable Curl":0.8,"Bayesian Cable Curl":0.4,"Hack Squat (Barbell)":2,"Dumbbell Step-Up":0.9,"Dumbbell Romanian Deadlift":1,"Single-Leg Romanian Deadlift":0.7,"Jump Squat":1.6,"Smith Machine Squat":2.75,"Single-Leg Press":2.5,"Walking Lunge (Weighted)":0.9,"Single-Leg Hip Thrust":1.5,"Glute Ham Raise":1.3,"Seated Calf Raise":2.5};
export const ELITE_GROUP={Chest:1.8,Shoulders:1,Triceps:1,Back:1.7,Biceps:.8,Legs:2.5,Core:1.2};
/* 14 Oct (Tom): harder — steeper curve, and each area = AVERAGE of your best score on every lift you did in it (last 90 days) */
export const STR_CURVE=0.6;
export const STR_TIERS=[{min:0,tier:"Bronze",c1:"#E7A56B",c2:"#9A5B2A",pips:1},{min:30,tier:"Silver",c1:"#E9EEF2",c2:"#8B97A3",pips:2},{min:60,tier:"Gold",c1:"#FBE08A",c2:"#B8860B",pips:3},{min:75,tier:"Diamond",c1:"#C8F3FF",c2:"#3C8FC7",pips:3},{min:85,tier:"Obsidian",c1:"#6E6A86",c2:"#1C1A26",pips:3},{min:95,tier:"Master",c1:"#E2C6FF",c2:"#6A2BD1",pips:3}];
export const strTier=v=>STR_TIERS.filter(t=>v>=t.min).pop();
export let _ssCache=null;
export function strengthScore(){const ws=wList(),key=ws.length+"|"+(ws[0]&&ws[0].end)+"|"+JSON.stringify(G().bw||[])+"|"+((S.profile||{}).sex||"");if(_ssCache&&_ssCache.key===key)return _ssCache.v;
  const lim=new Date(Date.now()-90*864e5).toISOString(),area={push:0,pull:0,legs:0},top={};let hasBW=(G().bw||[]).length>0;
  if(hasBW)ws.forEach(w=>{if(!w.end||w.end<lim)return;const bw=bwOn(w.end);if(!bw)return;(w.exercises||[]).forEach(x=>{
    const SL=strLifts(),k=Object.keys(SL).find(a=>SL[a][x.name]);if(!k)return;const tgt=SL[k][x.name];
    (x.sets||[]).forEach(st=>{const r=+st.reps||0;if(st.done===false||r<=0||r>12)return;const sc=Math.min(100,100*Math.pow(e1(ld(x.name,st,w.end),r)/(bw*tgt),STR_CURVE));if(sc>area[k]){area[k]=sc;top[k]=x.name}})})});
  const trained=Object.keys(area).filter(k=>area[k]>0),total=(area.push+area.pull+area.legs)/3;
  const v={hasBW,area:Object.fromEntries(Object.entries(area).map(([k,x])=>[k,Math.round(x)])),top,total:Math.round(total),trained:trained.length};_ssCache={key,v};return v}

/* faster curve than the player level: 40 XP to Level 1, then +40 each level (L5 = 600, L10 = 2,200, L20 = 8,400) */
export function strLvl(xp){let L=0,need=40,rem=xp;while(rem>=need){rem-=need;L++;need=40*(L+1)}return{L,into:rem,need,pct:rem/need*100}}

export const STR_SVG={
 push:`<circle cx="9" cy="4.5" r="2.5"/><path d="M9 7v6"/><circle cx="4.5" cy="12.5" r="1.5"/><path d="M7 13h6.5l3 3v5"/><path d="M2 16h13"/><path d="M4 16v5"/><path d="M13 16v5"/>`,
 pull:`<circle cx="11" cy="3.5" r="1.8"/><path d="M11 6l-5 6l3 5l-1 4"/><path d="M11 6.5l3.2 7.5"/><circle cx="15" cy="17" r="3.5"/><path d="M2 21h20"/>`,
 legs:`<circle cx="8.5" cy="6.5" r="3"/><circle cx="14.5" cy="3.5" r="1.5"/><path d="M10.5 9l-4.5 6l8 1l-2 5"/><path d="M11.5 8.5l2.5-2"/><path d="M3 21h18"/>`,
 core:`<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>`};
/* shiny metal: 3-stop rim gradient, glossy top highlight, bevel line and a sweeping shine clipped to the badge */
export const HEXO="50,3 95,28 95,82 50,107 5,82 5,28",HEXI="50,13 86,33 86,77 50,97 14,77 14,33";
export const HEXO_D="M"+HEXO.split(" ").join(" L")+" Z";
export function metalDefs(id,t){return `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.c1}"/><stop offset=".45" stop-color="${hexShade(t.c1,.35)}"/><stop offset=".55" stop-color="${t.c1}"/><stop offset="1" stop-color="${t.c2}"/></linearGradient>
  <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><polygon points="${HEXO}"/></clipPath>`}
/* GRIT (13 Oct, Tom: "hard-working and earned, not clean and shiny"). Shared SVG filters, injected once:
   fine dark grime speckle, light dings, and long brushed scratches. gritLayer(clip) lays them over a badge,
   clipped to its shape, plus a darkened worn rim. The old bright sweep is now a faint glint. */
export const GRIT_DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="uxGrime" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.2"/></filter>
  <filter id="uxDings" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 3.2 -2.25"/></filter>
  <filter id="uxScratch" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".012 .75" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 4.5 -3.05"/></filter>
  <filter id="uxBlotch" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.15"/></filter>
<filter id="uxTex" x="-10%" y="-10%" width="120%" height="120%"><!-- 26 Nov (Tom): smooth gradient, no grain — lighter through the middle, softly darker at the edges --><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b"/><feComposite in="SourceAlpha" in2="b" operator="arithmetic" k2="1" k3="-1" result="edge"/><feFlood flood-color="#000" flood-opacity=".5"/><feComposite in2="edge" operator="in" result="dk"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dk"/></feMerge></filter>
<filter id="uxFine" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="5"/><feColorMatrix type="saturate" values="0"/></filter>
<linearGradient id="uxShade" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
</defs></svg>`;

export const seedRng=str=>{let h=1779033703;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}};
export const CHINK_SPOTS=[[30,13],[70,15],[87,38],[88,70],[70,95],[31,95],[12,70],[12,38],[50,8],[50,101],[78,82],[22,82]];
export function chinks(seed){const r=seedRng(seed),n=2+Math.floor(r()*2),spots=CHINK_SPOTS.slice();let o="";
  for(let i=0;i<n;i++){const [x,y]=spots.splice(Math.floor(r()*spots.length),1)[0],ty=Math.floor(r()*4),a=r()*Math.PI,L=6+r()*7,dx=Math.cos(a)*L,dy=Math.sin(a)*L,f=v=>v.toFixed(1);
    if(ty===0)o+=`<path d="M${f(x)} ${f(y)} l${f(dx)} ${f(dy)}" stroke="#000" stroke-opacity=".42" stroke-width="1.6" stroke-linecap="round"/><path d="M${f(x+.9)} ${f(y+.9)} l${f(dx)} ${f(dy)}" stroke="#fff" stroke-opacity=".3" stroke-width=".8" stroke-linecap="round"/>`;
    else if(ty===1)o+=`<path d="M${f(x)} ${f(y)} q${f(2+r()*2)} ${f(.5)} ${f(3+r()*2)} ${f(1.5+r())} q${f(-1.5)} ${f(1.5)} ${f(-2.5)} ${f(2.5+r())} Z" fill="#000" fill-opacity=".26"/><path d="M${f(x)} ${f(y)} l${f(-3)} ${f(4)}" stroke="#fff" stroke-opacity=".28" stroke-width=".8"/>`;
    else if(ty===2)o+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3+r()*2)}" ry="${f(1.8+r()*1.2)}" transform="rotate(${f(a*57.3)} ${f(x)} ${f(y)})" fill="#000" fill-opacity=".22"/><path d="M${f(x-3)} ${f(y+1.6)} q3 2.2 6 0" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>`;
    else o+=`<path d="M${f(x)} ${f(y)} l${f(dx)} ${f(dy)} M${f(x+2)} ${f(y+1.2)} l${f(dx*.7)} ${f(dy*.7)}" stroke="#000" stroke-opacity=".32" stroke-width=".9" stroke-linecap="round"/>`}
  return o}
export const gritLayer=(clip,d,seed)=>`<g clip-path="url(#${clip})" pointer-events="none">
  <rect x="0" y="0" width="100" height="110" fill="url(#uxShade)"/>
  ${d?`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="4"/>`:""}</g>`;
export const shineLayer=(id,seed)=>`${gritLayer(id+"c",HEXO_D,seed)}<g clip-path="url(#${id}c)"><rect class="hx-shine" x="-60" y="-10" width="34" height="140" fill="#fff" opacity=".16" transform="skewX(-20)"/></g>`;
/* Strength badges (13 Oct v2, Tom): no texture. Rim = a darker shade of the badge's own colour, a soft top-to-bottom
   gradient on the face, a light top gloss, drop shadow (CSS) and a gentle sweeping shine. */
export const hexShade=(hex,f)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,n>>8&255,n&255].map(x=>Math.round(f<0?x*(1+f):x+(255-x)*f));return"#"+c.map(x=>x.toString(16).padStart(2,"0")).join("")};
export const hexClip=id=>`<clipPath id="${id}c"><polygon points="${HEXO}"/></clipPath>`;
export const glint=(id,si)=>`<g clip-path="url(#${id}c)"><rect class="hx-shine${si!=null?" seq":""}" style="--si:${si||0}" x="-60" y="-10" width="30" height="140" fill="#fff" opacity=".32" transform="skewX(-20)"/></g>`;
export function strHexBody(id,base,inner){return `<defs>${hexClip(id)}
    <linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hexShade(base,-.28)}"/><stop offset="1" stop-color="${hexShade(base,-.55)}"/></linearGradient>
    <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hexShade(inner,.14)}"/><stop offset="1" stop-color="${hexShade(inner,-.22)}"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}e" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#E4E7EC" stop-opacity=".55"/><stop offset="1" stop-color="#C9CED6" stop-opacity=".75"/></linearGradient></defs>
    <polygon points="${HEXO}" fill="url(#${id}o)"/><polygon points="${HEXI}" fill="url(#${id}i)"/>
    <polygon points="${HEXI}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>
    <polygon points="50,7 91,30 91,52 9,52 9,30" fill="url(#${id}g)" opacity=".7" clip-path="url(#${id}c)"/>
    <polygon points="${HEXO}" fill="none" stroke="url(#${id}e)" stroke-width="2.6" stroke-linejoin="round" clip-path="url(#${id}c)"/>`}
/* 26 Nov (Tom): lift badge icons — our own line art (drawn from Tom's reference poses), all three in the same style: Bench (side), Squat (front), Deadlift (front) */

export const STR_ICON={"push": {"vb": "0 0 48 48", "b": "<g transform=\"translate(4 2)\"><g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"3\"><circle cx=\"17\" cy=\"10\" r=\"5.5\"/><circle cx=\"8.5\" cy=\"27\" r=\"3.2\"/><path d=\"M12.5 25h14v4h-14z\"/><path d=\"M16 25V15.5M26.5 27H32.5V40h3.5\"/><path d=\"M4 33h24\"/><path d=\"M7 33v7M25 33v7M4 40h6M22 40h6\"/></g></g>"}, "legs": {"vb": "0 0 48 48", "b": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"3\"><circle cx=\"24\" cy=\"7.5\" r=\"4\"/><path d=\"M10.5 15h27\"/><rect x=\"6.5\" y=\"9\" width=\"4\" height=\"12\" rx=\"1.2\"/><rect x=\"37.5\" y=\"9\" width=\"4\" height=\"12\" rx=\"1.2\"/><path d=\"M16 15l3 4h10l3-4\"/><path d=\"M19 19l.5 9h9l.5-9\"/><path d=\"M19.5 28l-8 4 3 10h-3M28.5 28l8 4-3 10h3\"/></g>"}, "pull": {"vb": "0 0 48 48", "b": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"3\"><circle cx=\"24\" cy=\"6.5\" r=\"4\"/><path d=\"M19 13h10l-1 13h-8z\"/><path d=\"M17.5 14l-3.5 18M30.5 14l3.5 18\"/><path d=\"M10.5 32h27\"/><rect x=\"6.5\" y=\"26\" width=\"4\" height=\"12\" rx=\"1.2\"/><rect x=\"37.5\" y=\"26\" width=\"4\" height=\"12\" rx=\"1.2\"/><path d=\"M20.5 26l-1.5 16h-3M27.5 26l1.5 16h3\"/></g>"}};
export function areaBadge(k,c,v,size,si){const id="ab"+k+Math.random().toString(36).slice(2,6);
  return `<span class="ab" style="width:${size}px;height:${size*1.1}px"><svg viewBox="0 0 100 110" aria-hidden="true">${strHexBody(id,c,c)}
    ${STR_ICON[k]?`<svg x="20" y="24" width="60" height="60" viewBox="${STR_ICON[k].vb}" style="color:#fff">${STR_ICON[k].b}</svg>`:`<svg x="25" y="29" width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${STR_SVG[k]}</svg>`}${glint(id,si)}</svg></span>`}
/* overall badge (13 Oct, Tom): proper metal per tier — banded, polished rim, a deep metallic face, bright sweeping shine.
   [highlight, mid, dark] per tier. */
export const TIER_METAL={Bronze:["#FFD9B3","#C87A3C","#5E2C0E"],Silver:["#FFFFFF","#B8C0CB","#4E5663"],Gold:["#FFF4B8","#E3AE2A","#6E4A04"],
  Diamond:["#EFFFFF","#6CCBF2","#173F8C"],Obsidian:["#C9C4E6","#4B4763","#0E0C15"],Master:["#F6EBFF","#A866FF","#34107E"]};

export function scoreHex(v,size,si){const t=strTier(v),id="sh"+Math.random().toString(36).slice(2,7),mst=t.tier==="Master";
  return `<svg class="tt-hex emblem rkb" viewBox="0 0 100 110" width="${size}" height="${size*1.1}" aria-hidden="true" style="filter:drop-shadow(0 0 ${mst?12:8}px ${t.c1}${mst?"cc":"99"}) drop-shadow(0 6px 10px rgba(0,0,0,.4))"><defs>${metalDefs(id,t)}<radialGradient id="${id}r" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="${mst?"#7A3BEA":t.tier==="Gold"?"#F0BE3A":t.c2}"/><stop offset="1" stop-color="${t.tier==="Gold"?"#3A2700":"#05040a"}" stop-opacity=".9"/></radialGradient></defs>
    <polygon points="${HEXO}" fill="url(#${id}m)"/><polygon points="50,15 84,34 84,76 50,95 16,76 16,34" fill="url(#${id}r)"/><polygon points="50,15 84,34 84,76 50,95 16,76 16,34" fill="none" stroke="${t.c1}" stroke-width="2.5"/>
    <polygon points="50,15 84,34 84,52 16,52 16,34" fill="url(#${id}g)" opacity=".55"/>
    <text x="50" y="66" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="900" font-size="${v>=100?30:36}" fill="#fff">${v}</text>${shineLayer(id)}</svg>`}

export function pplType(exs,doneOnly){const c={push:0,pull:0,legs:0,core:0,cardio:0},st={push:0,pull:0,legs:0,core:0,cardio:0};(exs||[]).forEach(x=>{const t=PPL_OF[EX_GROUP[x.name]];if(!t)return;const n=(x.sets||[]).filter(s=>!doneOnly||s.done).length;if(doneOnly&&!n)return;c[t]++;st[t]+=n||1});const best=Object.keys(c).sort((a,b)=>c[b]-c[a]||st[b]-st[a])[0];return c[best]?best:null}
/* a day's colour: majority across every workout logged that day (13 Oct) */
export const dayColor=ws=>{const t=pplType(ws.flatMap(w=>w.exercises||[]).filter(x=>!["core","cardio"].includes(PPL_OF[EX_GROUP[x.name]])),true);return t?PPL[t].c:gymColor()};
export const sessColor=w=>{const t=pplType(w&&w.exercises,true);return t?PPL[t].c:gymColor()};
export const tplColor=t=>{if(!t)return gymColor();if(t.color)return t.color;const ty=pplType(t.exercises);if(ty)return PPL[ty].c;let h=0;for(const c of String(t.id||t.name))h=(h*31+c.charCodeAt(0))>>>0;const gc=gymColor(),alt=COLORS.filter(c=>c!==gc);return alt[h%alt.length]};
export function tplForWorkout(w){const T=G().templates||{};if(w&&w.tplId&&T[w.tplId])return T[w.tplId];const name=String((w&&w.name)||"").trim().toLowerCase();if(!name||name==="freestyle")return null;return Object.values(T).find((t:any)=>String(t.name||"").trim().toLowerCase()===name)||null}
export function trainColor(ws){const counts:any={};(ws||[]).forEach((w:any)=>{const tpl=tplForWorkout(w);const c=tpl?tplColor(tpl):(w&&w.color)||null;if(c)counts[c]=(counts[c]||0)+1});const best=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0];return best||dayColor(ws)}
export function recentTrainTemplates(n=5){const last:any={};wList().forEach((w:any)=>{const tpl=tplForWorkout(w);if(!tpl)return;const at=w.end||"";if(!last[tpl.id]||at>last[tpl.id])last[tpl.id]=at});return Object.values(G().templates||{}).filter((t:any)=>last[t.id]).sort((a:any,b:any)=>String(last[b.id]).localeCompare(String(last[a.id]))).slice(0,n)}
export function planFor(k){const P=G().plan||{};const dates=P.dates||{};if(k in dates)return dates[k];const e=(P.weekly||{})[parse(k).getDay()];if(!e)return null;if(typeof e==="string")return e;return k>=(e.from||"")?e.id:null}

export const k0 = (v) => v || 0;

export function statsFor(ws){let reps=0,vol=0,time=0,sets=0;ws.forEach(w=>{time+=new Date(w.end)-new Date(w.start);(w.exercises||[]).forEach(x=>x.sets.forEach(s=>{if(s.done){reps+=+s.reps||0;vol+=ld(x.name,s,w.end)*(+s.reps||0);sets++}}))});return{reps,vol,time,sets,sessions:ws.length}}
/* ===== Gym front page: Form strip + Beat last month (11 Nov, Tom) ===== */
/* best E1RM per exercise within a list of workouts */
export function bestE1Map(ws){const m={};ws.forEach(w=>(w.exercises||[]).forEach(x=>{const k=exKind(x.name);if(k==="cardio"||k==="hold")return;(x.sets||[]).forEach(s=>{if(!s.done||!(+s.reps>0)||+s.reps>12)return;const v=e1(ld(x.name,s,w.end),+s.reps);if(v>(m[x.name]||0))m[x.name]=v})}));return m}
/* ===== Progression rating (11 Nov, Tom) =====
   Rolling rating: window = min(30, floor(day/2)) days vs the same before (grows from 15 v 15 to 30 v 30 by day 60).
   Score = sessions 40% + weight lifted 30% + strength (avg best-E1RM change on lifts done in both windows, ×4) 30%, each capped ±40%.
   7 tiers: ▲▲▲ Flying · ▲▲ Climbing · ▲ Improving · + Maintaining · ▼ Dipping · ▼▼ Dropping · ▼▼▼ Sliding.
   Bands: weekly ±5/15/35, monthly ±3/10/25. Maintaining counts as a win (green). */
export const DMS=864e5,RT_W={ses:.4,kg:.3,str:.3},RT_CAP=40,RT_WEEK=[5,15,35],RT_MONTH=[3,10,25];
export const RT_NAME={3:"Flying",2:"Climbing",1:"Improving",0:"Maintaining","-1":"Dipping","-2":"Dropping","-3":"Sliding"};
export function gymDay0(){const ws=wList();if(!ws.length)return null;const f=new Date(ws[ws.length-1].end);return new Date(f.getFullYear(),f.getMonth(),f.getDate())}
export function gymRating(L,bands){const now=Date.now(),ws=wList(),inW=(a,b)=>ws.filter(w=>{const t=new Date(w.end).getTime();return t>now-a*DMS&&t<=now-b*DMS});
  const A=inW(L,0),B=inW(2*L,L),sa=statsFor(A),sb=statsFor(B),ea=bestE1Map(A),eb=bestE1Map(B);
  const both=Object.keys(ea).filter(k=>eb[k]>0),str=both.length?both.reduce((t,k)=>t+(ea[k]/eb[k]-1),0)/both.length*100:null;
  const pct=(a,b)=>b>0?(a/b-1)*100:null,cap=v=>v==null?null:Math.max(-RT_CAP,Math.min(RT_CAP,v));
  const M=[{k:"ses",lbl:"Sessions",v:pct(sa.sessions,sb.sessions),now:sa.sessions},{k:"kg",lbl:"Weight lifted",v:pct(sa.vol,sb.vol),now:sa.vol},{k:"str",lbl:"Strength",v:str,n:both.length}];
  const last=ws.length?new Date(ws[0].end).getTime():0,gap=last?Math.floor((now-last)/DMS):null,away=gap!=null&&gap>=14;
  if(!B.length)return{none:true,M,gap,away,A:A.length};
  let wt=0,sc=0;M.forEach(m=>{if(m.v==null)return;const v=cap(m.k==="str"?m.v*4:m.v);sc+=v*RT_W[m.k];wt+=RT_W[m.k]});
  const score=wt?sc/wt:0,a=Math.abs(score),n=a<bands[0]?0:a<bands[1]?1:a<bands[2]?2:3,tier=score<0?-n:n;
  return{score,tier,M,gap,away,A:A.length,L}}
/* ▲▲▲ … + … ▼▼▼ */
export const rtArrows=t=>t===0?"+":(t>0?"▲":"▼").repeat(Math.abs(t));
export const rtCls=t=>t>0?"up":t<0?"down":"flat";
export function rtScale(t){return `<div class="rt-scale">${[-3,-2,-1,0,1,2,3].map(i=>`<span class="${rtCls(i)} ${i===t?"on":""}">${rtArrows(i)}</span>`).join("")}</div>`}

export const KEEP_ZONES=[[0,"Cooling off","#C9663A"],[40,"Warming up","#E3A948"],[75,"Nearly there","#C9B33D"],[95,"Keeping it up","#3FA58A"],[115,"Strong","#2F9E6B"],[140,"On fire","#E0572B"]];
export function keepMeter(off){off=off||0;const goal=Math.max(1,+wkGoals().gym||3),t=addDays(today(),-off),days=new Set(wList().map(w=>keyOf(new Date(w.end))));
  let got=0,exp=0;for(let d=0;d<28;d++){const w=1-0.6*d/27;exp+=w*goal/7;if(days.has(keyOf(addDays(t,-d))))got+=w}
  return{v:got/exp*100,step:100/exp,goal,n:[...Array(28)].filter((_,d)=>days.has(keyOf(addDays(t,-d)))).length}}

export const BEAT_GRIT=10,BEAT_ALL=25;

export function gymSameDayLastMonth(t){const lastPrev=new Date(t.getFullYear(),t.getMonth(),0),endThis=new Date(t.getFullYear(),t.getMonth()+1,0);
  if(t.getDate()===endThis.getDate())return lastPrev;return new Date(t.getFullYear(),t.getMonth()-1,Math.min(t.getDate(),lastPrev.getDate()))}

export let _gymDayKey = keyOf(new Date());

export const RING_OPTS={sessions:{n:"Visits",u:1,d:"1 segment = 1 session"},reps:{n:"Reps",u:100,d:"1 segment = 100 reps"},vol:{n:"Weight",u:100,d:"1 segment = 100 kg"},sets:{n:"Sets",u:10,d:"1 segment = 10 sets"},time:{n:"Time",u:60,d:"1 segment = 1 hour"},prs:{n:"PRs",u:1,d:"1 segment = 1 PR"},xp:{n:"Gym XP",u:100,d:"1 segment = 100 XP"}};
export const RING_DEF=["sessions","reps","vol"];
export function gymRings(){const r=(S.profile||{}).gymRings;return Array.isArray(r)&&r.length===3&&r.every(k=>RING_OPTS[k])?r:RING_DEF}
export function ringStats(ws){const b=statsFor(ws);let cardio=0,prs=0,xp=0;ws.forEach(w=>{prs+=realPrs(w);xp+=wXP(w);(w.exercises||[]).forEach(x=>{if(exKind(x.name)==="cardio")x.sets.forEach(s=>{if(s.done)cardio+=+s.min||0})})});return{...b,time:Math.round(b.time/60000),cardio,prs,xp}}
export function ringVal(k,v){v=Math.round(v);if(k==="time")return v>=60?Math.floor(v/60)+"h"+(v%60?(""+v%60).padStart(2,"0"):""):v+"m";if(k==="cardio")return v+"m";if(k==="vol")v=Math.round(v*UF());return v>=10000?(Math.round(v/100)/10).toLocaleString("en-GB")+"k":v.toLocaleString("en-GB")}
/* 29 Nov (Tom): the gym rings can compare by WEEK or MONTH (profile.gymRingPeriod "w" | "m", default month).
   Week: this week (Mon → today) vs last week; the tick = where you were on the same weekday last week.
   First period (nothing logged in the period before) = full rings that "set the standard"; comparing starts the next period. */
export const gymPeriod=()=>((S.profile||{}).gymRingPeriod==="w"?"w":"m");
export function gymMonthCmp(){const t=today(),tk=keyOf(t),all=wList(),P=gymPeriod(),inR=(w,a,b)=>{const k=keyOf(new Date(w.end));return k>=a&&k<=b};
  let cs,ps,pe,ek,lm,E;
  if(P==="w"){const mon=monOf(t);cs=keyOf(mon);ps=keyOf(addDays(mon,-7));pe=keyOf(addDays(mon,-1));E=addDays(t,-7);ek=keyOf(E);lm=null}
  else{lm=new Date(t.getFullYear(),t.getMonth()-1,1);cs=keyOf(new Date(t.getFullYear(),t.getMonth(),1));ps=keyOf(lm);pe=keyOf(new Date(t.getFullYear(),t.getMonth(),0));E=gymSameDayLastMonth(t);ek=keyOf(E)}
  const cw=all.filter(w=>w.end&&inR(w,cs,tk)),lw=all.filter(w=>w.end&&inR(w,ps,pe)),cur=ringStats(cw),last=ringStats(lw),then=ringStats(lw.filter(w=>keyOf(new Date(w.end))<=ek));
  const gc=(T().v["gr1"]||T().gc),SC=[T().v["gr0"]||mix(gc,45,"#FFD9B8"),gc,T().v["gr2"]||mix(gc,62,"#2a0d02")],first=!lw.length;
  const rows=gymRings().map((k,i)=>[k,RING_OPTS[k].n,SC[i]]).map(([k,n,c])=>{const l=last[k]||0,q=l?cur[k]/l:0;return{k,n,c,cur:cur[k],last:l,then:then[k],q,ahead:cur[k]>=then[k]&&cur[k]>0}});
  const anyLog=cur.sessions>0,rr=rows.filter(r=>r.then>0),pv=rr.length?rr.reduce((a,r)=>a+Math.min(1,r.cur/r.then),0)/rr.length:(anyLog?1:0);
  return{rows,E,lm,P,first,stars:first?0:!anyLog?0:pv>=1?3:pv>=.5?2:1}}

export function nextNice(v,min){let t=min;while(t<=v){const e=Math.pow(10,Math.floor(Math.log10(t))),m=t/e;t=m<2?2*e:m<5?5*e:10*e}return t}

export function beatGrit(){const ws=wList();if(!ws.length)return 0;const first=new Date(ws[ws.length-1].end),t=today();let g=0;
  for(let m=new Date(first.getFullYear(),first.getMonth()+1,1);m<new Date(t.getFullYear(),t.getMonth(),1);m=new Date(m.getFullYear(),m.getMonth()+1,1)){
    const mk=keyOf(m).slice(0,7),pk=keyOf(new Date(m.getFullYear(),m.getMonth()-1,1)).slice(0,7),c=statsFor(ws.filter(w=>(w.end||"").slice(0,7)===mk)),l=statsFor(ws.filter(w=>(w.end||"").slice(0,7)===pk));
    if(!l.sessions)continue;let b=0;["sessions","sets","reps","vol","time"].forEach(k=>{if(c[k]>=l[k]&&l[k]>0)b++});g+=b*BEAT_GRIT+(b===5?BEAT_ALL:0)}
  return g}

export function allStats(){const ws=wList();let reps=0,vol=0,time=0,sets=0;ws.forEach(w=>{time+=new Date(w.end)-new Date(w.start);(w.exercises||[]).forEach(x=>x.sets.forEach(s=>{if(s.done){reps+=+s.reps||0;vol+=ld(x.name,s,w.end)*(+s.reps||0);sets++}}))});
  const days=[...new Set(ws.map(w=>keyOf(new Date(w.end))))].sort();let best=0,run=0,prev=null;days.forEach(k=>{run=prev&&keyOf(addDays(parse(prev),1))===k?run+1:1;best=Math.max(best,run);prev=k});
  return{reps,vol,time,sets,sessions:ws.length,streak:best}}
/* 26 Nov (Tom): Stats → Gym ring history. Every finished month drawn as the LIFT rings (your 3 chosen stats),
   where a full ring = the month before's total (same rules as live: whole segments, laps when beaten). Newest first. */
export const LAP_GOLD=["#FFE08A","#F5C542","#C98E12"];/* inner → outer */

export function gymRingMonthSVG(rows,plain){const R=[96,110,124],SW=12,cx=132;
  return `<svg viewBox="0 0 264 264" aria-hidden="true"><g transform="rotate(-90 ${cx} ${cx})">${rows.map((r,i)=>{const unit=RING_OPTS[r.k].u,seg=Math.max(1,Math.ceil(r.last/unit)),full=seg*unit,q=(r.last>0&&r.cur>=r.last)?Math.max(1,Math.floor(r.cur/unit)*unit/full):Math.floor(r.cur/unit)*unit/full,rad=R[i],L=2*Math.PI*rad,laps=Math.floor(q),fr=q-laps;
    const arc=(f,col)=>f>0?`<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" style="stroke:${col}" stroke-width="${SW}" stroke-dasharray="${(L*Math.min(f,1)).toFixed(2)} ${L.toFixed(2)}"/>`:"";
    const Gcol=plain?r.c:LAP_GOLD[i],fill=laps>=1?arc(1,Gcol)+(fr>0?arc(fr,mix(Gcol,50,"#fff")):""):arc(fr,r.c);
    let tk="";if(seg<=60)for(let k=0;k<seg;k++){const t=2*Math.PI*k/seg;tk+=`<line x1="${(cx+(rad-SW/2)*Math.cos(t)).toFixed(1)}" y1="${(cx+(rad-SW/2)*Math.sin(t)).toFixed(1)}" x2="${(cx+(rad+SW/2)*Math.cos(t)).toFixed(1)}" y2="${(cx+(rad+SW/2)*Math.sin(t)).toFixed(1)}"/>`}
    return `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" style="stroke:${r.c};stroke-opacity:.22" stroke-width="${SW}"/><g filter="url(#uxTex)">${fill}</g><g style="stroke:${mix(laps>=1&&!plain?LAP_GOLD[i]:r.c,50,"#000")};stroke-width:${seg>24?1.4:2.4}">${tk}</g>`}).join("")}</g></svg>`}

export function exAgg(){const m={};wList().forEach(w=>(w.exercises||[]).forEach(x=>{const o=m[x.name]||(m[x.name]={name:x.name,sessions:0,sets:0,reps:0,vol:0,bestE:0,last:""});o.sessions++;if(w.end>o.last)o.last=w.end;x.sets.forEach(s=>{if(!s.done)return;o.sets++;o.reps+=+s.reps||0;const k=ld(x.name,s,w.end);o.vol+=k*(+s.reps||0);if(s.reps<=12&&k>0)o.bestE=Math.max(o.bestE,e1(k,s.reps))})}));return Object.values(m)}

const blankSet=st=>!!st&&!st.done&&(st.kg===""||st.kg==null)&&(st.reps===""||st.reps==null)&&!st.min&&!st.km&&!st.sec;
export const isAutoBlank=st=>!!st&&!!st.auto&&blankSet(st);
export function ensureTrailing(x){
  if(!x.sets)x.sets=[];
  x.sets=x.sets.filter(st=>!(st&&st.auto&&blankSet(st)));
  const minKeep=Array.isArray(x.tpl)&&x.tpl.length?x.tpl.length:0;
  if(minKeep)while(x.sets.length>minKeep){const last=x.sets[x.sets.length-1];if(last&&!last.user&&blankSet(last))x.sets.pop();else break}
  if(!x.sets.length)x.sets.push({kg:"",reps:"",done:false});
}
/** HTML-era musSheet � RN UI is MusSheetBody in screens/gym/MuscleMap.tsx */
export function musSheet(_k) { return null; }
/** HTML-era strengthCard � RN UI is StrengthCard in screens/gym/StrengthUI.tsx */
export function strengthCard() { return null; }
