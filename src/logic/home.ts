/* HOME-A domain logic — ported from UpliftXP-prototype.html */
// @ts-nocheck — prototype maths ported verbatim; `any` is the project convention (PORTING.md).
import {
  S, G, render, renderModal, SKILLS_ON, TRACK_ON, FOOD_ON, CRAFT_ON,
  keyOf, parse, addDays, today, MON, MONTHS, DAYS, pad,
  coinTxt, esc, uid, lvl, allSessions, weekKey, XP_SESSION,
  localStorage, saveLocal, toast,
} from "../core";
import { mix } from "../theme/color";
import { wList as gymWList } from "./gym";

/* Cross-domain imports by prototype name (habits / gym). Fallbacks until those ports land. */
let active: any = () => [];
let dayResult: any = (_k?: string) => null;
let stats: any = (_h?: any) => ({ xpBy: {}, total: 0, todayXp: 0, best: 0, doneToday: false, mastered: false, ever: false });
let DAY_WIN_XP = 10;
let wList: any = gymWList;
let wXP: any = (_w?: any) => 0;
let e1: any = (kg: number, r: number) => kg * (1 + r / 30);
let ld: any = (_n?: any, st?: any) => +((st && st.kg) || 0);
let bwOn: any = () => 0;
let ELITE: any = {};
let STR_CURVE = 0.6;
let STR_TIERS: any[] = [
  { min: 0, tier: "Bronze", c1: "#E7A56B", c2: "#9A5B2A", pips: 1 },
  { min: 30, tier: "Silver", c1: "#E9EEF2", c2: "#8B97A3", pips: 2 },
  { min: 60, tier: "Gold", c1: "#FBE08A", c2: "#B8860B", pips: 3 },
  { min: 75, tier: "Diamond", c1: "#C8F3FF", c2: "#3C8FC7", pips: 3 },
  { min: 85, tier: "Obsidian", c1: "#6E6A86", c2: "#1C1A26", pips: 3 },
  { min: 95, tier: "Master", c1: "#E2C6FF", c2: "#6A2BD1", pips: 3 },
];
let realPrs: any = (w: any) => (w.prs || []).filter((p: any) => p.real !== false).length;
let planFor: any = (_k?: string) => null;
let metalDefs: any = (id: string, t: any) =>
  `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.c1}"/><stop offset="1" stop-color="${t.c2}"/></linearGradient><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
let HEXO = "50,3 95,28 95,82 50,107 5,82 5,28";
let shineLayer: any = (_id?: string) => "";
let beatGrit: any = () => 0;
let allStats: any = () => ({ sessions: 0, sets: 0, reps: 0, vol: 0, time: 0, streak: 0 });
let fmtKg: any = (v: number) => (Math.round(v * 10) / 10).toLocaleString("en-GB");
let fmtDur: any = (ms: number) => { const m = Math.max(0, Math.round(ms / 60000)); return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + pad(m % 60) + "m"; };
let wVol: any = (_w?: any) => 0;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const H = require("./habits");
  if (H.active) active = H.active;
  if (H.dayResult) dayResult = H.dayResult;
  if (H.stats) stats = H.stats;
  if (H.DAY_WIN_XP != null) DAY_WIN_XP = H.DAY_WIN_XP;
} catch (_) { /* HABITS port */ }
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const GYM = require("./gym");
  if (GYM.wList) wList = GYM.wList;
  if (GYM.wXP) wXP = GYM.wXP;
  if (GYM.e1) e1 = GYM.e1;
  if (GYM.ld) ld = GYM.ld;
  if (GYM.bwOn) bwOn = GYM.bwOn;
  if (GYM.ELITE) ELITE = GYM.ELITE;
  if (GYM.STR_CURVE != null) STR_CURVE = GYM.STR_CURVE;
  if (GYM.STR_TIERS) STR_TIERS = GYM.STR_TIERS;
  if (GYM.realPrs) realPrs = GYM.realPrs;
  if (GYM.planFor) planFor = GYM.planFor;
  if (GYM.metalDefs) metalDefs = GYM.metalDefs;
  if (GYM.HEXO) HEXO = GYM.HEXO;
  if (GYM.shineLayer) shineLayer = GYM.shineLayer;
  if (GYM.beatGrit) beatGrit = GYM.beatGrit;
  if (GYM.allStats) allStats = GYM.allStats;
  if (GYM.fmtKg) fmtKg = GYM.fmtKg;
  if (GYM.fmtDur) fmtDur = GYM.fmtDur;
  if (GYM.wVol) wVol = GYM.wVol;
} catch (_) { /* GYM port */ }

/* Switched-off features — neutral stubs. */
const craftXP = (): number => 0; /* CRAFT_ON */
const foodXP = (): number => 0; /* FOOD_ON */
const nSucc = (_k?: any): boolean => false; /* FOOD_ON */
const nDay = (_k?: any): any[] => []; /* FOOD_ON */
const nTot = (_r?: any): any => ({ kcal: 0, p: 0, c: 0, f: 0 }); /* FOOD_ON */
const F = (): any => ({ goals: { kcal: 0 } }); /* FOOD_ON */
const nWTot = (_k?: any): number => 0; /* FOOD_ON */
const nWGoal = (): number => 0; /* FOOD_ON */
const nOnK = (_t?: any, _g?: any): boolean => false; /* FOOD_ON */
const CR = (): any => ({ sessions: {}, skills: {}, run: null }); /* CRAFT_ON */
const crElapsed = (_r?: any): number => 0; /* CRAFT_ON */
const crDur = (sec: number): string => { const m = Math.round((sec || 0) / 60); return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + pad(m % 60) + "m"; }; /* CRAFT_ON */
const fmtMin = (m: number): string => { m = Math.round(m || 0); return m < 60 ? m + "m" : Math.floor(m / 60) + "h " + pad(m % 60) + "m"; };

/** Resolve CSS colour tokens used in SVG builders. */
export const tok = (c: string, t?: any) => {
  if (!c) return c;
  if (c === "var(--g-c)" || c === "var(--h-c)" || c === "var(--n-c)" || c === "var(--k-c)" || c === "var(--s-c)" || c === "var(--accent)" || c === "var(--muted)") {
    const map: any = { "var(--g-c)": t?.gc || "#EE5423", "var(--h-c)": t?.hc || "#2F9E6B", "var(--n-c)": t?.nc || "#5B9BD5", "var(--k-c)": t?.kc || "#E3A21A", "var(--s-c)": t?.sc || "#E3A21A", "var(--accent)": t?.accent || "#D85A30", "var(--muted)": t?.muted || "#6D6A63" };
    return map[c];
  }
  return c;
};
const dkMix = (c: string) => { const base = tok(c); return c === "var(--g-c)" ? mix(base, 80, "#5a5a5a") : mix(base, 94, "#000"); };
const ltMix = (c: string) => mix(tok(c), 72, "#fff");



export const BOOT_AT = Date.now();
export function checkLevelUp() {
  if (Date.now() - BOOT_AT < 2500 || !S.loaded || !S.skLoaded) return;
  const L = playerLvl(playerXP().total).L;
  let seen: any = null;
  try { seen = localStorage.getItem("upliftxp-seenL"); } catch (e) {}
  if (seen === null || L < +seen) { try { localStorage.setItem("upliftxp-seenL", String(L)); } catch (e) {} return; }
  if (L > +seen) {
    let g = 0;
    for (let l = +seen + 1; l <= L; l++) g += levelGrit(l);
    try { localStorage.setItem("upliftxp-seenL", String(L)); } catch (e) {}
    setTimeout(() => toast(`Level up! You're Level ${L}. +${coinTxt(g)}`), 700);
  }
}


/* ---------- to-do list (Home) ---------- */
export const todosShown = () => { const tk = keyOf(today()); return (S.todos || []).filter((t: any) => !t.done || t.doneAt === tk); };
export function refreshTodos() { render(); }
export function jrSync(k: any) {
  if (S._jrText != null) k.text = S._jrText;
  if (S._jrTitle != null) k.title = S._jrTitle;
  if (S._jrDate) k.date = S._jrDate;
}
export function persistJournal() { saveLocal(); }
export function persistTodos() {
  const tk = keyOf(today());
  (S.todos || []).filter((t: any) => t.done && t.doneAt).forEach((t: any) => {
    S.todoHist = (S.todoHist || []).filter((h: any) => h.id !== t.id);
    S.todoHist.push({ id: t.id, text: t.text, doneAt: t.doneAt });
  });
  S.todoHist = (S.todoHist || []).filter((h: any) => (S.todos || []).some((t: any) => t.id === h.id && t.done) || h.doneAt !== tk).slice(-500);
  S.todos = (S.todos || []).filter((t: any) => !t.done || t.doneAt === tk);
  refreshTodos();
  saveLocal();
}
export function saveTdEdit() {
  if (!S.tdEdit) return;
  const id = S.tdEdit, v = String(S.tdEditText || "").trim();
  S.tdEdit = null; S.tdEditText = null;
  const t = (S.todos || []).find((x: any) => x.id === id);
  if (t && v && v !== t.text) { t.text = v.slice(0, 80); persistTodos(); }
  render();
}
export function addTodo(text?: string) {
  const v = String(text != null ? text : (S.tdNew || "")).trim();
  if (!v) return;
  S.todos = [...(S.todos || []), { id: "td" + uid(), text: v.slice(0, 80), done: false }];
  S.tdNew = "";
  persistTodos();
}
export function persistProfile() { render(); saveLocal(); }
export function persistIdentity() { render(); saveLocal(); }
export function newTreeId() { return "t" + uid(); }
export function cloneTree(t: any) { return JSON.parse(JSON.stringify(t)); }
export function reorderTodos(openIds: string[]) {
  const all = S.todos || [];
  const open = openIds.map((id) => all.find((t: any) => t.id === id)).filter(Boolean);
  S.todos = [...open, ...all.filter((t: any) => !openIds.includes(t.id))];
  persistTodos();
}


export const LVL_STEP=70;
export function dayWinCount(){const hs=active();if(!hs.length)return 0;let first=null;hs.forEach(h=>{const a=[h.start,...(h.days||[])].filter(Boolean).sort()[0];if(a&&(!first||a<first))first=a});if(!first)return 0;
  const tk=keyOf(today());let n=0;for(let d=parse(first);keyOf(d)<=tk;d=addDays(d,1)){const r=dayResult(keyOf(d));if(r&&r.won)n++}return n}
/* Day-win streak (13 Oct, Tom): consecutive days you won (hit the win line). Today counts once won; until then the
   streak still stands from yesterday. Best = longest run ever. */
/* Day-win streak (14 Oct, Tom): same rule as habit streaks — one missed day is "held" (hatched, streak doesn't grow
   but doesn't break); a second miss in a row breaks it. Today counts once won; an unwon today is still open. */
export function dayWinHist(){const hs=active();if(!hs.length)return{cur:0,best:0,st:{}};let first=null;hs.forEach(h=>{const a=[h.start,...(h.days||[])].filter(Boolean).sort()[0];if(a&&(!first||a<first))first=a});if(!first)return{cur:0,best:0,st:{}};
  const tk=keyOf(today()),st={};let run=0,best=0,miss=0;
  for(let d=parse(first);keyOf(d)<=tk;d=addDays(d,1)){const k=keyOf(d),r=dayResult(k),w=!!(r&&r.won);
    if(w){run++;miss=0;best=Math.max(best,run);st[k]="won"}
    else if(k===tk){st[k]=miss===1&&run?"risk":"open"}
    else{miss++;if(miss===1&&run){st[k]="held"}else{if(miss===2){const pk=keyOf(addDays(d,-1));if(st[pk]==="held")st[pk]="miss"}run=0;st[k]="miss"}}}
  return{cur:run,best,st,holding:st[tk]==="risk"}}
export function dayWinStreak(){const h=dayWinHist();return{cur:h.cur,best:h.best,holding:h.holding}}
/* Daily habit XP cap (14 Oct, Tom): only your best HAB_XP_CAP habit ticks each day earn XP (and Gold).
   Extra habits still track, keep streaks and count for Win the day; they just don't add XP. Stops farming XP with lots of tiny habits. */
export const HAB_XP_CAP=5; /* back on (14 Oct, Tom: gym must be the biggest XP earner) — best 5 ticks a day earn XP */
export function habitAward(H){H=H||S.habits;const by={};Object.values(H).forEach(h=>{if(h.deleted)return;const xb=stats(h).xpBy;for(const k in xb)(by[k]=by[k]||[]).push([h.id,xb[k]])});
  const byDay={},award={},n={};let total=0,ticks=0;
  for(const k in by){const a=by[k].sort((p,q)=>q[1]-p[1]);n[k]=a.length;byDay[k]=0;a.forEach(([id,x],i)=>{const g=i<HAB_XP_CAP?x:0;award[id+"|"+k]=g;byDay[k]+=g;total+=g;if(i<HAB_XP_CAP)ticks++})}
  return{byDay,award,n,total,ticks}}
export function playerXP(){
  let habits=habitAward().total+dayWinCount()*DAY_WIN_XP;
  let skills=craftXP();if(SKILLS_ON)Object.values(S.trees).forEach(t=>{skills+=allSessions(t).length*XP_SESSION});
  let gym=cardioXP()+focusXP();/* 26 Nov: focus XP counted here for now */Object.values(S.gym.workouts).forEach(w=>{gym+=wXP(w)});
  const food=foodXP(),challenges=challengeXP();return{habits,skills,gym,food,challenges,total:habits+skills+gym+food+challenges}}
export function playerLvl(xp){let L=0,need=LVL_STEP,rem=xp;while(rem>=need){rem-=need;L++;need=LVL_STEP*(L+1)}return{L,into:rem,need,pct:need?rem/need*100:0}}

/* ranks: title + emblem tier by player level */
/* 10 ranks (12 Oct, Tom's picks). Two ranks per metal tier; chevrons show 1st/2nd rank in the tier. */
/* Player rank (12 Oct, Tom): game-style divisions. Each metal has I → II → III (I is the entry division, 1 chevron; III has 3 — flipped 12 Oct so chevrons add as you level),
   same metals as strength: Bronze, Silver, Gold, Diamond, Obsidian, Master. The title (Rookie… Master) still shows beside it. */
export const RANK_TITLES=[[0,"Rookie"],[3,"Grinder"],[6,"Hustler"],[10,"Committed"],[15,"Relentless"],[20,"Machine"],[27,"Elite"],[35,"Titan"],[45,"Champion"],[60,"Master"]];
export const RANK_MINS=[0,2,4, 6,8,10, 13,16,19, 22,26,30, 34,39,44, 50,55,60];
export const RANKS=RANK_MINS.map((min,i)=>{const t=STR_TIERS[Math.floor(i/3)],div=["I","II","III"][i%3];return{min,tier:t.tier,div,c1:t.c1,c2:t.c2,pips:i%3+1,name:t.tier+" "+div,get title(){return RANK_TITLES.filter(r=>min>=r[0]).pop()[1]}}});
/* Rank Points (14 Oct, Tom). XP drives Level + title (lifetime). RANK is driven by Rank Points (RP) from WINS over the past 30 days (rolling).
   On the last day of each month the rank is saved as that month's badge. */
export const RP={habits:8,food:8,perfect:5,liftMult:2,sessMax:200};
export const RP_WINDOW=30;
export const RP_MIN_GOAL=3;
/* Gym RP = STRENGTH (lifting score x 2, max 200) + SESSIONS (days trained in the last 30 / (weekly gym goal x 30/7), max 200). Gym = biggest source (~400 of ~1,030).
   For rank, the goal counts as at least 3/week so setting it to 1 can't max it out. (14 Oct, Tom) */
/* Gym RP (14 Oct, Tom): not from sets — from STRENGTH. Lifting score = average, over every lift you did in the window,
   of your best 100 × (E1RM ÷ bodyweight ÷ elite ratio)^0.6 (capped 100), using the ELITE ratio table (women ×0.75 — first pass).
   Sets of 1–12 reps. Gym RP = lifting score × 3 (max 300, same as habits or nutrition). Skip the gym for 30 days and it falls to 0. */
export const MRANK_MINS=[0,40,80, 130,180,230, 290,350,410, 480,550,620, 690,760,830, 880,920,960];
export const MRANKS=RANKS.map((r,i)=>({...r,min:MRANK_MINS[i]}));
const _lsCache={};
export function liftScore(end){const ek=keyOf(end),sk=keyOf(addDays(end,-(RP_WINDOW-1))),ws=wList(),key=ek+"|"+ws.length+"|"+(ws[0]&&ws[0].end)+"|"+JSON.stringify(G().bw||[])+"|"+((S.profile||{}).sex||"");
  if(_lsCache[ek]&&_lsCache[ek].key===key)return _lsCache[ek].v;const fx=(S.profile&&S.profile.sex==="female")?0.75:1,best={};
  ws.forEach(w=>{if(!w.end)return;const k=keyOf(new Date(w.end));if(k<sk||k>ek)return;const bw=bwOn(w.end);if(!bw)return;
    (w.exercises||[]).forEach(x=>{const el=ELITE[x.name];if(!el)return;(x.sets||[]).forEach(st=>{const r=+st.reps||0;if(st.done===false||r<=0||r>12)return;
      const sc=Math.min(100,100*Math.pow(e1(ld(x.name,st,w.end),r)/(bw*el*fx),STR_CURVE));if(!(best[x.name]>=sc))best[x.name]=sc})})});
  const L=Object.values(best),v={score:L.length?Math.round(L.reduce((a,b)=>a+b,0)/L.length):0,lifts:L.length,best};_lsCache[ek]={key,v};return v}
export function rpTrainedDays(){const o={};Object.values(S.gym.workouts).forEach(w=>{if(!w.end)return;if((w.exercises||[]).some(e=>(e.sets||[]).some(x=>x.done)))o[keyOf(new Date(w.end))]=1});return o}
export function rpDay(k,C){C=C||rpCtx();const tk=keyOf(today());if(k>tk)return{h:0,f:0,p:0,t:0};
  const h=C.dw[k]==="won"?RP.habits:0,f=FOOD_ON&&nSucc(k)?RP.food:0,p=h&&(f||!FOOD_ON)&&C.gym[k]?RP.perfect:0;return{h,f,p,t:h+f+p}}
export const rpCtx=()=>({dw:(dayWinHist().st||{}),gym:rpTrainedDays()});
export function rankAt(end,C){C=C||rpCtx();let rp=0;const tot={h:0,f:0,p:0};for(let i=0;i<RP_WINDOW;i++){const d=rpDay(keyOf(addDays(end,-i)),C);rp+=d.t;tot.h+=d.h;tot.f+=d.f;tot.p+=d.p}
  const LS=liftScore(end);tot.gs=Math.round(LS.score*RP.liftMult);tot.ls=LS;
  const goal=Math.max(RP_MIN_GOAL,+wkGoals().gym||0),need=Math.round(goal*RP_WINDOW/7);let n=0;for(let i=0;i<RP_WINDOW;i++)if(C.gym[keyOf(addDays(end,-i))])n++;
  tot.sess={n,need,goal};tot.gn=Math.round(Math.min(1,n/need)*RP.sessMax);tot.g=tot.gs+tot.gn;rp+=tot.g;
  const r=MRANKS.filter(r=>rp>=r.min).pop(),next=MRANKS.find(r=>r.min>rp);return{rp,r,next,tot}}
export function rankNow(){const C=rpCtx(),t=today(),R=rankAt(t,C);R.falls=Math.max(0,R.rp-rankAt(addDays(t,1),C).rp);return R}
export function rankBadges(n){const C=rpCtx(),t=today(),out=[];for(let o=1;o<=n;o++){const end=new Date(t.getFullYear(),t.getMonth()-o+1,0);const R=rankAt(end,C);if(R.rp>0)out.push({month:MONTHS[end.getMonth()],year:end.getFullYear(),...R})}return out}
export const rankFor=L=>{const r=RANKS.filter(r=>L>=r.min).pop();return{...r,title:RANK_TITLES.filter(t=>L>=t[0]).pop()[1]}};
/* shiny player rank badge: polished metal hex, dark glossy centre, 1–3 chevrons for III/II/I, gem for Diamond+, sweeping shine */
export function rankBadge(r,size){const id="rb"+Math.random().toString(36).slice(2,7),t={c1:r.c1,c2:r.c2},mst=r.tier==="Master";
  const chev=Array.from({length:r.pips},(_,k)=>`<path d="M33 ${72-k*13} L50 ${57-k*13} L67 ${72-k*13}" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  return `<svg class="emblem rkb" viewBox="0 0 100 110" width="${size}" height="${size*1.1}" role="img" aria-label="${r.name}" style="filter:drop-shadow(0 0 ${mst?12:8}px ${r.c1}${mst?"cc":"99"}) drop-shadow(0 6px 10px rgba(0,0,0,.4))"><defs>${metalDefs(id,t)}<radialGradient id="${id}r" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="${mst?"#7A3BEA":r.tier==="Gold"?"#F0BE3A":r.c2}"/><stop offset="1" stop-color="${r.tier==="Gold"?"#3A2700":"#05040a"}" stop-opacity=".9"/></radialGradient></defs>
    <polygon points="${HEXO}" fill="url(#${id}m)"/><polygon points="50,15 84,34 84,76 50,95 16,76 16,34" fill="url(#${id}r)"/><polygon points="50,15 84,34 84,76 50,95 16,76 16,34" fill="none" stroke="${r.c1}" stroke-width="2.5"/>
    <polygon points="50,15 84,34 84,52 16,52 16,34" fill="url(#${id}g)" opacity=".55"/>${chev}
    ${["Diamond","Obsidian","Master"].includes(r.tier)?`<path d="M50 19 L55 25 L50 31 L45 25 Z" fill="#fff" opacity=".95"/>`:""}${shineLayer(id)}</svg>`}
export function emblem(r,L,size){const id="em"+Math.random().toString(36).slice(2,7);
  const chev=Array.from({length:r.pips},(_,i)=>`<path d="M31 ${70-i*13} L50 ${53-i*13} L69 ${70-i*13}" fill="none" stroke="rgba(255,255,255,.92)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  return `<svg class="emblem" viewBox="0 0 100 110" width="${size}" height="${size*1.1}" role="img" aria-label="${r.tier} emblem, level ${L}">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${r.c1}"/><stop offset="1" stop-color="${r.c2}"/></linearGradient></defs>
    <polygon points="50,4 93,28 93,78 50,104 7,78 7,28" fill="url(#${id})"/>
    <polygon points="50,13 85,33 85,73 50,94 15,73 15,33" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
    ${chev}${r.tier==="Diamond"||r.tier==="Obsidian"?`<circle cx="50" cy="22" r="4" fill="#fff" opacity=".9"/>`:""}
  </svg>`}

/* ---------- Gold: the one currency ---------- */
/* Earned (worked out from history, so it can't drift). Quests were removed from Home; past claims still count:
   habit tick 2 · skill vote 3 · workout 15 (+5 per PR) · each player level reached 50 · daily quests claimed 20.
   Spent: stored on purchase. Balance = earned − spent. */
export const GRIT={tick:2,vote:3,workout:15,pr:5,level:25,levelStep:5,quests:20};
/* Level-up reward grows with level: reaching level L pays 25 + 5×L (L1 = 30, L10 = 75, L25 = 150). */
export const levelGrit=L=>GRIT.level+GRIT.levelStep*L;
/* ===== Challenges (24 Nov 2026, Tom): personal, time-boxed goals on Home (replaces the weekly rings card).
   A challenge = name + icon + length (days) + what counts (tick / count / time / distance + daily target).
   Every day you hit the target fills a cell; 1 missed day per Mon–Sun week is "held" (forgiven). Finish at 90%+ = win.
   XP: CH_XP per completed day. Gold: win bonus = days × 2.5 (30 days = 75). Max 3 running at once. Data: challenges/me {map}. */
export const CH_XP=30;
export const CH_MAX=3;
export const CH_ICONS=["guitar","music","palette","brush","pencil","book-open","dumbbell","footprints","timer","flame","sun","target","droplet","glass-water","bike","brain","apple","moon","sparkles","trophy"];
export const CH_TYPES={tick:["Just do it",""],count:["Count","reps"],time:["Time","sec"],dist:["Distance","km"]};
export const CH_TPL=[["Guitar every day","guitar","time",20,"min",30],["Draw every day","palette","tick",1,"",30],["5k a day","footprints","dist",5,"km",30],["Dead hangs","timer","time",60,"sec",30],["100 push-ups","dumbbell","count",100,"reps",30],["Read 10 pages","book-open","count",10,"pages",21],["No sugar","apple","tick",1,"",14]];
export const chList=()=>Object.values(S.challenges||{}).filter(c=>!c.deleted);
export const chActive=()=>chList().filter(c=>!c.archived).sort((a,b)=>(a.created||"").localeCompare(b.created||""));
export const chDone=(c,v)=>c.type==="tick"?!!v:(+v||0)>=(+c.target||0);
export function chState(c){const tk=keyOf(today()),st=parse(c.start),len=c.days,cells=[];let done=0,held=0,elapsed=0;const usedWk={};
  for(let i=0;i<len;i++){const d=addDays(st,i),k=keyOf(d),v=(c.log||{})[k],ok=chDone(c,v);let s;
    if(k>tk)s="fut";else if(ok){s="on";done++;elapsed++}else if(k===tk)s="today";else{const wk=keyOf(addDays(d,-((d.getDay()+6)%7)));if(!usedWk[wk]){usedWk[wk]=1;s="held";held++}else s="miss";elapsed++}
    cells.push({k,s,v,i})}
  const end=keyOf(addDays(st,len-1)),fin=tk>end,day=Math.min(len,Math.max(1,Math.round((today()-st)/864e5)+1)),pct=fin?(done+held)/len:(elapsed?(done+held)/elapsed:1);
  let streak=0;for(let i=cells.length-1;i>=0;i--){const x=cells[i];if(x.s==="fut"||x.s==="today")continue;if(x.s==="on"||x.s==="held")streak++;else break}
  const best=c.type==="tick"?0:Math.max(0,...Object.values(c.log||{}).map(v=>+v||0));
  return{cells,done,held,day,fin,pct,win:fin&&pct>=.9,streak,best,todayV:(c.log||{})[tk],todayOk:chDone(c,(c.log||{})[tk])}}
export function challengeXP(){let n=0;chList().forEach(c=>{Object.values(c.log||{}).forEach(v=>{if(chDone(c,v))n+=CH_XP})});return n}
export function challengeGrit(){let n=0;chList().forEach(c=>{const s=chState(c);if(s.win)n+=Math.round(c.days*2.5)});return n}
export function persistCh(){saveLocal();render()}
export const chFmt=(c,v)=>{v=+v||0;return (c.type==="dist"?(Math.round(v*10)/10):Math.round(v))+(c.unit?" "+c.unit:"")};
/* ===== Home widgets (24 Nov 2026, Tom): Home below the Habits | Gym buttons is a stack of widgets the player picks and orders.
   profile.homeWidgets = ordered list of ids. Edit with the "Edit widgets" button at the bottom of Home. */
export const WIDGETS={dayrings:["Rings","target","Gym and habits — today + this week"],today:["Today","sun","Habits, gym and challenges for today"],challenge:["Challenges","flame","Your personal challenges"],rings:["Weekly rings","target","This week's score and rings"],month:["Monthly challenge","trophy","Beat last month: gym + habits"],todo:["To do","list-checks","Your to-do notepad"]};
export const WD_DEF=["dayrings","challenge","todo"];
export const homeWidgets=()=>{const P=S.profile||{},w=P.homeWidgets;if(!Array.isArray(w))return WD_DEF;const L=w.filter(k=>WIDGETS[k]);return !P.dayringsAdded&&!L.includes("dayrings")?["dayrings",...L]:L};/* 26 Nov: new Day & week rings shown first once */
export function chnSync(){const k=S.skillSheet;if(!k)return;if(S._chName!=null)k.name=S._chName;if(S._chTarget!=null)k.target=S._chTarget;if(S._chUnit!=null)k.unit=S._chUnit}
/* ===== Cardio on Gym home (26 Nov 2026, Tom): steps + logged runs/walks/rides (time + distance). Manual for now; Apple Health / Health Connect will fill it in the real app.
   Data: cardio/me = {steps:{"YYYY-MM-DD":n}, runs:{id:{id,date,type,km,sec}}}. XP: minutes × rate (run 4, walk 1.5, ride 3), max 120 min a session → Gym XP. */
export const CD_TYPES={run:["Run","footprints",4],walk:["Walk","footprints",1.5],ride:["Ride","bike",3]};
export const STEP_GOAL=10000;
export const CD=()=>{S.cardio=S.cardio||{steps:{},runs:{}};S.cardio.steps=S.cardio.steps||{};S.cardio.runs=S.cardio.runs||{};return S.cardio};
export const cdRuns=()=>Object.values(CD().runs).sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.at||"").localeCompare(a.at||""));
export function cardioXP(){return Math.round(cdRuns().reduce((a,r)=>a+Math.min(120,(r.sec||0)/60)*((CD_TYPES[r.type]||CD_TYPES.run)[2]),0))}
export function persistCardio(){saveLocal();render()}
export const cdTime=sec=>{sec=Math.round(sec||0);const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return h?`${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`:`${m}:${String(s).padStart(2,"0")}`};
export const cdPace=r=>r.km>0&&r.sec>0?cdTime(r.sec/r.km)+" /km":"";
/* ===== Day & week rings widget (26 Nov 2026, Tom) — LIFT-ring style, 5 rings, outer → inner:
   1 Gym this week (one segment per session in your weekly gym goal)
   2 Steps this week (7 days; a day fills when you hit your step goal)      — darker blue
   3 Steps today (one segment per 1,000 steps of your goal, whole segments)  — blue
   4 Habits this week (7 days; a day fills when you win it, i.e. tick your win % of habits) — darker green
   5 Habits today (one segment per active habit)                              — green
   Centre = today's gym: Trained ✓ / today's planned template / Rest day. Steps are logged here (Log steps). */
/* ===== Rings widget v2 (26 Nov 2026, Tom): the player picks up to 3 tracks; each track = a light DAILY ring inside a darker WEEKLY ring (LIFT-ring style).
   Tracks: Gym · Habits · Steps · Focus. Weekly goals per track (profile.rings). Centre = FOCUS button (timer / stopwatch). */
export const STEP_C="#3B82F6";
export const FOCUS_C="#9B6BE8";
export const stepGoal=()=>Math.max(1000,Math.round(+((S.profile||{}).stepGoal)||10000));
export const RTRACKS={gym:["Gym","dumbbell","var(--g-c)"],habits:["Habits","habit-box","var(--h-c)"]};/* 26 Nov (Tom): steps + focus removed for now ("trying to do too much"); code kept */
export const RDEF={tracks:["gym","habits"],habDays:7,stepDays:7,focusH:5};
export const ringCfg=()=>{const r={...RDEF,...((S.profile||{}).rings||{})};r.tracks=(r.tracks||[]).filter(t=>RTRACKS[t]).slice(0,3);if(!r.tracks.length)r.tracks=["gym"];return r};
/* each track → {name, c, day:{seg,on,txt}, week:{seg,on,txt}} — on = filled segment count */
export function trackData(t){const tk=keyOf(today()),ws=parse(weekKey()),days=[...Array(7)].map((_,i)=>keyOf(addDays(ws,i))),cfg=ringCfg();
  if(t==="gym"){const gd=new Set(wList().map(w=>keyOf(new Date(w.end)))),g=Math.max(1,wkGoals().gym||3),n=days.filter(k=>gd.has(k)).length,tr=gd.has(tk);
    return{day:null,week:{seg:g,on:Math.min(n,g),txt:`${n}/${g}`}}}/* 26 Nov (Tom): no daily gym ring */
  if(t==="habits"){const act=active(),dn=act.filter(h=>(h.days||[]).includes(tk)).length,g=Math.max(1,Math.min(7,cfg.habDays)),won=days.filter(k=>k<=tk&&((dayResult(k)||{}).won))/* 27 Nov (Tom): a day fills only when the day is WON (60% of habits) */.length;/* 26 Nov (Tom): any habit ticked that day fills its week segment */
    return{day:{seg:Math.max(1,act.length),on:dn,txt:act.length?`${dn}/${act.length}`:"–"},week:{seg:g,on:Math.min(won,g),txt:`${won}/${g} days`}}}
  if(t==="steps"){const C=CD(),sg=stepGoal(),st=+C.steps[tk]||0,g=Math.max(1,Math.min(7,cfg.stepDays)),hit=days.filter(k=>k<=tk&&(+C.steps[k]||0)>=sg).length,ns=Math.ceil(sg/1000);
    return{day:{seg:ns,on:Math.min(ns,Math.floor(st/1000)),txt:`${st.toLocaleString("en-GB")} / ${Math.round(sg/100)/10}k`},week:{seg:g,on:Math.min(hit,g),txt:`${hit}/${g} days`}}}
  if(t==="focus"){const g=Math.max(1,cfg.focusH),dayMin=Math.max(15,Math.round(g*60/7/15)*15),ds=Math.round(dayMin/15),wm=focusMin(days[0],days[6]),dm=focusMin(tk,tk);
    return{day:{seg:ds,on:Math.min(ds,Math.floor(dm/15)),txt:`${fmtMin(dm)} / ${fmtMin(dayMin)}`},week:{seg:g,on:Math.min(g,Math.floor(wm/60)),txt:`${fmtMin(wm)} / ${g}h`}}}}
/* ===== Focus sessions (26 Nov 2026, Tom): timer or stopwatch from the centre of the Rings widget. On finish: "What did you focus on?" note.
   Data: focus/me = {run:{start,mode:"timer"|"watch",dur(sec),paused?,pausedAt?,acc?}, sessions:{id:{id,start,end,sec,note}}}. XP: 0.5 per minute, max 60 a day. */
export const FC=()=>{S.focus=S.focus||{sessions:{}};S.focus.sessions=S.focus.sessions||{};return S.focus};
export const focusRun=()=>FC().run||null;
export function fcElapsed(r){if(!r)return 0;const acc=r.acc||0;return Math.max(0,acc+(r.paused?0:(Date.now()-new Date(r.start).getTime())/1000))}
export function fcClock(r){const e=fcElapsed(r),v=r.mode==="timer"?Math.max(0,r.dur-e):e,s=Math.round(v);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,"0")}:${String(x).padStart(2,"0")}`:`${m}:${String(x).padStart(2,"0")}`}
export function focusMin(a,b){let m=Object.values(FC().sessions).filter(x=>{const k=(x.end||"").slice(0,10);return k>=a&&k<=b}).reduce((s,x)=>s+(x.sec||0)/60,0);const r=focusRun(),tk=keyOf(today());if(r&&tk>=a&&tk<=b)m+=fcElapsed(r)/60;return m}
export function focusXP(){const by={};Object.values(FC().sessions).forEach(x=>{const k=(x.end||"").slice(0,10);by[k]=(by[k]||0)+(x.sec||0)/60});return Math.round(Object.values(by).reduce((a,m)=>a+Math.min(60,m*.5),0))}
export function persistFocus(){saveLocal()}
export function fcFinish(){const F=FC(),r=F.run;if(!r)return;const sec=Math.round(r.mode==="timer"?Math.min(r.dur,fcElapsed(r)):fcElapsed(r));F.run=null;
  if(sec<30){persistFocus();render();toast("Session too short to log");return}
  const id="fc"+uid();F.sessions[id]={id,start:new Date(Date.now()-sec*1000).toISOString(),end:new Date().toISOString(),sec,note:""};persistFocus();render();
  S.skillSheet={type:"fcdone",id};renderModal()}


/* 26 Nov (Tom): Ring history — every past week as a mini version of the Home rings (weekly rings only: Gym sessions, Habits days with a tick), newest first, 3 per row, with the week score */
/* 26 Nov (Tom): week score — 50 points for gym (sessions ÷ weekly goal, capped) + 50 points for habits (every tick ÷ every habit, every day of the week, capped). 100 = all your gym sessions + every habit ticked every day. */
export function weekScore2(ws,dl){const days=dl||[...Array(7)].map((_,i)=>keyOf(addDays(ws,i))),gd=new Set(wList().map(w=>keyOf(new Date(w.end)))),g=Math.max(1,Math.round((wkGoals().gym||3)*days.length/7)),gn=days.filter(k=>gd.has(k)).length;
  let poss=0,done=0;Object.values(S.habits).filter(h=>!h.deleted&&!h.archived).forEach(h=>{const set=new Set(h.days||[]);days.forEach(k=>{if(h.start&&k<h.start)return;poss++;if(set.has(k))done++})});
  return Math.round(50*Math.min(1,gn/g)+(poss?50*Math.min(1,done/poss):0))}
/* 26 Nov (Tom): months use the same rings + score; weekly goals scale to the month's length (e.g. 3 gym/wk → 13 in a 30-day month) */
export function weekRingStats(ws,dl){const days=dl||[...Array(7)].map((_,i)=>keyOf(addDays(ws,i))),cfg=ringCfg(),sc=days.length/7,gd=new Set(wList().map(w=>keyOf(new Date(w.end)))),hs=Object.values(S.habits).filter(h=>!h.deleted);
  const g=Math.max(1,Math.round((wkGoals().gym||3)*sc)),hg=Math.max(1,Math.min(days.length,Math.round(cfg.habDays*sc))),gn=days.filter(k=>gd.has(k)).length,hn=days.filter(k=>((dayResult(k)||{}).won)).length;
  return{gym:{seg:g,on:Math.min(gn,g),n:gn},habits:{seg:hg,on:Math.min(hn,hg),n:hn},score:weekScore2(ws,dl)}}
export function miniRingsSVG(W){const cx=132,SW=16,gap=8,dk=dkMix;let rad=118,o="";
  [["gym","var(--g-c)"],["habits","var(--h-c)"]].forEach(([k,c0])=>{const c=dk(c0),r=W[k],L=2*Math.PI*rad,n=Math.max(1,r.seg);o+=`<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="${c}" stroke-opacity=".3" stroke-width="${SW}"/>`;
    let f="";for(let j=0;j<r.on;j++)f+=`<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="${c}" stroke-width="${SW}" stroke-dasharray="${(L/n).toFixed(2)} ${L.toFixed(2)}" stroke-dashoffset="${(-L*j/n).toFixed(2)}"/>`;o+=`<g filter="url(#uxTex)">${f}</g>`;
    if(n>1)for(let q=0;q<n;q++){const a=2*Math.PI*q/n;o+=`<line x1="${(cx+(rad-SW/2)*Math.cos(a)).toFixed(1)}" y1="${(cx+(rad-SW/2)*Math.sin(a)).toFixed(1)}" x2="${(cx+(rad+SW/2)*Math.cos(a)).toFixed(1)}" y2="${(cx+(rad+SW/2)*Math.sin(a)).toFixed(1)}" stroke="rgba(0,0,0,.45)" stroke-width="3"/>`}
    rad-=SW+gap});
  return `<svg viewBox="0 0 264 264" aria-hidden="true"><g transform="rotate(-90 ${cx} ${cx})">${o}</g></svg>`}
/* renderRingHist → RingHistPage */
export function gritEarned(){
  let n=habitAward().ticks*GRIT.tick;
  Object.values(S.trees).forEach(t=>{n+=allSessions(t).length*GRIT.vote});
  Object.values(S.gym.workouts).forEach(w=>{n+=GRIT.workout+realPrs(w)*GRIT.pr});
  const L=playerLvl(playerXP().total).L;n+=L*GRIT.level+GRIT.levelStep*L*(L+1)/2;
  n+=(S.grit.claims||[]).length*GRIT.quests;n+=beatGrit();n+=challengeGrit();n+=+((S.profile||{}).clanCoins||0);/* 29 Nov: coins from clan chests */return n}
export const gritBalance=()=>Math.max(0,gritEarned()-(S.grit.spent||0));
export function persistGrit(){render();saveLocal()}

/* ---------- today's quests ---------- */
export function todaysQuests(){
  const tk=keyOf(today()),act=active(),doneH=act.filter(h=>stats(h).doneToday).length;
  const votes=Object.values(S.trees).reduce((a,t)=>a+allSessions(t).filter(s=>s===tk).length,0);
  const trained=wList().some(w=>keyOf(new Date(w.end))===tk),pid=planFor(tk),pt=pid&&S.gym.templates[pid];
  return[
    {icon:"list-checks",c:"var(--h-c)",label:act.length?"Tick all your habits":"Add your first habit",prog:act.length?`${doneH}/${act.length}`:"0/1",done:act.length>0&&doneH===act.length,go:"habits"},
    {icon:"network",c:"var(--s-c)",label:"Cast a skill vote",prog:`${Math.min(votes,1)}/1`,done:votes>0,go:"skills"},
    pt?{icon:"dumbbell",c:"var(--g-c)",label:`Train: ${pt.name}`,prog:trained?"1/1":"0/1",done:trained,go:"gym"}
      :{icon:"dumbbell",c:"var(--g-c)",label:trained?"Workout logged":"Rest day or a bonus session",prog:trained?"1/1":"Rest",done:true,go:"gym",rest:!trained}
  ]}
export function questFlame(){const c=new Set(S.grit.claims||[]);let d=today();if(!c.has(keyOf(d)))d=addDays(d,-1);let n=0;while(c.has(keyOf(d))){n++;d=addDays(d,-1)}return n}


/* Home screen editor: players can hide section tiles they don't use (saved in profile.homeHide). Hidden sections still work and keep their data. */
export const HOME_TILES={habits:["Habits","habit-box","var(--h-c)"],gym:["Gym","dumbbell","var(--g-c)"],food:["Food","utensils","var(--n-c)"],skills:["Skills","sparkles","var(--k-c)"],track:["Track it","calculator","var(--t-c)"]};
/* 18 Nov (Tom): Food and Skills switched off for now. All code and data are kept — set these to true to bring them back. */
export const homeHide=()=>({...(S.homeEdit?S.homeEdit.hide:(S.profile&&S.profile.homeHide)||{}),...(FOOD_ON?{}:{food:true}),...(CRAFT_ON?{}:{skills:true})});
export const HOME_BLOCKS={player:["Player card","user",false],tiles:["Section buttons","layout-grid",false],week:["This week","target",true],journal:["Notebook + to-do","book-open",true]};
export const homeBlocks=()=>{const o=(S.homeEdit&&S.homeEdit.blocks)||(S.profile&&S.profile.homeBlocks)||[];const all=Object.keys(HOME_BLOCKS);return [...o.filter(k=>all.includes(k)),...all.filter(k=>!o.includes(k))]}; /* 25 Oct (Tom): Customise Home is back — hidden sections drop out of tiles, rings, day boxes, daily view and weekly goals */
export const HOME_CUSTOM=[["habits","Habits","list-checks","var(--h-c)","Tile, ring, day boxes"],["gym","Gym","dumbbell","var(--g-c)","Tile, ring, day boxes"],["food","Food","utensils","var(--n-c)","Tile, ring, day boxes"],["skills","Skills","sparkles","var(--k-c)","Tile, ring, day boxes"],["todo","To-do list","notebook-pen","var(--accent)","The to-do card"]];
export const homeSort=(all,ord)=>{ord=["habits","gym","skills","food","track"];/* 23 Nov (Tom): fixed order — Habits left, Gym right; no swapping */return all.slice().sort((a,b)=>{const i=ord.indexOf(a),j=ord.indexOf(b);return (i<0?99+all.indexOf(a):i)-(j<0?99+all.indexOf(b):j)})};
export function homeEditStart(){return{hide:{...homeHide()},order:homeSort(homeAvail()),blocks:homeBlocks()}}
export function saveHomeEdit(quiet){const E=S.homeEdit;if(!E)return;S.homeEdit=null;S.profile={...S.profile,homeHide:E.hide,homeOrder:E.order,homeBlocks:E.blocks};S.homeAnim=false;persistProfile();if(!quiet)toast("Home screen saved.")}
export const homeTiles=all=>homeSort(all).filter(k=>!homeHide()[k]);
export function homeAvail(){return [...(CRAFT_ON?["skills"]:[]),"habits","gym",...(FOOD_ON?["food"]:[]),...(TRACK_ON?["track"]:[])]}


export function homeHabitStats() { return ""; /* 22 Nov: habit stats removed from Stats */ }
export function homeStats() {
  const hh = homeHide(), out: any[] = [];
  const n = (v: any) => (+v || 0).toLocaleString("en-GB");
  if (!hh.gym) {
    const a = allStats(), ws = wList(), mk = keyOf(today()).slice(0, 7), prs = ws.reduce((t: number, w: any) => t + (w.prs || []).length, 0);
    out.push({ k: "gym", c: "var(--g-c)", icon: "dumbbell", title: "Gym", cells: [
      [n(a.sessions), "Sessions"], [n(a.sets), "Sets"], [n(a.reps), "Reps"], [fmtKg(Math.round(a.vol)), "lifted"],
      [fmtDur(a.time), "Time training"], [a.streak + "d", "Longest streak"], [n(ws.reduce((t: number, w: any) => t + wXP(w), 0)), "Gym XP"],
      [prs, "PRs set"], [ws.filter((w: any) => (w.end || "").slice(0, 7) === mk).length, "This month"],
    ]});
  }
  if (!hh.habits) {
    const hs = Object.values(S.habits).filter((h: any) => !h.deleted), act = active(), H = dayWinHist(), st = H.st || {};
    let ticks = 0, xp = 0, bestH = 0;
    hs.forEach((h: any) => { ticks += (h.days || []).length; const q = stats(h); xp += q.total || 0; if ((q.best || 0) > bestH) bestH = q.best; });
    const ks = Object.keys(st), tk = keyOf(today()), wins = ks.filter((k) => st[k] === "won").length;
    const perfect = ks.filter((k) => { const r = dayResult(k); return r && r.perfect; }).length;
    const past = ks.filter((k) => k < tk || st[k] === "won").length;
    out.push({ k: "habits", c: "var(--h-c)", icon: "habit-box", title: "Habits", cells: [
      [n(ticks), "Total ticks"], [n(wins), "Days won"], [n(perfect), "Perfect days"], [(H.cur || 0) + "d", "Win streak"],
      [(H.best || 0) + "d", "Best win streak"], [bestH + "d", "Best habit streak"], [past ? Math.round(wins / past * 100) + "%" : "–", "Win rate"],
      [act.length, "Active habits"], [n(xp), "Habit XP"],
    ]});
  }
  return out;
}
export function settleHome() {}
export function animateHome() {}
export function fitWeekTitle(_r?: any) {}
export function fitHomeLabels(_r?: any) {}
export function fitR2Home() {}
export function r2SafeBottom() { return 0; }
export function wireMomentum() {}

export const WK_DEF = { gym: 3, skills: 5, habitPct: 75, food: 5, focusH: 5 };
export const wkGoals = () => { const g = { ...WK_DEF, ...((S.profile && S.profile.wk) || {}) }; g.habitPct = Math.max(60, Math.min(100, +g.habitPct || 75)); return g; };
export function weekShow() {
  const t = today(), tk = keyOf(t), ws = parse(weekKey()), days = [...Array(7)].map((_, i) => addDays(ws, i));
  const hs = Object.values(S.habits).filter((h: any) => !h.deleted), act = active();
  const votes = Object.values(S.trees).flatMap(allSessions), gymDays = wList().map((w: any) => keyOf(new Date(w.end)));
  const G0 = wkGoals(); let poss = 0, done = 0;
  act.forEach((h: any) => { const set = new Set(h.days || []); days.forEach((d) => { const k = keyOf(d); if (h.start && k < h.start) return; poss++; if (k <= tk && set.has(k)) done++; }); });
  const hNeed = Math.max(1, Math.ceil(poss * G0.habitPct / 100));
  const wkA = keyOf(ws), wkB = keyOf(days[6]);
  const sv = votes.filter((v: string) => v >= wkA && v <= wkB).length, gv = gymDays.filter((g: string) => g >= wkA && g <= wkB).length;
  const fH = G0.focusH || 5, fSec = Object.values(CR().sessions).filter((x: any) => { const k = (x.end || x.start || "").slice(0, 10); return k >= wkA && k <= wkB; }).reduce((a: number, x: any) => a + (+x.sec || 0), 0) + (CR().run ? crElapsed(CR().run) : 0), fHrs = fSec / 3600;
  const fTxt = (v: number) => { const r = Math.round(v * 10) / 10; return Number.isInteger(r) ? String(r) : r.toFixed(1); };
  const gT = G0.gym, nT = G0.food || 5, nv = days.filter((d) => { const k = keyOf(d); return k <= tk && nDay(k).length && nSucc(k); }).length;
  const rings = [
    { k: "g", name: "Gym", c: "var(--g-c)", pct: Math.min(1, gv / gT), txt: `${gv}/${gT}`, n: gv, of: gT, seg: gT },
    { k: "h", name: "Habits", c: "var(--h-c)", pct: poss ? Math.min(1, done / hNeed) : 0, txt: act.length ? `${done}/${hNeed}` : "–", n: done, of: hNeed, need: hNeed, share: G0.habitPct, seg: hNeed },
    { k: "s", name: "Skills", c: "var(--k-c)", pct: Math.min(1, fHrs / fH), txt: `${fTxt(fHrs)}/${fH}h`, n: fTxt(fHrs), of: fH, seg: fH },
    { k: "n", name: "Food", c: "var(--n-c)", pct: Math.min(1, nv / nT), txt: `${nv}/${nT}`, n: nv, of: nT, seg: nT },
  ].filter((r) => !homeHide()[{ g: "gym", h: "habits", s: "skills", n: "food" }[r.k] as string] && !((G0.off || {})[r.k]));
  const score = rings.length ? Math.round(rings.reduce((a, r) => a + r.pct, 0) / rings.length * 100) : 0;
  const dayInfo = days.map((d) => { const k = keyOf(d); return { d, k, fut: k > tk, today: k === tk, g: gymDays.includes(k), s: SKILLS_ON && votes.includes(k), h: hs.some((h: any) => (h.days || []).includes(k)), n: k <= tk && nSucc(k) }; });
  let streak = 0, dd = t;
  const any = (k: string) => gymDays.includes(k) || (SKILLS_ON && votes.includes(k)) || hs.some((h: any) => (h.days || []).includes(k));
  if (!any(tk)) dd = addDays(t, -1);
  while (any(keyOf(dd))) { streak++; dd = addDays(dd, -1); }
  return { rings, score, dayInfo, streak, today: { doneH: act.filter((h: any) => (h.days || []).includes(tk)).length, nH: act.length, sv: votes.filter((v: string) => v === tk).length, gv: gymDays.includes(tk), planned: planFor(tk) } };
}

export function dayRec(k: string) { return (S.days || {})[k] || { note: "", rem: [] }; }
export function dayHasMark(k: string) { const r = dayRec(k); return !!((r.note || "").trim() || (r.rem || []).some((x: any) => !x.done)); }
let _dayT: any = null;
export function persistDays(now?: boolean) {
  Object.keys(S.days || {}).forEach((k) => { const r = S.days[k]; if (!(r.note || "").trim() && !(r.rem || []).length) delete S.days[k]; });
  clearTimeout(_dayT);
  const go = () => { saveLocal(); };
  now ? go() : (_dayT = setTimeout(go, 500));
}
export function dayRemSort(L: any[]) { return L.slice().sort((a, b) => (a.done - b.done) || ((a.time || "99") < (b.time || "99") ? -1 : (a.time || "99") > (b.time || "99") ? 1 : 0)); }
export function fmtRemTime(t: string) { if (!t) return ""; const [h, m] = t.split(":").map(Number); return `${(h % 12) || 12}:${String(m).padStart(2, "0")}${h < 12 ? "am" : "pm"}`; }
export function dayDone() {
  if (!S.skillSheet || S.skillSheet.type !== "day") return;
  const k = S.skillSheet.k, t = String(S._dvRin || "").trim(), tm = S._dvRtime || "";
  if (t) {
    S.days = { ...(S.days || {}) };
    const r = { ...dayRec(k) };
    r.rem = [...(r.rem || []), { id: "r" + uid(), text: t.slice(0, 80), time: tm || "", done: false }];
    S.days[k] = r;
    persistDays(true);
    toast(k === keyOf(today()) ? "Reminder added." : `Reminder added for ${parse(k).getDate()} ${MON[parse(k).getMonth()]}.`);
  }
  persistDays(true);
  S._dvRin = ""; S._dvRtime = "";
  S.skillSheet = null; renderModal(); S.section = "home"; render();
}

export function weekTitle(sc: number) { return sc >= 100 ? "Perfect week" : sc >= 75 ? "On fire" : sc >= 45 ? "Building up" : sc > 0 ? "Warming up" : "Fresh week"; }
export const W2_GRAIN_D = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .22 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E";
export const W2_GRAIN_L = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .2 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E";
export function ringDeco(rings: any[], R: number[], HW: number, anim: boolean) {
  const defs = `<defs><pattern id="w2tex" patternUnits="userSpaceOnUse" width="60" height="60"><image href="${W2_GRAIN_D}" width="60" height="60"/><image href="${W2_GRAIN_L}" width="60" height="60"/></pattern>${rings.map((r) => `<linearGradient id="w2g${r.k}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(tok(r.c), 80, "#fff")}"/><stop offset=".55" stop-color="${tok(r.c)}"/><stop offset="1" stop-color="${mix(tok(r.c), 78, "#000")}"/></linearGradient>`).join("")}</defs>`;
  const arc = (rad: number, vis: number, st: string, cls?: string) => { const C = 2 * Math.PI * rad, off = C * (1 - vis); return `<circle cx="75" cy="75" r="${rad.toFixed(2)}" class="wr-fg wr-x ${cls || ""}" style="${st.replace(/;/g, " !important;")} !important;fill:none;stroke-dasharray:${C.toFixed(2)};stroke-dashoffset:${(anim ? C : off).toFixed(2)}" data-off="${off.toFixed(2)}"/>`; };
  const body = rings.map((r, i) => {
    const vis = r.k === "h" ? (r.of ? Math.min(1, r.n / r.of) : 0) : r.pct; if (vis <= 0) return "";
    const Rr = R[i], edge = mix(tok(r.c), 55, "#000");
    const cap = (a: number) => { const c = Math.cos(a), sn = Math.sin(a); return `<line x1="${(75 + (Rr - HW) * c).toFixed(2)}" y1="${(75 + (Rr - HW) * sn).toFixed(2)}" x2="${(75 + (Rr + HW) * c).toFixed(2)}" y2="${(75 + (Rr + HW) * sn).toFixed(2)}" style="stroke:${edge};stroke-width:1.3"/>`; };
    return arc(Rr, vis, `stroke:url(#w2tex);stroke-width:${HW * 2}`) + arc(Rr + HW - 1.3, vis, `stroke:rgba(255,255,255,.32);stroke-width:1.1`) + arc(Rr - HW + 1.6, vis, `stroke:rgba(0,0,0,.24);stroke-width:2.2`) + arc(Rr + HW - .6, vis, `stroke:${edge};stroke-width:1.3`) + arc(Rr - HW + .6, vis, `stroke:${edge};stroke-width:1.3`) + (vis < 1 && !anim ? cap(0) + cap(2 * Math.PI * vis) : "");
  }).join("");
  return defs + `<g class="w2-deco">${body}</g>`;
}
export function histRingsSVG(rings: any[]) {
  const R = [66, 53], HW = 6.5;
  const base = rings.map((r, i) => { const C = 2 * Math.PI * R[i], vis = r.k === "h" ? (r.of ? Math.min(1, r.n / r.of) : 0) : r.pct, off = C * (1 - vis); return `<circle cx="75" cy="75" r="${R[i]}" class="wr-bg" style="stroke:${tok(r.c)}"/><circle cx="75" cy="75" r="${R[i]}" class="wr-fg" style="stroke:url(#w2g${r.k});color:${tok(r.c)};stroke-dasharray:${C.toFixed(2)};stroke-dashoffset:${off.toFixed(2)}"/>`; }).join("") + ringDeco(rings, R, HW, false);
  const ticks = rings.map((r, i) => { const n = Math.min(r.seg || 0, 120); if (n < 2) return ""; let o = ""; for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n, c = Math.cos(a), sn = Math.sin(a); o += `<line x1="${(75 + (R[i] - HW) * c).toFixed(2)}" y1="${(75 + (R[i] - HW) * sn).toFixed(2)}" x2="${(75 + (R[i] + HW) * c).toFixed(2)}" y2="${(75 + (R[i] + HW) * sn).toFixed(2)}"/>`; } return `<g class="wr-mk ${n > 24 ? "dense" : ""}">${o}</g>`; }).join("");
  const ol = rings.map((r, i) => `<circle cx="75" cy="75" r="${(R[i] + HW).toFixed(2)}" class="wr-ol"/><circle cx="75" cy="75" r="${(R[i] - HW).toFixed(2)}" class="wr-ol"/>`).join("");
  return `<svg viewBox="2 2 146 146" aria-hidden="true"><circle cx="75" cy="75" r="73" class="w2-disc"/>${base}${ticks}${ol}</svg>`;
}
export function histPeriod(a: string, b: string) {
  const G0 = wkGoals(), tk = keyOf(today()), end = b > tk ? tk : b, days: string[] = [];
  for (let d = parse(a); keyOf(d) <= b; d = addDays(d, 1)) days.push(keyOf(d));
  const keys = ["g", "h"].filter((k) => !homeHide()[{ g: "gym", h: "habits" }[k] as string] && !((G0.off || {})[k])), out: any[] = [], sc: number[] = [];
  keys.forEach((k) => {
    if (k === "g") { const gn = new Set(wList().filter((w: any) => w.end).map((w: any) => keyOf(new Date(w.end))).filter((x: string) => x >= a && x <= end)).size, of = Math.max(1, Math.round(G0.gym * days.length / 7)); sc.push(gn / of); out.push({ k: "g", c: "var(--g-c)", n: gn, of, pct: Math.min(1, gn / of), seg: of }); }
    else {
      let poss = 0, done = 0;
      Object.values(S.habits).filter((h: any) => !h.deleted).forEach((h: any) => { const set = new Set(h.days || []); days.forEach((x) => { if (h.start && x < h.start) return; if (h.archived && h.archivedAt && x > h.archivedAt.slice(0, 10)) return; poss++; if (x <= end && set.has(x)) done++; }); });
      const need = Math.max(1, Math.ceil(poss * G0.habitPct / 100)); sc.push(poss ? done / need : 0); out.push({ k: "h", c: "var(--h-c)", n: done, of: poss, need, pct: poss ? Math.min(1, done / need) : 0, seg: need });
    }
  });
  out.sort((x, y) => (x.k === "g" ? 0 : 1) - (y.k === "g" ? 0 : 1));
  return { rings: out, score: sc.length ? Math.round(sc.reduce((x, y) => x + y, 0) / sc.length * 100) : 0 };
}
export function histFirst() {
  let f = keyOf(today());
  Object.values(S.habits).forEach((h: any) => { if (h.deleted) return; [h.start, ...(h.days || [])].filter(Boolean).forEach((d: string) => { if (d < f) f = d; }); });
  wList().forEach((w: any) => { if (w.end) { const k = keyOf(new Date(w.end)); if (k < f) f = k; } });
  return f;
}
export function ringHistItems() {
  const t = today(), cur = parse(weekKey()), first = histFirst(), items: any[] = [], mode = S.histMode === "m" ? "m" : "w";
  if (mode === "m") {
    for (let i = 0; i < 36; i++) {
      const st = new Date(t.getFullYear(), t.getMonth() - i, 1), en = new Date(t.getFullYear(), t.getMonth() - i + 1, 0);
      if (keyOf(en) < first) break;
      const dl: string[] = []; for (let d = st; d <= en; d = addDays(d, 1)) dl.push(keyOf(d));
      const W = weekRingStats(st, dl);
      items.push({ W, lab: `${i === 0 ? MON[st.getMonth()] + " so far" : MONTHS[st.getMonth()]}${i === 0 ? "" : st.getFullYear() !== t.getFullYear() ? " " + st.getFullYear() : ""}` });
    }
  } else {
    for (let ws = addDays(cur, -7), i = 0; i < 104 && keyOf(addDays(ws, 6)) >= first; ws = addDays(ws, -7), i++) {
      const W = weekRingStats(ws), lab = `${MON[ws.getMonth()]} week ${Math.ceil(ws.getDate() / 7)}`;
      items.push({ W, lab: `${lab}${ws.getFullYear() !== t.getFullYear() ? " " + ws.getFullYear() : ""}` });
    }
  }
  return { mode, items };
}
export function histPageItems() {
  const mode = S.histMode === "m" ? "m" : "w", first = histFirst(), t = today(), items: any[] = [];
  if (mode === "w") {
    const ws = parse(weekKey());
    for (let i = 1; i <= 104; i++) {
      const st = addDays(ws, -7 * i), e = addDays(st, 6);
      if (keyOf(e) < first) break;
      items.push({ P: histPeriod(keyOf(st), keyOf(e)), label: `${st.getDate()}${st.getMonth() !== e.getMonth() ? " " + MON[st.getMonth()] : ""}–${e.getDate()} ${MON[e.getMonth()]}`, sub: st.getFullYear() !== t.getFullYear() ? String(st.getFullYear()) : "" });
    }
  } else {
    for (let i = 0; i < 36; i++) {
      const st = new Date(t.getFullYear(), t.getMonth() - i, 1), en = new Date(t.getFullYear(), t.getMonth() - i + 1, 0);
      if (keyOf(en) < first) break;
      items.push({ P: histPeriod(keyOf(st), keyOf(en)), label: MONTHS[st.getMonth()], sub: i === 0 ? "So far" : st.getFullYear() !== t.getFullYear() ? String(st.getFullYear()) : "" });
    }
  }
  return { mode, items };
}

export function momentumData() {
  const t = today(), tk = keyOf(t), ws0 = parse(weekKey());
  const hs = Object.values(S.habits).filter((h: any) => !h.deleted);
  const votes = Object.values(S.trees).flatMap(allSessions);
  const gyms = wList().map((w: any) => keyOf(new Date(w.end)));
  let first = tk;
  hs.forEach((h: any) => { const a = [h.start, ...(h.days || [])].filter(Boolean).sort()[0]; if (a && a < first) first = a; });
  votes.forEach((v: string) => { if (v < first) first = v; });
  gyms.forEach((g: string) => { if (g < first) first = g; });
  const firstW = addDays(parse(first), -((parse(first).getDay() + 6) % 7));
  let n = Math.round((+ws0 - +firstW) / (7 * 864e5)) + 1; n = Math.max(4, Math.min(52, n));
  const weeks: any[] = [];
  for (let i = n - 1; i >= 0; i--) { const st = addDays(ws0, -7 * i), a = keyOf(st), b = keyOf(addDays(st, 6)); weeks.push({ st, a, b }); }
  weeks.forEach((w) => {
    let poss = 0, done = 0;
    hs.forEach((h: any) => { const set = new Set(h.days || []); for (let d = 0; d < 7; d++) { const k = keyOf(addDays(w.st, d)); if (k > tk || k < (h.start || k)) continue; if (h.archived && h.archivedAt && k > h.archivedAt.slice(0, 10)) continue; poss++; if (set.has(k)) done++; } });
    w.h = poss ? Math.round(done / poss * 100) : null; w.hRaw = `${done}/${poss} ticks`;
    w.sv = votes.filter((v: string) => v >= w.a && v <= w.b).length; w.gv = gyms.filter((g: string) => g >= w.a && g <= w.b).length;
  });
  const bestS = Math.max(0, ...weeks.map((w) => w.sv)), bestG = Math.max(0, ...weeks.map((w) => w.gv));
  weeks.forEach((w) => { w.s = bestS ? Math.round(w.sv / bestS * 100) : null; w.g = bestG ? Math.round(w.gv / bestG * 100) : null; });
  return weeks;
}
export function curve(pts: number[][], lo?: number | null, hi?: number) {
  const cl = (v: number) => lo == null ? v : Math.max(lo, Math.min(hi as number, v));
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, cl(p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, cl(p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
export const SERIES: [string, string, string][] = [["h", "Habits", "var(--h-c)"], ["s", "Skills", "var(--s-c)"], ["g", "Gym", "var(--g-c)"]];

/** Attribute levels for the player card (data form of prototype attrs()). */
export function attrs(x: any, _anim?: boolean) {
  return [
    ["Strength", "STR", "dumbbell", "var(--g-c)", x.gym * 0.1, "gym"],
    ["Discipline", "DSC", "habit-box", "var(--h-c)", x.habits, "habits"],
    ["Craft", "CRF", "network", "var(--s-c)", x.skills, "skills"],
  ].map(([n, ab, icn, c, xp, go]) => { const l = lvl(Math.round(xp as number)); return { n, ab, icn, c, xp, go, l }; });
}
/** Lazy re-export so SkillSheet can `require("../logic/home").dayView` without a circular load. */
export function dayView(k: string) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("../screens/home/DayView").dayView(k);
}
export function dayNotesCard(k: string) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("../screens/home/DayView").dayNotesCard(k);
}

export function character(rk: any) {
  const t = rk.tier; const gear: string[] = [];
  if (t !== "Bronze") gear.push(`<path d="M52 104 q-14 4 -18 18 l16 2 z" fill="var(--r2)"/><path d="M108 104 q14 4 18 18 l-16 2 z" fill="var(--r2)"/><path d="M52 104 q-14 4 -18 18" stroke="var(--r1)" stroke-width="3" fill="none"/><path d="M108 104 q14 4 18 18" stroke="var(--r1)" stroke-width="3" fill="none"/>`);
  if (t === "Gold" || t === "Obsidian" || t === "Diamond") gear.unshift(`<path d="M56 100 L40 196 Q80 206 120 196 L104 100 Z" fill="var(--r2)" opacity=".9"/>`);
  const halo = t === "Diamond" ? `<ellipse cx="80" cy="30" rx="24" ry="6" fill="none" stroke="#C8F3FF" stroke-width="3" opacity=".9"/>` : "";
  const band = t === "Gold" || t === "Obsidian" ? `<rect x="58" y="56" width="44" height="7" rx="3" fill="var(--r1)"/>` : "";
  const eyes = t === "Obsidian" || t === "Diamond" ? `<circle cx="71" cy="70" r="3" fill="#9FE8FF"/><circle cx="89" cy="70" r="3" fill="#9FE8FF"/>` : `<circle cx="71" cy="70" r="2.6" fill="#2C2C2A"/><circle cx="89" cy="70" r="2.6" fill="#2C2C2A"/>`;
  return `<svg class="char" viewBox="0 0 160 210" aria-hidden="true">
    <ellipse cx="80" cy="200" rx="46" ry="7" fill="rgba(0,0,0,.35)"/>
    <g class="char-body">
      ${gear[0] && gear[0].includes("L40 196") ? gear.shift() : ""}
      <path d="M50 108 Q80 92 110 108 L118 170 Q80 182 42 170 Z" fill="var(--you)"/>
      <path d="M50 108 Q80 92 110 108 L112 124 Q80 112 48 124 Z" fill="rgba(255,255,255,.14)"/>
      <path d="M70 122 L80 142 L90 122" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M70 134 L80 154 L90 134" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="48" y="166" width="26" height="30" rx="8" fill="#26241F"/><rect x="86" y="166" width="26" height="30" rx="8" fill="#26241F"/>
      <path d="M42 112 Q30 140 36 164" stroke="var(--you)" stroke-width="15" stroke-linecap="round" fill="none"/>
      <path d="M118 112 Q130 140 124 164" stroke="var(--you)" stroke-width="15" stroke-linecap="round" fill="none"/>
      <circle cx="36" cy="166" r="8" fill="#E9B98F"/><circle cx="124" cy="166" r="8" fill="#E9B98F"/>
      <path d="M52 84 Q52 38 80 38 Q108 38 108 84 Q108 104 80 106 Q52 104 52 84 Z" fill="var(--you)"/>
      <path d="M58 82 Q58 50 80 50 Q102 50 102 82 Q102 98 80 99 Q58 98 58 82 Z" fill="#E9B98F"/>
      ${band}${eyes}
      <path d="M73 86 Q80 91 87 86" stroke="#2C2C2A" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${gear.join("")}${halo}
    </g>
  </svg>`;
}
