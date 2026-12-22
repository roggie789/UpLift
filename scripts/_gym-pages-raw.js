function gHead(title,back,right){return `<header class="subhead"><button class="icon-btn" data-a="${back==="HOME"?"section":"g-screen"}" data-v="${back==="HOME"?"home":back}" aria-label="Back">${ic("chevron-left")}</button><h1 class="h-sub">${title}</h1>${right||"<span></span>"}</header>`}
/* Peek (13 Oct, Tom): during a workout, Clan / Stats (and pages reached from them) open over the workout; their back button (top-left)
   returns to the workout. The workout keeps running underneath. */
function renderGym(){const g=G();
  if(g.active){if(!S.gPeek)return renderWorkout();const keep=g.screen;g.screen=S.gPeek;
    try{return renderGymPage()}finally{g.screen=keep}}
  S.gPeek=null;return renderGymPage()}
/* ===== Muscle map (27 Oct, Tom): an anatomy body, front + back. Muscles you've trained in the LAST 7 DAYS (rolling) light up
   in their push/pull/legs/core colour; untrained ones stay plain, so you can see what to hit next.
   Counting: every ticked set gives its main muscles 1 set and its helper muscles ½ set. Cardio doesn't count; holds and assisted do.
   Shades: 0 = plain · under 5 = light · 5–9 = medium · 10+ = full (≈10 hard sets a muscle a week is a common guideline). */
const MUS={chest:["Chest","push"],shoulders:["Shoulders","push"],triceps:["Triceps","push"],
  lats:["Lats & upper back","pull"],traps:["Traps","pull"],reardelts:["Rear delts","pull"],biceps:["Biceps","pull"],forearms:["Forearms","pull"],lowerback:["Lower back","pull"],
  quads:["Quads","legs"],hamstrings:["Hamstrings","legs"],glutes:["Glutes","legs"],adductors:["Inner thighs","legs"],calves:["Calves","legs"],
  abs:["Abs","core"],obliques:["Obliques","core"]};
const MUS_TARGET=10;
/* exercise → muscles. Returns {p:[main], s:[helpers]}. Rules by keyword, checked in order; first match wins. */
const MUS_RULES=[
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
const _musMemo={};
function exMuscles(n){if(n in _musMemo)return _musMemo[n];let r={p:[],s:[]};
  if(exKind(n)!=="cardio"&&(n in EX_MULT||(G().customMus||{})[n])){const c=(G().customMus||{})[n];if(c)r=c;else for(const[re,p,s]of MUS_RULES)if(re.test(n)){r={p,s};break}}
  return _musMemo[n]=r}
/* sets per muscle over the rolling last 7 days (+ which exercises fed it) */
function musWeek(){const since=Date.now()-7*864e5,out={};Object.keys(MUS).forEach(k=>out[k]={sets:0,ex:{},last:null});
  wList().forEach(w=>{const t=new Date(w.end||w.start).getTime();if(!(t>=since))return;(w.exercises||[]).forEach(x=>{const m=exMuscles(x.name),n=(x.sets||[]).filter(s=>s.done).length;if(!n)return;
    const add=(k,f)=>{const o=out[k];if(!o)return;o.sets+=n*f;o.ex[x.name]=(o.ex[x.name]||0)+n*f;if(!o.last||t>o.last)o.last=t};m.p.forEach(k=>add(k,1));m.s.forEach(k=>add(k,.5))})});
  return out}
const musLvl=v=>v<=0?0:v<5?1:v<10?2:3;
/* The figure: original simple-shape anatomy. Left half is drawn, then mirrored for the right half. */
const MUS_FRONT={traps:"M53 33 L45 40 L55 39 Z",shoulders:"M44 41 C35 41 30 48 30 58 L38 60 C38 52 41 46 47 43 Z",
  chest:"M48 43 L58.5 42 L58.5 61 C52 64 45 63 40 59 C40 51 42 46 48 43 Z",biceps:"M30 61 L38 62 C38.5 70 38 76 36.5 80 C33 82 30 81 28 78 C27.5 72 28.5 66 30 61 Z",
  forearms:"M27.5 82 L36.5 84 C35.5 92 34.5 99 33.5 106 L27 105 C25.5 97 25.5 89 27.5 82 Z",
  abs:"M51.5 65 H58.5 V73 H51.5 Z M51.5 75 H58.5 V83 H51.5 Z M51.5 85 H58.5 V94 H51.5 Z M52 96 H58.5 V104 C55.5 104 53 101 52 96 Z",
  obliques:"M41 62 L49.5 66 L49.5 96 C45.5 95 42.5 91 41.5 85 C40.5 77 40.5 69 41 62 Z",
  quads:"M42 106 C47 107 51 109 54.5 112 L54 151 C50 156 45.5 156 43 152 C39 139 38.5 120 42 106 Z",
  adductors:"M56.5 112 L59 114 L59 138 C58 141 57 143 56 145 Z",
  calves:"M43 163 C46 161 51 161 53.5 163 C53.5 175 52 188 50.5 197 L46.5 197 C43.5 187 42 174 43 163 Z"};
const MUS_BACK={traps:"M60 30 L53 33 L44 41 L52 46 L60 63 Z",reardelts:"M43.5 41 C35 41 30 48 30 57 L38 59 C38 51 41 46 46.5 44 Z",
  triceps:"M30 59.5 L38 60.5 C38.5 68 38 75 36.5 80 C33 82 30 81 28 78 C27.5 71 28.5 65 30 59.5 Z",forearms:"M27.5 82 L36.5 84 C35.5 92 34.5 99 33.5 106 L27 105 C25.5 97 25.5 89 27.5 82 Z",
  lats:"M51.5 47.5 L58.5 64 L58.5 80 C54 87 47.5 89 44 85.5 C41 76 40.5 63 42 50.5 Z",lowerback:"M52 84 L58.5 81.5 L58.5 100 L50.5 100 C50.5 94 51 89 52 84 Z",
  glutes:"M42.5 101.5 L58.5 102 L58.5 124 C52 128.5 45.5 127 41.5 121 C40.5 113 41 106 42.5 101.5 Z",
  hamstrings:"M41.5 125 C46 128.5 52 130 55.5 129 L54.5 156 C50.5 160 45.5 160 43 156.5 C40 147 39.5 135 41.5 125 Z",
  calves:"M42.5 164 C46 159.5 52 159.5 55 165 C56 176 53.5 188 50.5 197 L46.5 197 C42.5 187 40.5 175 42.5 164 Z"};
function musFig(map,W,label){const mir=s=>`<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
  const base=`<ellipse class="mm-base" cx="60" cy="17" rx="10" ry="12"/><rect class="mm-base" x="54.5" y="27" width="11" height="8" rx="3"/>
    <path class="mm-base" d="M51 104 Q60 109 69 104 L69 112 Q60 115 51 112 Z"/><ellipse class="mm-base" cx="29.5" cy="111" rx="4" ry="4.5"/><ellipse class="mm-base" cx="90.5" cy="111" rx="4" ry="4.5"/>
    <ellipse class="mm-base" cx="48.5" cy="158.5" rx="5" ry="3.5"/><ellipse class="mm-base" cx="71.5" cy="158.5" rx="5" ry="3.5"/><path class="mm-base" d="M45 199 h7 l1.5 6 h-10 Z M68 199 h7 l1.5 6 h-10 Z"/>`;
  const parts=Object.entries(map).map(([k,d])=>{const v=W[k].sets,l=musLvl(v),c=PPL[MUS[k][1]].c;const p=`<path d="${d}"/>`;
    return `<g class="mm-m l${l}" style="--mc:${c}" data-a="g-mm-open" data-v="${k}" role="button" tabindex="0" aria-label="${MUS[k][0]}: ${fmtSetsN(v)} sets in the last 7 days">${p}${mir(p)}</g>`}).join("");
  return `<figure class="mm-fig"><svg viewBox="22 2 76 206" aria-hidden="false">${base}${parts}</svg><figcaption>${label}</figcaption></figure>`}
const fmtSetsN=v=>(Math.round(v*2)/2).toString();
function muscleCard(){const W=musWeek(),keys=Object.keys(MUS),hit=keys.filter(k=>W[k].sets>0).length;
  const need=keys.filter(k=>W[k].sets<5).sort((a,b)=>W[a].sets-W[b].sets);
  return `<section class="mm-card" aria-label="Muscle map"><div class="mm-head"><div><h2>Muscle map</h2><small>Last 7 days · ${hit}/${keys.length} muscles hit</small></div></div>
    <div class="mm-key" aria-hidden="true"><span class="mm-kl">Sets</span>${["0","1–4","5–9","10+"].map((t,i)=>`<span class="mm-k l${i}"><i></i>${t}</span>`).join("")}</div>
    <div class="mm-figs">${musFig(MUS_FRONT,W,"Front")}${musFig(MUS_BACK,W,"Back")}</div>
    ${need.length?`<div class="mm-need"><b>${ic("target")}Needs work</b><div class="mm-chips">${need.map(k=>`<button class="mm-chip" data-a="g-mm-open" data-v="${k}" style="--mc:${PPL[MUS[k][1]].c}"><i></i>${MUS[k][0]}<small>${fmtSetsN(W[k].sets)}</small></button>`).join("")}</div></div>`
      :`<p class="mm-all">${ic("trophy")}Every muscle has 5+ sets this week. Nice balance.</p>`}
  </section>`}
/* tap a muscle → what fed it this week + what to do */
function musSuggest(k){const mine={},lib=[];wList().forEach(w=>(w.exercises||[]).forEach(x=>{if(exMuscles(x.name).p.includes(k))mine[x.name]=(mine[x.name]||0)+1}));
  /* library picks: lifts where this muscle is the main focus first, and no more than 2 of the same type (…Deadlift, …Curl) so the list is varied */
  Object.keys(EX_MULT).forEach(n=>{const m=exMuscles(n);if(m.p.includes(k)&&!(n in mine))lib.push([n,m.p[0]===k?0:1,m.p.length])});
  lib.sort((a,b)=>a[1]-b[1]||a[2]-b[2]);const seen={},pick=[];Object.keys(mine).forEach(n=>{const t=n.split(" ").pop();seen[t]=(seen[t]||0)+1});
  for(const[n]of lib){const t=n.replace(/\s*\(.*\)$/,"").split(" ").pop();if((seen[t]||0)>=2)continue;seen[t]=(seen[t]||0)+1;pick.push(n);if(pick.length>=6)break}
  return [...Object.entries(mine).sort((a,b)=>b[1]-a[1]).map(x=>[x[0],true]),...pick.map(n=>[n,false])].slice(0,7)}
function musSheet(k){const W=musWeek(),o=W[k],[name,side]=MUS[k],c=PPL[side].c,pct=Math.min(100,o.sets/MUS_TARGET*100);
  const days=o.last?Math.floor((Date.now()-o.last)/864e5):null,act=!!G().active&&!G().active.editOf;
  const fed=Object.entries(o.ex).sort((a,b)=>b[1]-a[1]);
  return `<div class="sheet-head"><div><div class="eyebrow" style="color:${c}">${PPL[side].name} · last 7 days</div><h2 id="g-title">${name}</h2></div><button class="icon-btn" data-a="close" aria-label="Close">${ic("x")}</button></div>
    <div class="mms-big" style="--mc:${c}"><b>${fmtSetsN(o.sets)}</b><span>of ~${MUS_TARGET} sets</span></div>
    <div class="mms-bar" style="--mc:${c}"><i style="width:${pct}%"></i></div>
    <p class="mms-sub">${o.sets?`Last hit ${days===0?"today":days===1?"yesterday":days+" days ago"}.`:"Not trained in the last 7 days."} ${o.sets>=MUS_TARGET?"Plenty this week.":o.sets?`About ${fmtSetsN(Math.max(0,MUS_TARGET-o.sets))} more sets to reach ~${MUS_TARGET}.`:`Aim for about ${MUS_TARGET} sets a week.`}</p>
    ${fed.length?`<div class="mms-sec"><span class="lbl">This week</span>${fed.map(([n,v])=>`<div class="mms-row"><span>${esc(n)}</span><b>${fmtSetsN(v)}</b></div>`).join("")}<p class="mms-note">Helper muscles count as half a set.</p></div>`:""}
    <div class="mms-sec"><span class="lbl">${act?"Tap to add to your workout":"Exercises that hit it"}</span>${musSuggest(k).map(([n,mine])=>act?`<button class="mms-row mms-pick" data-a="g-mm-add" data-v="${esc(n)}"><span>${esc(n)}${mine?` <em>you've done this</em>`:""}</span>${ic("plus")}</button>`:`<div class="mms-row"><span>${esc(n)}${mine?` <em>you've done this</em>`:""}</span></div>`).join("")}</div>`}
function renderGymPage(){
  const g=G();
  if(g.screen==="history")return renderHistory();
  if(g.screen==="prs")return renderPRs();
  if(g.screen==="templates")return renderTemplates();
  if(g.screen==="badges")return renderBadges();
  if(g.screen==="clan")return renderClan();
  if(g.screen==="clancreate")return renderClanCreate();
  if(g.screen==="clanhist")return renderClanHist();
  if(g.screen==="friend")return renderFriend();
  if(g.screen==="start")return renderStart();
  if(g.screen==="stats")return renderStats();
  if(g.screen==="ringhist")return renderGymRingHist();
  if(g.screen==="exercises")return renderExercises();
  if(g.screen==="exdetail")return renderExDetail();
  if(g.screen==="bodyweight")return renderBW();
  const d=today(),ws=wList(),mk=keyOf(d).slice(0,7);
  const month=ws.filter(w=>(w.end||"").slice(0,7)===mk).length,allXp=ws.reduce((a,w)=>a+wXP(w),0);
  return `${bigHead("Gym")}
  ${todayPlanCard()}
  ${liftBlock()}
  ${gymDayN()<=ROOK_D?"":formStrip()}
  
  ${beatCard()}
  <div class="gtiles three">
    <button class="gtile" data-a="g-screen" data-v="templates">${ic("list-checks")}<b>Templates</b><small>${tList().length} saved</small></button>
    <button class="gtile clan" data-a="g-screen" data-v="clan">${ic("crown")}<b>Clan</b><small>Boss fight live</small></button>
    <button class="gtile" data-a="g-screen" data-v="stats">${ic("network")}<b>Stats</b><small>PRs & badges</small></button>
  </div>
  ${gymTrainGrid()}
  
  ${(()=>{const ws=wList();let lastM="";const body=battleLog(ws);
    return `<div class="sechead gh-head"><h2>Workout history</h2>${ws.length?`<small class="gh-count">${ws.length} session${ws.length===1?"":"s"}</small>`:""}</div>
  ${ws.length?`<div class="gh-wrap"><div class="gh-scroll" data-ghs>${body}</div><span class="gh-pill" aria-hidden="true"></span></div>`:`<div class="empty">No workouts yet. Tap <b>LIFT</b> to log your first.</div>`}`})()}`
}
/* Session type colours (Tom, 3 Oct): push = orange (Gym button), pull = purple, legs = green (Habits button).
   A workout/template is classified by which group has the most sets; custom or unknown exercises don't count. */
const PPL={push:{name:"Push",c:"#D85A30"},pull:{name:"Pull",c:"#5B5BD6"},legs:{name:"Legs",c:"#2F9E6B"},core:{name:"Core",c:"#D9A521"},cardio:{name:"Cardio",c:"#E0457B"}};
/* 29 Nov (Tom): Monochrome swaps the Push/Pull/Legs/Core/Cardio colours for clear grey steps */
const PPL_ORIG=Object.fromEntries(Object.entries(PPL).map(([k,v])=>[k,v.c]));
const PPL_THEME={ember:"#E5383B,#FFA62B,#FF6B3D,#FFD166,#FF8C5A",neon:"#FF2EC4,#00E5FF,#39FF14,#FFE600,#B967FF",pastel:"#F7B3C6,#CFA9E8,#9FE3C6,#FDDF88,#F9A98B",forest:"#347338,#6E9E68,#A5BF99,#8FB08A,#1F5A34",ocean:"#FF8C69,#1F78C2,#2EC4C4,#F2D27A,#4FD6A5",galaxy:"#FF6FB5,#6CA8FF,#4FD1C5,#FFC85A,#7C6CFF",cyberpunk:"#FF2A6D,#00E5FF,#05FFA1,#F9F871,#B967FF",mars:"#D4492A,#E8A33A,#C9785A,#F2C14E,#F08A55",carbon:"#E5322D,#29B6F6,#B8BEC6,#F2C14E,#FF7A45",chrome:"#3A4352,#8FB8DA,#9BC7B5,#C9A85A,#AEB6C2",concrete:"#F2B705,#7DA4B8,#5C5C5A,#E0782A,#A3A39C",terminal:"#33FF66,#33D6FF,#FFB000,#E6FF4D,#FF5F56",matrix:"#00FF41,#00C83A,#7DFFA0,#B8FF5C,#008F11",glitch:"#FF003C,#00F0FF,#F5F500,#B26BFF,#FFFFFF",vhs:"#FC5185,#3FC1C9,#F6D55C,#ED553B,#A78BFA",y2k:"#FF5FCF,#3AD0FF,#B6F23A,#FFC23A,#7B61FF",arcade:"#FF4D4D,#3BA7FF,#2EE6A6,#FFD23F,#C26BFF",midnight:"#8A7BFF,#5CC8FF,#4FD1C5,#F2C14E,#FF8FB1",zen:"#B5835A,#8FA9A3,#7C9A6A,#C9A85A,#C98B8B",focus:"#2D6CDF,#6E9BEA,#2B2B2B,#8A8A8A,#B9CDF3",pgold:"#E6B437,#B8860B,#F2D27A,#8C6A1C,#FFF1B8",pdiamond:"#74CFF5,#B7C6FF,#9EF0E0,#F7B7E0,#2A8FD0"};
/* 29 Nov (Tom): every theme gets its own Push/Pull/Legs/Core/Cardio colours (grid + key) */
function pplTheme(id,dark){if(id==="mono")return pplMono(true,dark);const t=PPL_THEME[id];const ks=Object.keys(PPL);ks.forEach((k,i)=>{PPL[k].c=t?t.split(",")[i]:PPL_ORIG[k]});GYM_COLOR=t?t.split(",")[0]:"#D85A30"}
function pplMono(on,dark){const L={push:"#111111",pull:"#4A4A4A",legs:"#7E7E7E",core:"#AAAAAA",cardio:"#CFCFCF"},D={push:"#FFFFFF",pull:"#BDBDBD",legs:"#8A8A8A",core:"#5C5C5C",cardio:"#383838"};for(const k in PPL)PPL[k].c=on?(dark?D:L)[k]:PPL_ORIG[k];GYM_COLOR=on?(dark?"#FFFFFF":"#111111"):"#D85A30"}
const PPL_OF={Chest:"push",Shoulders:"push",Triceps:"push",Back:"pull",Biceps:"pull",Legs:"legs",Core:"core",Cardio:"cardio"};
/* Strength card (12 Oct): Push / Pull / Legs / Core each level up from the XP earned on that kind of exercise
   (set XP incl. fatigue + month bonus, recalculated from finished workouts). Uses the player level curve.
   Custom exercises you type in don't count towards a strength (we can't tell what they train). */
const STR=[["push","Bench","#D85A30"],["pull","Deadlift","#5B5BD6"],["legs","Squat","#2F9E6B"]];
/* Top Trumps strength (14 Oct, from the Notion bible): compound lifts only, Core removed.
   Score = min(100, 100 × (E1RM ÷ (bodyweight × target))^0.6). Push = bench, Pull = deadlift, Legs = squat.
   Total = (push + pull + legs) ÷ 3 (Notion's bench+squat+deadlift /300, shown out of 100). */
const STR_LIFTS={push:{"Barbell Flat Bench Press":1.8},pull:{"Conventional Deadlift":3,"Sumo Deadlift":3},legs:{"Back Squat":2.5}};
/* Female targets (14 Oct): male targets scaled by the female:male elite ratio from StrengthLog standards
   (bench ≈0.67, squat ≈0.84, deadlift ≈0.80) → bench 1.2×, squat 2.1×, deadlift 2.4× bodyweight. */
const STR_LIFTS_F={push:{"Barbell Flat Bench Press":1.2},pull:{"Conventional Deadlift":2.4,"Sumo Deadlift":2.4},legs:{"Back Squat":2.1}};
/* 23 Nov (Tom): variants count towards the lift badges. Each variant's target = main lift target × how strong it typically is vs the main lift
   (e.g. incline bench ≈ 85% of flat bench, so an incline E1RM of 85 scores like a flat bench of 100). Dumbbell presses are per dumbbell. First-pass ratios to tune. */
const STR_VARIANTS={push:{"Barbell Incline Bench Press":.85,"Barbell Decline Bench Press":1.05,"Close-Grip Bench Press":.9,"Smith Machine Bench Press":1,"Smith Machine Incline Press":.85,"Dumbbell Flat Press":.4,"Dumbbell Incline Press":.35},
  legs:{"Front Squat":.85,"Safety Bar Squat":.9,"Box Squat":.95,"Pause Squat":.9,"Smith Machine Squat":1,"Zercher Squat":.8,"Hack Squat (Barbell)":.75},
  pull:{"Trap Bar Deadlift":1.05,"Deficit Deadlift":.92,"Snatch-Grip Deadlift":.85,"Rack Pull":1.15,"Romanian Deadlift":.75,"Stiff-Leg Deadlift":.72}};
const strWithVar=B=>{const o={};for(const a in B){const base=Object.values(B[a])[0];o[a]={...Object.fromEntries(Object.entries(STR_VARIANTS[a]||{}).map(([n,f])=>[n,+(base*f).toFixed(3)])),...B[a]}}return o};
const STR_LIFTS_V=strWithVar(STR_LIFTS),STR_LIFTS_FV=strWithVar(STR_LIFTS_F);
const strLifts=()=>(S.profile&&S.profile.sex==="female")?STR_LIFTS_FV:STR_LIFTS_V;
const strOf=n=>EX_GROUP[n]==="Core"?"core":PPL_OF[EX_GROUP[n]]||null;
let _strCache=null;
function strengthXP(){const ws=wList(),key=ws.length+"|"+(ws[0]&&ws[0].end)+"|"+(G().bw||[]).length;if(_strCache&&_strCache.key===key)return _strCache.v;
  const v={push:0,pull:0,legs:0,core:0},best={};ws.forEach(w=>{const c=workoutCalc(JSON.parse(JSON.stringify(w)));(w.exercises||[]).forEach((x,i)=>{const k=strOf(x.name);if(!k)return;v[k]+=(c.per[i]||0)*c.mult;
    (x.sets||[]).forEach(st=>{const r=+st.reps||0;if(st.done===false||r<=0||r>12)return;const e=e1(ld(x.name,st,w.end),r);if(!best[k]||e>best[k].e)best[k]={e,name:x.name}})})});
  _strCache={key,v:{xp:v,best}};return _strCache.v}
/* Strength score (12 Oct, Tom): 0–100 per area from strength-to-weight.
   Each exercise has an "elite" ratio = E1RM ÷ bodyweight that scores 100 (bodyweight moves include the bodyweight share).
   Exercise score = 100 × (ratio ÷ elite)^1.5, capped 100 (the curve makes the top end hard to reach). Sets up to 20 reps count. Area score = your best exercise score in that area over the last 90 days.
   Strength score = average of all four areas (an untrained area counts as 0 and pulls it down). Badge tier by score: Bronze <30 · Silver 30+ · Gold 60+ · Diamond 75+ · Obsidian 85+ · Master 95+ (changed 13 Oct) (purple).
   Elite ratios are first-pass numbers to tune while testing. Dumbbell lifts are per dumbbell. */
const ELITE={/* 19 Oct: big library expansion (machines, cables, variations) */"Incline Machine Chest Press":1.3,"Decline Machine Chest Press":1.6,"Converging Chest Press":1.4,"Wide Chest Press Machine":1.4,"Iso-Lateral Chest Press":2.0,"Iso-Lateral Incline Press":1.8,"Iso-Lateral Decline Press":2.0,"Plate-Loaded Incline Press":1.8,"Smith Machine Incline Press":1.6,"Smith Machine Decline Press":1.9,"Cable Chest Press":0.8,"Cable Crossover":0.5,"Low-to-High Cable Fly":0.4,"High-to-Low Cable Fly":0.45,"Single-Arm Cable Fly":0.25,"Multi Flight (Chest Fly)":1.0,"Seated Chest Fly Machine":1.1,"Dumbbell Fly":0.45,"Incline Dumbbell Fly":0.4,"Barbell Floor Press":1.8,"Dumbbell Floor Press":0.7,"Svend Press":0.3,"Landmine Squeeze Press":0.8,"Incline Push-Up":1.8,"Decline Push-Up":1.8,"Deficit Push-Up":1.8,"Archer Push-Up":1.8,"Clap Push-Up":1.8,"Multi Flight (Rear Delt)":0.8,"Multi Flight (Lateral Raise)":0.6,"Multi Flight (Front Raise)":0.6,"Lateral Raise Machine":0.7,"Reverse Pec Deck":0.8,"Face Pull":0.5,"Cable Rear Delt Fly":0.3,"Bent-Over Dumbbell Rear Delt Fly":0.25,"Seated Dumbbell Lateral Raise":0.3,"Lean-Away Lateral Raise":0.25,"Plate Front Raise":0.35,"Cable Front Raise":0.3,"Cable Y-Raise":0.2,"Barbell Upright Row":0.9,"Dumbbell Upright Row":0.35,"Behind-the-Neck Press":1.2,"Z Press":1.1,"Landmine Press (Two-Hand)":1.0,"Plate-Loaded Shoulder Press":1.3,"Iso-Lateral Shoulder Press":1.2,"Kettlebell Overhead Press":0.5,"Bradford Press":1.1,"Cuban Press":0.3,"Cable Shoulder Press":0.8,"Triceps Extension Machine":1.0,"Cable Kickback":0.25,"Dumbbell Kickback":0.25,"JM Press":1.2,"Tate Press":0.4,"Single-Arm Cable Pushdown":0.35,"Reverse-Grip Pushdown":0.8,"EZ Bar Overhead Extension":0.8,"Cross-Body Cable Extension":0.3,"Smith Machine Close-Grip Bench":1.5,"Seated Dip Machine":2.0,"Barbell Skull Crushers":1.0,"Bench Dips":2.0,"Diamond Push-Up":1.8,"Rack Pull":3.5,"Deficit Deadlift":3.0,"Trap Bar Deadlift":3.4,"Snatch-Grip Deadlift":2.8,"Seal Row":1.3,"Yates Row":1.8,"Meadows Row":0.8,"Kroc Row":0.8,"Landmine Row":1.5,"Chest Supported T-Bar Row":1.8,"Iso-Lateral Row":1.6,"Iso-Lateral High Row":1.4,"Iso-Lateral Low Row":1.5,"Iso-Lateral Pulldown":1.5,"Neutral Grip Lat Pulldown":1.3,"Reverse Grip Lat Pulldown":1.3,"Machine Lat Pulldown":1.3,"Machine Pullover":1.0,"Dumbbell Pullover":0.6,"Single-Arm Cable Row":0.7,"Rope Straight-Arm Pulldown":0.6,"Smith Machine Row":1.4,"Trap Bar Shrug":2.5,"Smith Machine Shrug":2.0,"Reverse Hyper":1.0,"Wide Grip Pull-Up":1.9,"Inverted Row":2.0,"Back Extension":1.5,"Hammer Curl":0.5,"Cross-Body Hammer Curl":0.45,"Rope Hammer Curl":0.7,"Concentration Curl":0.35,"Dumbbell Preacher Curl":0.35,"Cable Preacher Curl":0.7,"Bicep Curl Machine":0.8,"Reverse Curl (EZ Bar)":0.7,"High Cable Curl":0.35,"21s":0.7,"Wrist Curl":0.6,"Reverse Wrist Curl":0.4,"Pendulum Squat":2.5,"Belt Squat":2.5,"V-Squat Machine":2.5,"Horizontal Leg Press":3.5,"Vertical Leg Press":4.0,"Box Squat":2.6,"Pause Squat":2.4,"Safety Bar Squat":2.5,"Zercher Squat":2.0,"Overhead Squat":1.5,"Smith Machine Split Squat":1.0,"Smith Machine Lunge":1.0,"Barbell Lunge":1.4,"Dumbbell Lunge":0.6,"Reverse Lunge":0.6,"Lateral Lunge":0.5,"Barbell Step-Up":1.2,"Stiff-Leg Deadlift":2.4,"Standing Leg Curl":0.5,"Single-Leg Leg Extension":0.7,"Hip Abduction Machine":1.5,"Hip Adduction Machine":1.5,"Glute Kickback Machine":1.0,"Cable Glute Kickback":0.4,"Cable Pull-Through":1.2,"Barbell Glute Bridge":3.0,"Hip Thrust Machine":3.0,"Smith Machine Hip Thrust":3.0,"Leg Press Calf Raise":4.0,"Smith Machine Calf Raise":2.5,"Donkey Calf Raise":2.5,"Tibialis Raise":0.3,"Kettlebell Swing":0.8,"Power Clean":1.5,"Hang Clean":1.4,"Clean and Jerk":1.6,"Snatch":1.25,"Sissy Squat":1.5,"Nordic Hamstring Curl":1.5,"Single-Leg Calf Raise":1.5,"Ab Crunch Machine":1.2,"Torso Rotation Machine":1.0,"Cable Woodchopper":0.6,"Pallof Press":0.4,"Dumbbell Side Bend":0.5,"Landmine Rotation":0.5,"Decline Sit-Up":1.4,"Hanging Knee Raise":1.0,"Captain's Chair Leg Raise":0.9,"Toes-to-Bar":0.9,"Dragon Flag":1.0,"V-Up":1.0,"Bicycle Crunch":1.0,"Lying Leg Raise":0.9,"Barbell Flat Bench Press":2,"Barbell Incline Bench Press":1.75,"Barbell Decline Bench Press":2.1,"Close-Grip Bench Press":1.8,"Dumbbell Flat Press":.8,"Dumbbell Incline Press":.72,"Dumbbell Decline Press":.82,"Push-Up":1.8,"Weighted Push-Up":2,"Dips (Chest Bias)":2.2,"Weighted Dips":2.2,"Ring Dips":2,"Machine Chest Press":1.9,"Smith Machine Bench Press":2,
 "Barbell Overhead Press (Standing)":1.35,"Barbell Overhead Press (Seated)":1.4,"Push Press":1.7,"Dumbbell Shoulder Press (Seated)":.6,"Dumbbell Shoulder Press (Standing)":.55,"Arnold Press":.5,"Pike Push-Up":1.6,"Handstand Push-Up (Wall)":1.9,"Strict Handstand Push-Up":1.8,"Dumbbell Lateral Raise":.35,"Machine Shoulder Press":1.4,
 "Weighted Dips (Triceps Bias)":2.2,"Skull Crushers (EZ Bar)":1,"Triceps Pushdown":1,"Rope Pushdown":.9,
 "Conventional Deadlift":3.25,"Sumo Deadlift":3.25,"Barbell Bent Over Row":1.75,"Pendlay Row":1.7,"T-Bar Row":1.8,"Pull-Up":2,"Chin-Up":2.1,"Neutral Grip Pull-Up":2.05,"Weighted Pull-Up":2,"Weighted Chin-Up":2.1,"Chest-to-Bar Pull-Up":1.9,"Muscle-Up":1.7,"Single Arm Dumbbell Row":.9,"Seated Cable Row":1.75,"Lat Pulldown":1.6,"Barbell Shrug":3,"Dumbbell Shrug":1.1,
 "Barbell Curl":1,"EZ Bar Curl":1,"Dumbbell Curl":.45,"Ring Chin-Up":2,
 "Back Squat":2.75,"Front Squat":2.25,"Romanian Deadlift":2.5,"Goblet Squat":1,"Bulgarian Split Squat":.75,"Bodyweight Squat":2.5,"Pistol Squat":2.2,"Leg Press":5,"Hip Thrust":3.5,"Good Morning":1.5,"Hack Machine Squat":3.5,"Leg Extension":1.5,"Seated Leg Curl":1.2,"Lying Leg Curl":1.1,"Standing Calf Raise":3,
 "Sit-Up":1.2,"Crunch":1,"Hanging Leg Raise":.9,"Ab Wheel Rollout":1.2,"Russian Twist":.9,"Weighted Sit-Up":1.4,"Cable Crunch":1.5,
 /* 14 Oct: every lift now has its own ratio (no loose group defaults); machines/cables set lower because stacks read heavy */
 "Plate-Loaded Chest Press":2,"Pec Deck":1.2,"Cable Chest Fly":0.5,"Single-Arm Dumbbell Press":0.55,"Single-Arm Landmine Press":0.8,"Cable Lateral Raise":0.3,"Front Raise":0.3,"Rear Delt Machine":0.8,"Smith Machine OHP":1.4,"Dumbbell Skull Crushers":0.35,"Overhead Dumbbell Extension":0.5,"Single-Arm Overhead Extension":0.25,"Straight Bar Pushdown":1,"Overhead Cable Extension":0.9,"Machine Dip":2,"Chest Supported Dumbbell Row":0.75,"Incline Bench Dumbbell Row":0.75,"Renegade Row":0.5,"Close Grip Cable Row":1.75,"Wide Grip Cable Row":1.5,"Plate Loaded Row":2,"Machine Row":1.75,"Chest Supported Machine Row":1.75,"Straight Arm Pulldown":0.8,"Lat Prayer":0.8,"Cable Pullover":0.8,"Wide Grip Lat Pulldown":1.5,"Close Grip Lat Pulldown":1.6,"Single Arm Lat Pulldown":0.8,"Behind-The-Back Barbell Shrug":2.5,"Farmer's Carry":1.2,"Overhead Carry":0.6,"Machine Shrug":3,"Cable Upright Row":1,"Alternating Dumbbell Curl":0.45,"Incline Dumbbell Curl":0.4,"Spider Curl":0.4,"Drag Curl":0.9,"Zottman Curl":0.4,"Preacher Curl (EZ Bar)":0.9,"Machine Preacher Curl":1,"Cable Curl":0.9,"Rope Cable Curl":0.8,"Bayesian Cable Curl":0.4,"Hack Squat (Barbell)":2,"Dumbbell Step-Up":0.9,"Dumbbell Romanian Deadlift":1,"Single-Leg Romanian Deadlift":0.7,"Jump Squat":1.6,"Smith Machine Squat":2.75,"Single-Leg Press":2.5,"Walking Lunge (Weighted)":0.9,"Single-Leg Hip Thrust":1.5,"Glute Ham Raise":1.3,"Seated Calf Raise":2.5};
const ELITE_GROUP={Chest:1.8,Shoulders:1,Triceps:1,Back:1.7,Biceps:.8,Legs:2.5,Core:1.2};
/* 14 Oct (Tom): harder — steeper curve, and each area = AVERAGE of your best score on every lift you did in it (last 90 days) */
const STR_CURVE=0.6;
const STR_TIERS=[{min:0,tier:"Bronze",c1:"#E7A56B",c2:"#9A5B2A",pips:1},{min:30,tier:"Silver",c1:"#E9EEF2",c2:"#8B97A3",pips:2},{min:60,tier:"Gold",c1:"#FBE08A",c2:"#B8860B",pips:3},{min:75,tier:"Diamond",c1:"#C8F3FF",c2:"#3C8FC7",pips:3},{min:85,tier:"Obsidian",c1:"#6E6A86",c2:"#1C1A26",pips:3},{min:95,tier:"Master",c1:"#E2C6FF",c2:"#6A2BD1",pips:3}];
const strTier=v=>STR_TIERS.filter(t=>v>=t.min).pop();
let _ssCache=null;
function strengthScore(){const ws=wList(),key=ws.length+"|"+(ws[0]&&ws[0].end)+"|"+JSON.stringify(G().bw||[])+"|"+((S.profile||{}).sex||"");if(_ssCache&&_ssCache.key===key)return _ssCache.v;
  const lim=new Date(Date.now()-90*864e5).toISOString(),area={push:0,pull:0,legs:0},top={};let hasBW=(G().bw||[]).length>0;
  if(hasBW)ws.forEach(w=>{if(!w.end||w.end<lim)return;const bw=bwOn(w.end);if(!bw)return;(w.exercises||[]).forEach(x=>{
    const SL=strLifts(),k=Object.keys(SL).find(a=>SL[a][x.name]);if(!k)return;const tgt=SL[k][x.name];
    (x.sets||[]).forEach(st=>{const r=+st.reps||0;if(st.done===false||r<=0||r>12)return;const sc=Math.min(100,100*Math.pow(e1(ld(x.name,st,w.end),r)/(bw*tgt),STR_CURVE));if(sc>area[k]){area[k]=sc;top[k]=x.name}})})});
  const trained=Object.keys(area).filter(k=>area[k]>0),total=(area.push+area.pull+area.legs)/3;
  const v={hasBW,area:Object.fromEntries(Object.entries(area).map(([k,x])=>[k,Math.round(x)])),top,total:Math.round(total),trained:trained.length};_ssCache={key,v};return v}
function strBadge(v,size){const t=strTier(v);return emblem({...t,title:""},v,size)}
/* faster curve than the player level: 40 XP to Level 1, then +40 each level (L5 = 600, L10 = 2,200, L20 = 8,400) */
function strLvl(xp){let L=0,need=40,rem=xp;while(rem>=need){rem-=need;L++;need=40*(L+1)}return{L,into:rem,need,pct:rem/need*100}}
/* Top Trumps–style strength card (12 Oct, Tom): framed in the tier's metal, big overall rating, emblem art panel,
   stat rows with chunky numbers. Tier colours come from STR_TIERS. */
/* Strength card, Tom's sketch (12 Oct): name on top, a big hex with the overall score in it, then a row of four shield badges
   (one per section, in its colour, rimmed in that section's own tier metal) with a body-part icon and "51/100" underneath. */
/* line icons in the same style as the habit icons (24×24, 2px round strokes) */
const STR_SVG={
 push:`<circle cx="9" cy="4.5" r="2.5"/><path d="M9 7v6"/><circle cx="4.5" cy="12.5" r="1.5"/><path d="M7 13h6.5l3 3v5"/><path d="M2 16h13"/><path d="M4 16v5"/><path d="M13 16v5"/>`,
 pull:`<circle cx="11" cy="3.5" r="1.8"/><path d="M11 6l-5 6l3 5l-1 4"/><path d="M11 6.5l3.2 7.5"/><circle cx="15" cy="17" r="3.5"/><path d="M2 21h20"/>`,
 legs:`<circle cx="8.5" cy="6.5" r="3"/><circle cx="14.5" cy="3.5" r="1.5"/><path d="M10.5 9l-4.5 6l8 1l-2 5"/><path d="M11.5 8.5l2.5-2"/><path d="M3 21h18"/>`,
 core:`<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>`};
/* shiny metal: 3-stop rim gradient, glossy top highlight, bevel line and a sweeping shine clipped to the badge */
const HEXO="50,3 95,28 95,82 50,107 5,82 5,28",HEXI="50,13 86,33 86,77 50,97 14,77 14,33";
const HEXO_D="M"+HEXO.split(" ").join(" L")+" Z";
function metalDefs(id,t){return `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.c1}"/><stop offset=".45" stop-color="${shade(t.c1,.35)}"/><stop offset=".55" stop-color="${t.c1}"/><stop offset="1" stop-color="${t.c2}"/></linearGradient>
  <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient><clipPath id="${id}c"><polygon points="${HEXO}"/></clipPath>`}
/* GRIT (13 Oct, Tom: "hard-working and earned, not clean and shiny"). Shared SVG filters, injected once:
   fine dark grime speckle, light dings, and long brushed scratches. gritLayer(clip) lays them over a badge,
   clipped to its shape, plus a darkened worn rim. The old bright sweep is now a faint glint. */
const GRIT_DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="uxGrime" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 1.2"/></filter>
  <filter id="uxDings" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="21"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 3.2 -2.25"/></filter>
  <filter id="uxScratch" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".012 .75" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 4.5 -3.05"/></filter>
  <filter id="uxBlotch" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.15"/></filter>
<filter id="uxTex" x="-10%" y="-10%" width="120%" height="120%"><!-- 26 Nov (Tom): smooth gradient, no grain — lighter through the middle, softly darker at the edges --><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b"/><feComposite in="SourceAlpha" in2="b" operator="arithmetic" k2="1" k3="-1" result="edge"/><feFlood flood-color="#000" flood-opacity=".5"/><feComposite in2="edge" operator="in" result="dk"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dk"/></feMerge></filter>
<filter id="uxFine" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="5"/><feColorMatrix type="saturate" values="0"/></filter>
<linearGradient id="uxShade" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
</defs></svg>`;
try{document.body.insertAdjacentHTML("beforeend",GRIT_DEFS)}catch(e){}
/* Wear (13 Oct v2, Tom: "less grit — subtle texture, varied chinks in the armour"): a faint brushed-metal grain and soft patina,
   a lightly worn rim, plus 2–3 battle marks per badge (gouges, edge nicks, dents, scratch pairs). The marks are seeded from the
   badge's identity, so each badge has its own pattern and it never changes between renders. */
const seedRng=str=>{let h=1779033703;for(const c of String(str))h=Math.imul(h^c.charCodeAt(0),3432918353),h=h<<13|h>>>19;return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}};
const CHINK_SPOTS=[[30,13],[70,15],[87,38],[88,70],[70,95],[31,95],[12,70],[12,38],[50,8],[50,101],[78,82],[22,82]];
function chinks(seed){const r=seedRng(seed),n=2+Math.floor(r()*2),spots=CHINK_SPOTS.slice();let o="";
  for(let i=0;i<n;i++){const [x,y]=spots.splice(Math.floor(r()*spots.length),1)[0],ty=Math.floor(r()*4),a=r()*Math.PI,L=6+r()*7,dx=Math.cos(a)*L,dy=Math.sin(a)*L,f=v=>v.toFixed(1);
    if(ty===0)o+=`<path d="M${f(x)} ${f(y)} l${f(dx)} ${f(dy)}" stroke="#000" stroke-opacity=".42" stroke-width="1.6" stroke-linecap="round"/><path d="M${f(x+.9)} ${f(y+.9)} l${f(dx)} ${f(dy)}" stroke="#fff" stroke-opacity=".3" stroke-width=".8" stroke-linecap="round"/>`;
    else if(ty===1)o+=`<path d="M${f(x)} ${f(y)} q${f(2+r()*2)} ${f(.5)} ${f(3+r()*2)} ${f(1.5+r())} q${f(-1.5)} ${f(1.5)} ${f(-2.5)} ${f(2.5+r())} Z" fill="#000" fill-opacity=".26"/><path d="M${f(x)} ${f(y)} l${f(-3)} ${f(4)}" stroke="#fff" stroke-opacity=".28" stroke-width=".8"/>`;
    else if(ty===2)o+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3+r()*2)}" ry="${f(1.8+r()*1.2)}" transform="rotate(${f(a*57.3)} ${f(x)} ${f(y)})" fill="#000" fill-opacity=".22"/><path d="M${f(x-3)} ${f(y+1.6)} q3 2.2 6 0" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/>`;
    else o+=`<path d="M${f(x)} ${f(y)} l${f(dx)} ${f(dy)} M${f(x+2)} ${f(y+1.2)} l${f(dx*.7)} ${f(dy*.7)}" stroke="#000" stroke-opacity=".32" stroke-width=".9" stroke-linecap="round"/>`}
  return o}
const gritLayer=(clip,d,seed)=>`<g clip-path="url(#${clip})" pointer-events="none">
  <rect x="0" y="0" width="100" height="110" fill="url(#uxShade)"/>
  ${d?`<path d="${d}" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="4"/>`:""}</g>`;
const shineLayer=(id,seed)=>`${gritLayer(id+"c",HEXO_D,seed)}<g clip-path="url(#${id}c)"><rect class="hx-shine" x="-60" y="-10" width="34" height="140" fill="#fff" opacity=".16" transform="skewX(-20)"/></g>`;
/* Strength badges (13 Oct v2, Tom): no texture. Rim = a darker shade of the badge's own colour, a soft top-to-bottom
   gradient on the face, a light top gloss, drop shadow (CSS) and a gentle sweeping shine. */
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16),c=[n>>16,n>>8&255,n&255].map(x=>Math.round(f<0?x*(1+f):x+(255-x)*f));return"#"+c.map(x=>x.toString(16).padStart(2,"0")).join("")};
const hexClip=id=>`<clipPath id="${id}c"><polygon points="${HEXO}"/></clipPath>`;
const glint=(id,si)=>`<g clip-path="url(#${id}c)"><rect class="hx-shine${si!=null?" seq":""}" style="--si:${si||0}" x="-60" y="-10" width="30" height="140" fill="#fff" opacity=".32" transform="skewX(-20)"/></g>`;
function strHexBody(id,base,inner){return `<defs>${hexClip(id)}
    <linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(base,-.28)}"/><stop offset="1" stop-color="${shade(base,-.55)}"/></linearGradient>
    <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(inner,.14)}"/><stop offset="1" stop-color="${shade(inner,-.22)}"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${id}e" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#E4E7EC" stop-opacity=".55"/><stop offset="1" stop-color="#C9CED6" stop-opacity=".75"/></linearGradient></defs>
    <polygon points="${HEXO}" fill="url(#${id}o)"/><polygon points="${HEXI}" fill="url(#${id}i)"/>
    <polygon points="${HEXI}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>
    <polygon points="50,7 91,30 91,52 9,52 9,30" fill="url(#${id}g)" opacity=".7" clip-path="url(#${id}c)"/>
    <polygon points="${HEXO}" fill="none" stroke="url(#${id}e)" stroke-width="2.6" stroke-linejoin="round" clip-path="url(#${id}c)"/>`}
/* 26 Nov (Tom): lift badge icons — our own line art (drawn from Tom's reference poses), all three in the same style: Bench (side), Squat (front), Deadlift (front) */
const STR_ICON={"push": {"vb": "0 0 48 48", "b": "<g transform=\"translate(4 2)\"><g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"3\"><circle cx=\"17\" cy=\"10\" r=\"5.5\"/><circle cx=\"8.5\" cy=\"27\" r=\"3.2\"/><path d=\"M12.5 25h14v4h-14z\"/><path d=\"M16 25V15.5M26.5 27H32.5V40h3.5\"/><path d=\"M4 33h24\"/><path d=\"M7 33v7M25 33v7M4 40h6M22 40h6\"/></g></g>"}, "legs": {"vb": "0 0 48 48", "b": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"3\"><circle cx=\"24\" cy=\"7.5\" r=\"4\"/><path d=\"M10.5 15h27\"/><rect x=\"6.5\" y=\"9\" width=\"4\" height=\"12\" rx=\"1.2\"/><rect x=\"37.5\" y=\"9\" width=\"4\" height=\"12\" rx=\"1.2\"/><path d=\"M16 15l3 4h10l3-4\"/><path d=\"M19 19l.5 9h9l.5-9\"/><path d=\"M19.5 28l-8 4 3 10h-3M28.5 28l8 4-3 10h3\"/></g>"}, "pull": {"vb": "0 0 48 48", "b": "<g fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"3\"><circle cx=\"24\" cy=\"6.5\" r=\"4\"/><path d=\"M19 13h10l-1 13h-8z\"/><path d=\"M17.5 14l-3.5 18M30.5 14l3.5 18\"/><path d=\"M10.5 32h27\"/><rect x=\"6.5\" y=\"26\" width=\"4\" height=\"12\" rx=\"1.2\"/><rect x=\"37.5\" y=\"26\" width=\"4\" height=\"12\" rx=\"1.2\"/><path d=\"M20.5 26l-1.5 16h-3M27.5 26l1.5 16h3\"/></g>"}};
function areaBadge(k,c,v,size,si){const id="ab"+k+Math.random().toString(36).slice(2,6);
  return `<span class="ab" style="width:${size}px;height:${size*1.1}px"><svg viewBox="0 0 100 110" aria-hidden="true">${strHexBody(id,c,c)}
    ${STR_ICON[k]?`<svg x="20" y="24" width="60" height="60" viewBox="${STR_ICON[k].vb}" style="color:#fff">${STR_ICON[k].b}</svg>`:`<svg x="25" y="29" width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${STR_SVG[k]}</svg>`}${glint(id,si)}</svg></span>`}
/* overall badge (13 Oct, Tom): proper metal per tier — banded, polished rim, a deep metallic face, bright sweeping shine.
   [highlight, mid, dark] per tier. */
const TIER_METAL={Bronze:["#FFD9B3","#C87A3C","#5E2C0E"],Silver:["#FFFFFF","#B8C0CB","#4E5663"],Gold:["#FFF4B8","#E3AE2A","#6E4A04"],
  Diamond:["#EFFFFF","#6CCBF2","#173F8C"],Obsidian:["#C9C4E6","#4B4763","#0E0C15"],Master:["#F6EBFF","#A866FF","#34107E"]};
/* overall badge — reverted 13 Oct (Tom) to the version from right after the WWE-belt test:
   tier-gradient hex, dark inner panel with a light inner line, plain bold white score. */
/* 26 Nov (Tom): gym strength badge now matches the player rank badge — metal hex frame, dark tier-coloured core, top gloss, glow; the score sits where the chevrons go */
function scoreHex(v,size,si){const t=strTier(v),id="sh"+Math.random().toString(36).slice(2,7),mst=t.tier==="Master";
  return `<svg class="tt-hex emblem rkb" viewBox="0 0 100 110" width="${size}" height="${size*1.1}" aria-hidden="true" style="filter:drop-shadow(0 0 ${mst?12:8}px ${t.c1}${mst?"cc":"99"}) drop-shadow(0 6px 10px rgba(0,0,0,.4))"><defs>${metalDefs(id,t)}<radialGradient id="${id}r" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="${mst?"#7A3BEA":t.tier==="Gold"?"#F0BE3A":t.c2}"/><stop offset="1" stop-color="${t.tier==="Gold"?"#3A2700":"#05040a"}" stop-opacity=".9"/></radialGradient></defs>
    <polygon points="${HEXO}" fill="url(#${id}m)"/><polygon points="50,15 84,34 84,76 50,95 16,76 16,34" fill="url(#${id}r)"/><polygon points="50,15 84,34 84,76 50,95 16,76 16,34" fill="none" stroke="${t.c1}" stroke-width="2.5"/>
    <polygon points="50,15 84,34 84,52 16,52 16,34" fill="url(#${id}g)" opacity=".55"/>
    <text x="50" y="66" text-anchor="middle" font-family="Archivo,Arial,sans-serif" font-weight="900" font-size="${v>=100?30:36}" fill="#fff">${v}</text>${shineLayer(id)}</svg>`}
/* Stats strength (19 Oct, Tom): the rank hex is a toggle. Tap it to reveal the three lift badges (big) beneath; tap again to hide.
   The small expand button (top-right) opens the full-screen share card. */
function strengthBtn(){const Sc=strengthScore(),t=strTier(Sc.total),open=!!S.strOpen;
  const cell=(k,si)=>{const r=STR.find(x=>x[0]===k);return `<span class="sf-s sf-big" title="${r[1]}">${areaBadge(k,r[2],Sc.area[k],92,si)}<small><b>${Sc.area[k]||0}</b>/100</small><span class="sf-ln">${r[1]}</span></span>`};
  return `<div class="str-fab str3 strT ${open?"open":""}" aria-label="Strength ${Sc.total} out of 100: ${STR.map(([k,n])=>n+" "+(Sc.area[k]||0)).join(", ")}">
    <button class="sf-exp" data-a="g-strength" aria-label="Open your strength card full screen to share">${ic("maximize")}</button>
    <button class="sf-m" data-a="g-strtoggle" aria-expanded="${open}" aria-label="${open?"Hide":"Show"} your lift badges">${scoreHex(Sc.total,104,0)}<span class="sf-tier t-${t.tier.toLowerCase()}" style="--t1:${t.c1};--t2:${t.c2}">${t.tier}</span><small class="sf-hintt">${open?"Hide lifts":"Show lifts"}${ic(open?"chevron-up":"chevron-down")}</small></button>
    ${open?`<div class="sf-row sf-rowbig">${cell("push",1)}${cell("pull",2)}${cell("legs",3)}</div>`:""}</div>`}
function strengthCard(){const Sc=strengthScore(),t=strTier(Sc.total),nm=(S.profile&&S.profile.name&&S.profile.name!=="You")?S.profile.name:"Player";
  const cells=STR.map(([k,n,c])=>{const sc=Sc.area[k];return `<div class="tt-cell" style="--ac:${c}" aria-label="${n} ${sc} out of 100">${areaBadge(k,c,sc,66,1+STR.findIndex(x=>x[0]===k))}<span class="tt-cs"><b>${sc||0}</b>/100</span><span class="tt-cn">${n}</span></div>`}).join("");
  return `<section class="tt" style="--t1:${t.c1};--t2:${t.c2}">
    <div class="tt-in">
      <div class="tt-name">${esc(nm)}</div>
      <div class="tt-art"><span class="tt-hexw"><span class="tt-rays"></span>${scoreHex(Sc.total,112,0)}</span><span class="tt-tier t-${Sc.trained?t.tier.toLowerCase():"none"}">${Sc.trained?t.tier:"Unranked"}</span></div>
      <div class="tt-row4 tt-row3">${cells}</div>
      ${Sc.hasBW?"":`<p class="tt-foot">Log your bodyweight to get rated</p>`}
    </div></section>`}
/* workout type (13 Oct, Tom): the majority of the workout decides. Count exercises per type (push / pull / legs / core);
   most exercises wins, ties broken by number of sets, then push > pull > legs > core. */
function pplType(exs,doneOnly){const c={push:0,pull:0,legs:0,core:0,cardio:0},st={push:0,pull:0,legs:0,core:0,cardio:0};(exs||[]).forEach(x=>{const t=PPL_OF[EX_GROUP[x.name]];if(!t)return;const n=(x.sets||[]).filter(s=>!doneOnly||s.done).length;if(doneOnly&&!n)return;c[t]++;st[t]+=n||1});const best=Object.keys(c).sort((a,b)=>c[b]-c[a]||st[b]-st[a])[0];return c[best]?best:null}
/* a day's colour: majority across every workout logged that day (13 Oct) */
const dayColor=ws=>{/* 29 Nov (Tom): grid shows Push / Pull / Legs only — core and cardio ignored */const t=pplType(ws.flatMap(w=>w.exercises||[]).filter(x=>!["core","cardio"].includes(PPL_OF[EX_GROUP[x.name]])),true);return t?PPL[t].c:GYM_COLOR};
const sessColor=w=>{const t=pplType(w&&w.exercises,true);return t?PPL[t].c:GYM_COLOR};
const tplColor=t=>{if(t){const ty=pplType(t.exercises);if(ty)return PPL[ty].c}if(!t)return GYM_COLOR;if(t.color)return t.color;let h=0;for(const c of String(t.id||t.name))h=(h*31+c.charCodeAt(0))>>>0;const alt=COLORS.filter(c=>c!==GYM_COLOR);return alt[h%alt.length]};
function planFor(k){const P=G().plan||{};const dates=P.dates||{};if(k in dates)return dates[k];const e=(P.weekly||{})[parse(k).getDay()];if(!e)return null;if(typeof e==="string")return e;return k>=(e.from||"")?e.id:null}
/* 30-day grid view of the gym calendar (habit-grid style): oldest top-left → today bottom-right, 10 × 3. */
/* Shared big page header (Home, Habits, Gym, Skills, Track it): optional action buttons on top-right,
   a huge centred title that spans the width, and the date in spaced capitals beneath it, the same width. */
function bigHead(title,actions,raw){const d=today();const inner=`<h1 class="gym-title"><span>${raw?title:esc(title)}</span></h1><div class="gym-date"><span>${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}</span></div>`;
  /* 11 Nov (Tom): back buttons always sit top left */
  let back="";if(actions){const m=actions.match(/^\s*<button[^>]*aria-label="Back[^"]*"[^>]*>[\s\S]*?<\/button>/);if(m){back=m[0];actions=actions.slice(m[0].length)}}
  return raw?`<div class="gym-head">${inner}</div>`:`<header class="gym-head">${`<div class="bh-actions">${back?`<div class="bh-back">${back}</div>`:""}<div class="top-actions">${actions||""}</div></div>`}${inner}</header>`}
/* player card: the name sits level with Gold/Shop/••• — shrink it to fit the space to their left (13 Oct) */
function fitPcName(){const n=document.querySelector(".pc-nm2"),a=document.querySelector(".pc-head2 .pc-acts");if(!n||!a)return;n.style.fontSize="";n.style.maxWidth="";
  const room=a.getBoundingClientRect().left-n.getBoundingClientRect().left-10;n.style.maxWidth=room+"px";let f=parseFloat(getComputedStyle(n).fontSize);while(n.scrollWidth>n.clientWidth&&f>20){f-=1;n.style.fontSize=f+"px"}}
/* player card name safe zone (13 Oct): from the name's left edge to the card's right padding (the Gold/Shop/••• row sits above it).
   Names start at 32px and step down to fit, min 18px; only then truncate. */
function fitPcName3(){const n=document.querySelector(".pc-nm3"),a=document.querySelector(".pc-head3");if(!n||!a)return;n.style.fontSize="";n.style.maxWidth="";
  const card=n.closest(".pcard"),off=e=>{let x=0;while(e&&e!==card){x+=e.offsetLeft;e=e.offsetParent}return x},room=card.clientWidth-off(n)-18;n.style.maxWidth=Math.max(40,room)+"px";let f=parseFloat(getComputedStyle(n).fontSize);while(n.scrollWidth>n.clientWidth+1&&f>18){f-=1;n.style.fontSize=f+"px"}}
/* Name starting with T (13 Oct, Tom): indent the title so its left edge lines up with the left edge of the T's stem.
   Measured by drawing the T in the name's font on a canvas and finding the stem's leftmost ink in the lower half. */
function alignTitleToT(){const n=document.querySelector(".pc-nm3"),t=document.querySelector(".pc-tt3");if(!n||!t)return;t.style.marginLeft="";
  const txt=(n.textContent||"").trim();if(!/^t/i.test(txt))return;const cs=getComputedStyle(n),fs=parseFloat(cs.fontSize),c=document.createElement("canvas"),W=Math.ceil(fs*1.2),H=Math.ceil(fs*1.4);c.width=W;c.height=H;
  const x=c.getContext("2d");x.font=`${cs.fontWeight} ${fs}px ${cs.fontFamily}`;x.textBaseline="alphabetic";x.fillStyle="#000";x.fillText("T",0,fs);
  const d=x.getImageData(0,0,W,H).data,y0=Math.round(fs*.6),y1=Math.round(fs*.95);let L=W;for(let y=y0;y<y1;y++)for(let i=0;i<W;i++)if(d[(y*W+i)*4+3]>128){if(i<L)L=i;break}
  if(L<W){const base=parseFloat(getComputedStyle(t).marginLeft)||0;t.style.marginLeft=L+"px"}}
/* habit icon: square, as tall as name + streak row (12 Oct, Tom) */
function fitHabitTiles(){/* 23 Nov (Tom): every habit tile the same size (a description line used to make its tile + icon bigger) */const ts=[...document.querySelectorAll(".list>.card>.row:first-child>.tile")];ts.forEach(t=>{t.style.width="";t.style.height="";t.style.alignSelf=""});const hs=ts.map(t=>{const m=t.parentElement.querySelector(".meta");return m?m.offsetHeight:0}).filter(Boolean);const w=hs.length?Math.min(...hs):0;if(w)ts.forEach(t=>{t.style.width=w+"px";t.style.height=w+"px";t.style.alignSelf="center"})}
/* make the big title and the date beneath it both span the full width */
function fitGymHead(){fitHabitTiles();alignTitleToT();document.querySelectorAll(".gym-head").forEach(fitOneHead);fitHomeHead();document.querySelectorAll(".wk-date").forEach(el=>{el.style.fontSize="";if(el.scrollWidth>el.clientWidth){const f=parseFloat(getComputedStyle(el).fontSize);el.style.fontSize=(f*el.clientWidth/el.scrollWidth*.98)+"px"}})}
/* Home: UPLIFT fills the full width; XP sits under it on the right, sized to a big chunk of the title */
function fitHomeHead(root){const D=root&&root.querySelector?root:document;const h=D.querySelector(".hx-head");if(!h)return;fitOneHead(h);
  /* 18 Nov (Tom): the Settings cog sits in the gap to the right of the T and above "XP" */
  const hh=h.closest(".home-head"),b=hh&&hh.querySelector(".hx-row>.icon-btn,.hx-row>.hm-edit"),xp=h.querySelector(".hx-xp"),t=h.querySelector(".hx-title");if(!b||!xp||!t)return;
  const R=hh.getBoundingClientRect(),X=xp.getBoundingClientRect(),T=t.getBoundingClientRect(),fs=parseFloat(getComputedStyle(t).fontSize),capTop=T.top+(T.height-fs*.7)/2-3,room=X.top-capTop-5,sz=Math.max(26,Math.min(32,room));
  b.style.setProperty("width",sz+"px","important");b.style.setProperty("height",sz+"px","important");b.style.setProperty("right","auto","important");
  b.style.setProperty("left",(X.right-sz-R.left+4)+"px","important");b.style.setProperty("top",(capTop-R.top)+"px","important")}
/* 18 Nov (Tom): one shared title size, as big as possible so the widest main title (UPLIFT XP / HABITS) spans the same width as the date */
let _mastW=0;function mastSize(){document.documentElement.style.removeProperty("--mast-fs");return;/* 18 Nov (Tom): back to the fixed shared size (CSS --mast-fs ≈65px) */const ap=document.getElementById("app");if(!ap)return;const cs=getComputedStyle(ap),W=ap.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);if(!W||Math.abs(W-_mastW)<1&&document.documentElement.style.getPropertyValue("--mast-fs"))return;
  const box=document.createElement("div");box.style.cssText="position:absolute;left:-9999px;top:0;visibility:hidden";box.innerHTML='<h1 class="gym-title" style="font-size:100px!important"><span>GYM</span></h1>';ap.appendChild(box);
  const w=Math.max(...[...box.querySelectorAll("span")].map(x=>x.getBoundingClientRect().width));box.remove();if(!w)return;_mastW=W;document.documentElement.style.setProperty("--mast-fs",Math.min(170,100*W/w*.99).toFixed(2)+"px")}
function fitOneHead(h){mastSize();const t=h.querySelector(".gym-title,.hx-title"),d=h.querySelector(".gym-date,.hx-date");if(!t)return;const W=h.clientWidth;
  t.style.removeProperty("font-size");const ts=t.firstElementChild,tw=ts.getBoundingClientRect().width;t.style.removeProperty("font-stretch");ts.style.removeProperty("transform");ts.style.marginLeft="";ts.style.marginRight="";
  /* 18 Nov (Tom): every title is the same height as GYM. Longer words get narrower letters (font width axis) rather than smaller ones; a final squeeze only if the font can't go narrower */
  if(tw>W){let st=125,g=0;while(ts.getBoundingClientRect().width>W*.995&&st>62&&g++<40){st-=2;t.style.setProperty("font-stretch",st+"%","important")}
    const w2=ts.getBoundingClientRect().width;if(w2>W){const k=W/w2*.995,m=(w2*k-w2)/2;ts.style.transformOrigin="center";ts.style.transform=`scaleX(${k.toFixed(4)})`;ts.style.marginLeft=m+"px";ts.style.marginRight=m+"px"}}
  /* 26 Nov (Tom): on PC (wide screens) the UPLIFT XP title spans the width of the player card */
  if(innerWidth>=560){const t0=(h.classList.contains("hx-head")?h.querySelector(".hx-title"):null),sp=t0&&t0.firstElementChild,pc=document.querySelector("#app .pcard");const pw=pc?pc.getBoundingClientRect().width:0,sw=sp?sp.getBoundingClientRect().width:0;if(sp&&pw&&sw&&h.isConnected){const fs0=parseFloat(getComputedStyle(t0).fontSize);t0.style.setProperty("font-size",(fs0*pw/sw).toFixed(2)+"px","important")}else if(t0&&!h._fitRetry){h._fitRetry=1;setTimeout(()=>{h._fitRetry=0;if(S.section==="home")fitHomeHead()},80)}}
  fitDateOnly(h,d,W)}
function fitDateOnly(h,d,W){if(d){const ds=d.firstElementChild;d.style.removeProperty("font-size");if(ds){ds.style.marginRight="";d.style.setProperty("letter-spacing","0px","important");let g=0;while(ds.getBoundingClientRect().width>W*.8&&g++<12)d.style.setProperty("font-size",(parseFloat(getComputedStyle(d).fontSize)-.5)+"px","important");
    const ap=h.closest(".app"),cs=ap&&getComputedStyle(ap),CW=ap?ap.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight):W,n=ds.textContent.length,w0=ds.getBoundingClientRect().width,ls=Math.max(0,(CW-w0)/(n-1));d.style.setProperty("letter-spacing",ls+"px","important");ds.style.marginRight=(-ls)+"px"}}}
addEventListener("resize",()=>fitGymHead());try{document.fonts.ready.then(()=>{_mastW=0;fitGymHead()});document.fonts.addEventListener&&document.fonts.addEventListener("loadingdone",()=>{_mastW=0;fitGymHead()})}catch(e){}
function gymGrid(){const t=today(),tk=keyOf(t),byDay={};wList().forEach(w=>{const k=keyOf(new Date(w.end));(byDay[k]=byDay[k]||[]).push(w)});
  let n=0;const cells=[];for(let i=59;i>=0;i--){const d=addDays(t,-i),k=keyOf(d),ws=byDay[k]||[],first=d.getDate()===1,isT=k===tk;
    if(ws.length)n++;const w=ws[0],c=w?dayColor(ws):"";
    cells.push(`<${ws.length?"button":"span"} class="gg-cell ${ws.length?"on":""} ${first?"m1":""} ${isT?"today":""}" ${ws.length?`style="--gc:${c}" data-a="g-cal-day" data-v="${w.id}" title="${esc(ws.map(x=>x.name).join(", "))}"`:""} aria-label="${d.getDate()} ${MON[d.getMonth()]}${ws.length?": "+esc(ws.map(x=>x.name).join(", ")):""}"><em>${first?MON[d.getMonth()].toUpperCase():d.getDate()}</em>${ws.length>1?`<b>${ws.length}</b>`:""}</${ws.length?"button":"span"}>`)}
  return `<section class="gcal card">
    <div class="gc-top"><b>Last 60 days</b><button class="icon-btn sm" data-a="g-calview" aria-label="Change calendar view" title="Change view">${ic("settings-2")}</button></div>
    <div class="gg-grid">${cells.join("")}</div>
    <div class="gc-legend">${[PPL.push,PPL.pull,PPL.legs].map(t=>`<span class="lg"><i style="background:${t.c}"></i>${t.name}</span>`).join("")}</div>
    <div class="gc-foot"><span><b>${n}</b> of 60 days trained</span><button class="gc-link" data-a="g-screen" data-v="history">History ${ic("chevron-right")}</button></div>
  </section>`}
function gymCal(){
  if(((S.profile||{}).gymView)==="grid")return gymGrid();
  const t=today(),tk=keyOf(t),m=new Date(t.getFullYear(),t.getMonth()+(S.gMonth||0),1),lead=(m.getDay()+6)%7,dim=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
  const byDay={};wList().forEach(w=>{const k=keyOf(new Date(w.end));(byDay[k]=byDay[k]||[]).push(w)});
  let n=0,planned=0;const used=new Set();const cells=["M","T","W","T","F","S","S"].map(x=>`<span class="gc-dow">${x}</span>`);
  for(let i=0;i<lead;i++)cells.push(`<span class="gc-cell blank"></span>`);
  for(let i=1;i<=dim;i++){const d=new Date(m.getFullYear(),m.getMonth(),i),k=keyOf(d),ws=byDay[k]||[],fut=k>tk,isT=k===tk,pid=planFor(k),pt=pid&&G().templates[pid];if(ws.length)n++;
    const lbl=`${i} ${MON[m.getMonth()]}`;
    if(ws.length){const w=ws[0],c=dayColor(ws);
      cells.push(`<button class="gc-cell on ${isT?"today":""}" style="--gc:${c}" data-a="${isT?"g-plan":"g-cal-day"}" data-v="${isT?k:w.id}" title="${esc(ws.map(w=>w.name).join(", "))}" aria-label="${lbl}: ${esc(ws.map(w=>w.name).join(", "))}">${i}</button>`)}
    else if(pt&&(fut||isT)){planned++;used.add(pid);cells.push(`<button class="gc-cell plan ${isT?"today":""}" style="--gc:${tplColor(pt)}" data-a="g-plan" data-v="${k}" title="Planned: ${esc(pt.name)}" aria-label="${lbl}: ${esc(pt.name)} planned">${i}<i>${esc(pt.name.slice(0,1).toUpperCase())}</i></button>`)}
    else if(pt&&!fut){used.add(pid);cells.push(`<span class="gc-cell missed" style="--gc:${tplColor(pt)}" title="Planned ${esc(pt.name)}, not done">${i}</span>`)}
    else if(fut||isT)cells.push(`<button class="gc-cell ${fut?"fut":"off"} ${isT?"today":""}" data-a="g-plan" data-v="${k}" aria-label="Plan a workout on ${lbl}">${i}</button>`);
    else cells.push(`<span class="gc-cell off">${i}</span>`)}
  const past=S.gMonth<0?dim:t.getDate();
  const legend=[PPL.push,PPL.pull,PPL.legs].map(t=>`<span class="lg"><i style="background:${t.c}"></i>${t.name}</span>`).join("");
  return `<section class="gcal card">
    <div class="gc-top"><button class="icon-btn sm" data-a="g-cal-m" data-v="-1" aria-label="Previous month">${ic("chevron-left")}</button><b>${MONTHS[m.getMonth()]} ${m.getFullYear()}</b><span class="gc-r"><button class="icon-btn sm" data-a="g-cal-m" data-v="1" aria-label="Next month">${ic("chevron-right")}</button><button class="icon-btn sm" data-a="g-calview" aria-label="Change calendar view" title="Change view">${ic("settings-2")}</button></span></div>
    <div class="gc-grid">${cells.join("")}</div>
    ${legend?`<div class="gc-legend">${legend}</div>`:""}
    <div class="gc-foot"><span>${k0(S.gMonth)>0?`<b>${planned}</b> planned`:`<b>${n}</b> of ${past} days trained${planned?` · <b>${planned}</b> planned`:""}`}</span><button class="gc-link" data-a="g-screen" data-v="history">History ${ic("chevron-right")}</button></div>
    <p class="gc-tip">Tap today or a future day to plan a workout.</p>
  </section>`
}
const k0=v=>v||0;
function todayPlanCard(){const tk=keyOf(today());if(wList().some(w=>keyOf(new Date(w.end))===tk))return"";const pid=planFor(tk),t=pid&&G().templates[pid];if(!t)return"";
  return `<button class="plantoday" style="--gc:${tplColor(t)}" data-a="g-from-tpl" data-id="${t.id}"><span class="pt-dot"></span><span class="meta"><span class="desc">Planned for today</span><span class="name">${esc(t.name)}</span></span><span class="pt-go">Start ${ic("chevron-right")}</span></button>`}
function statsFor(ws){let reps=0,vol=0,time=0,sets=0;ws.forEach(w=>{time+=new Date(w.end)-new Date(w.start);(w.exercises||[]).forEach(x=>x.sets.forEach(s=>{if(s.done){reps+=+s.reps||0;vol+=ld(x.name,s,w.end)*(+s.reps||0);sets++}}))});return{reps,vol,time,sets,sessions:ws.length}}
/* ===== Gym front page: Form strip + Beat last month (11 Nov, Tom) ===== */
/* best E1RM per exercise within a list of workouts */
function bestE1Map(ws){const m={};ws.forEach(w=>(w.exercises||[]).forEach(x=>{const k=exKind(x.name);if(k==="cardio"||k==="hold")return;(x.sets||[]).forEach(s=>{if(!s.done||!(+s.reps>0)||+s.reps>12)return;const v=e1(ld(x.name,s,w.end),+s.reps);if(v>(m[x.name]||0))m[x.name]=v})}));return m}
/* ===== Progression rating (11 Nov, Tom) =====
   Days 1–28 (ROOK_D, "First 28"): a rookie card replaces the rating. Day N of 28, a 28-day strip, the weekly rating from day 8
   (this week vs last week) and 7 rookie milestones with Gold. The monthly rating is locked with a countdown.
   Day 31+: the rolling rating unlocks. Window = min(30, floor(day/2)) days vs the same before, so it grows from 15 v 15 to a full 30 v 30 by day 60.
   Score = sessions 40% + weight lifted 30% + strength (avg best-E1RM change on lifts done in both windows, ×4) 30%, each capped ±40%.
   7 tiers: ▲▲▲ Flying · ▲▲ Climbing · ▲ Improving · + Maintaining · ▼ Dipping · ▼▼ Dropping · ▼▼▼ Sliding.
   Bands: weekly ±5/15/35, monthly ±3/10/25. Maintaining counts as a win (green). */
const ROOK_D=28,DMS=864e5,RT_W={ses:.4,kg:.3,str:.3},RT_CAP=40,RT_WEEK=[5,15,35],RT_MONTH=[3,10,25];
const RT_NAME={3:"Flying",2:"Climbing",1:"Improving",0:"Maintaining","-1":"Dipping","-2":"Dropping","-3":"Sliding"};
function gymDay0(){const ws=wList();if(!ws.length)return null;const f=new Date(ws[ws.length-1].end);return new Date(f.getFullYear(),f.getMonth(),f.getDate())}
function gymDayN(){const d0=gymDay0();if(!d0)return 0;const t=today();return Math.round((new Date(t.getFullYear(),t.getMonth(),t.getDate())-d0)/DMS)+1}
function gymRating(L,bands){const now=Date.now(),ws=wList(),inW=(a,b)=>ws.filter(w=>{const t=new Date(w.end).getTime();return t>now-a*DMS&&t<=now-b*DMS});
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
const rtArrows=t=>t===0?"+":(t>0?"▲":"▼").repeat(Math.abs(t));
const rtCls=t=>t>0?"up":t<0?"down":"flat";
function rtScale(t){return `<div class="rt-scale">${[-3,-2,-1,0,1,2,3].map(i=>`<span class="${rtCls(i)} ${i===t?"on":""}">${rtArrows(i)}</span>`).join("")}</div>`}
function rtTiles(R){const ar=d=>d>0?"chevron-up":d<0?"chevron-down":"equal";
  return `<div class="fs-row">${R.M.map(m=>{const d=m.v==null?"new":m.v>1?"up":m.v<-1?"down":"flat";
    return `<div class="fs-m ${d}"><small>${m.lbl}</small><b>${m.v==null?"–":`${ic(ar(d==="up"?1:d==="down"?-1:0))}${Math.abs(Math.round(m.v))}%`}</b></div>`}).join("")}</div>`}
/* ---- rookie milestones: only workouts inside your first 28 days count, so the Gold is fixed once they end ---- */
const ROOKIE=[
 {id:"first",name:"First session",desc:"Log your first workout",icon:"dumbbell",grit:10,p:R=>[R.n,1]},
 {id:"s3",name:"Hat-trick",desc:"3 sessions",icon:"flame",grit:15,p:R=>[R.n,3]},
 {id:"pr",name:"First PR",desc:"Beat one of your own bests",icon:"zap",grit:10,p:R=>[R.prs,1]},
 {id:"goal",name:"Goal week",desc:"Hit your weekly goal",icon:"target",grit:20,p:R=>[R.bestWk,R.goal]},
 {id:"s8",name:"Regular",desc:"8 sessions",icon:"star",grit:25,p:R=>[R.n,8]},
 {id:"goal2",name:"Back to back",desc:"Weekly goal 2 weeks running",icon:"calendar-days",grit:25,p:R=>[R.run,2]},
 {id:"s12",name:"Founding month",desc:"12 sessions in your first 28 days",icon:"crown",grit:50,p:R=>[R.n,12]}];
function rookieData(){const d0=gymDay0(),goal=Math.max(1,+wkGoals().gym||3);if(!d0)return{n:0,prs:0,bestWk:0,run:0,goal,W:[]};
  const end=addDays(d0,ROOK_D),W=wList().filter(w=>new Date(w.end)<end),wk={};
  W.forEach(w=>{const k=keyOf(monOf(new Date(w.end)));wk[k]=(wk[k]||0)+1});
  let bestWk=0,run=0,cur=0;for(let m=monOf(d0);m<end;m=addDays(m,7)){const c=wk[keyOf(m)]||0;bestWk=Math.max(bestWk,c);cur=c>=goal?cur+1:0;run=Math.max(run,cur)}
  return{n:W.length,prs:W.reduce((a,w)=>a+realPrs(w),0),bestWk,run,goal,W}}
function rookieGrit(){const R=rookieData();return ROOKIE.reduce((g,m)=>{const[a,b]=m.p(R);return g+(a>=b?m.grit:0)},0)}
/* 11 Nov (Tom): new users get milestones, a streak and totals — no ratings. The consistency rating arrives on day 29.
   Order for new users: totals card (or "You vs <month>" once a new month starts) → this milestones card. */
function goalStreak(goal){const ws=wList(),t=today(),cnt=mon=>ws.filter(w=>{const k=keyOf(new Date(w.end));return k>=keyOf(mon)&&k<=keyOf(addDays(mon,6))}).length;
  let n=0;for(let i=0;i<520;i++){const c=cnt(addDays(monOf(t),-7*i));if(c>=goal)n++;else if(i===0)continue;else break}return{n,thisWk:cnt(monOf(t))}}
function rookieCard(n){const R=rookieData(),d0=gymDay0()||today(),tk=keyOf(today());
  const done=ROOKIE.filter(m=>{const[a,b]=m.p(R);return a>=b}),next=ROOKIE.find(m=>{const[a,b]=m.p(R);return a<b});
  const earned=done.reduce((a,m)=>a+m.grit,0),left=ROOK_D+1-Math.max(n,1),pc=Math.round((n||0)/ROOK_D*100);
  const byDay={};R.W.forEach(w=>{const k=keyOf(new Date(w.end));(byDay[k]=byDay[k]||[]).push(w)});
  const strip=Array.from({length:ROOK_D},(_,i)=>{const d=addDays(d0,i),k=keyOf(d),L=byDay[k];return `<i class="${L?"on":""} ${n&&k<tk?"past":""} ${n&&k===tk?"now":""}" ${L?`style="--dc:${dayColor(L)}"`:""}></i>`}).join("");
  const S2=goalStreak(R.goal),pips=Array.from({length:R.goal},(_,i)=>`<i class="${i<S2.thisWk?"on":""}"></i>`).join("");
  const nx=next?(()=>{const[a,b]=next.p(R),q=Math.min(100,Math.round(a/b*100));return `<div class="rk-next"><span class="rk-ni">${ic(next.icon)}</span><div class="rk-nt"><small>Next milestone</small><b>${next.name}</b><em>${next.desc}</em><div class="rk-bar"><i style="width:${q}%"></i></div></div><div class="rk-ng"><b>${Math.min(a,b)}/${b}</b><span>${ic("coins")}+${next.grit}</span></div></div>`})():`<div class="rk-next all"><span class="rk-ni">${ic("crown")}</span><div class="rk-nt"><small>All milestones done</small><b>Founding month</b><em>You've built the habit. Your consistency rating unlocks on day ${ROOK_D+1}</em></div></div>`;
  const track=ROOKIE.map(m=>{const[a,b]=m.p(R),ok=a>=b;return `<span class="rk-pip ${ok?"ok":""} ${m===next?"nx":""}" title="${m.name}: ${m.desc} (+${coinTxt(m.grit)})">${ic(ok?"check":m.icon)}</span>`}).join('<span class="rk-ln"></span>');
  return `<section class="rookie">
    <div class="rk-head"><div><div class="rk-kick">Milestones</div><div class="rk-day"><small>Day</small><b>${n||0}</b><span>of ${ROOK_D}</span></div></div>
      <div class="rk-streak ${S2.n?"on":""}"><span>${ic("flame")}<b>${S2.n}</b></span><div><b>Week streak</b><small><span class="rk-wp">${pips}</span>${S2.thisWk}/${R.goal} this wk</small></div></div></div>
    <div class="rk-load"><div class="rk-strip">${strip}</div><div class="rk-lt"><span>${n?`${pc}% complete`:"Starts with your first session"}</span><span>${ic("lock")}Consistency rating ${n?left<=1?"tomorrow":`in ${left}d`:`day ${ROOK_D+1}`}</span></div></div>
    ${nx}
    <div class="rk-track">${track}</div>
    <div class="rk-foot"><span>${done.length}/${ROOKIE.length} milestones</span><span>${ic("coins")}${earned} / ${ROOKIE.reduce((a,m)=>a+m.grit,0)} Gold</span></div>
  </section>`}
/* 11 Nov (Tom): "Keep it up" meter — a continuous rolling 4-week consistency gauge, not this-vs-then.
   Days trained in the last 28 days, recent days weighted more (today = 1.0 fading linearly to 0.4 at day 27),
   divided by what your weekly gym goal would score over the same weights. 100% = exactly on your goal.
   It rises with every session and eases down each rest day, so it moves smoothly. Shown from day 29. */
const KEEP_ZONES=[[0,"Cooling off","#C9663A"],[40,"Warming up","#E3A948"],[75,"Nearly there","#C9B33D"],[95,"Keeping it up","#3FA58A"],[115,"Strong","#2F9E6B"],[140,"On fire","#E0572B"]];
function keepMeter(off){off=off||0;const goal=Math.max(1,+wkGoals().gym||3),t=addDays(today(),-off),days=new Set(wList().map(w=>keyOf(new Date(w.end))));
  let got=0,exp=0;for(let d=0;d<28;d++){const w=1-0.6*d/27;exp+=w*goal/7;if(days.has(keyOf(addDays(t,-d))))got+=w}
  return{v:got/exp*100,step:100/exp,goal,n:[...Array(28)].filter((_,d)=>days.has(keyOf(addDays(t,-d)))).length}}
function formStrip(){return"";/* 11 Nov (Tom): meter hidden while he rethinks how to show warming up / cooling off */const n=gymDayN();if(n<=ROOK_D)return"";
  const K=keepMeter(),wk=keepMeter(7),v=Math.round(K.v),z=[...KEEP_ZONES].reverse().find(z=>K.v>=z[0]),ws=wList(),gap=ws.length?Math.floor((Date.now()-new Date(ws[0].end))/864e5):0;
  const trainedToday=ws.some(w=>keyOf(new Date(w.end))===keyOf(today())),pos=Math.min(100,K.v/150*100),tr=Math.round(K.v-wk.v);
  const name=gap>=14?"Welcome back":z[1],col=gap>=14?"#5B9BD5":z[2];
  const hint=trainedToday?`Trained today · ${K.n} sessions in 4 weeks (goal ${K.goal*4})`:`Train today: ${v}% → ${Math.round(K.v+K.step)}%`;
  return `<section class="keep" style="--kc:${col}"><div class="kp-top"><div><div class="kp-kick">Keep it up · last 4 weeks</div><b class="kp-name">${name}</b></div>
    <div class="kp-val"><b>${v}%</b><small>${tr>0?`▲ ${tr}`:tr<0?`▼ ${-tr}`:"="} this week</small></div></div>
    <div class="kp-meter"><div class="kp-track"></div><span class="kp-goal" style="left:${100/150*100}%"></span><span class="kp-pin" style="left:${pos}%"></span></div>
    <div class="kp-scale"><span>0</span><span style="left:${100/150*100}%">Goal</span><span>150%</span></div>
    <p class="kp-hint">${gap>=14?`It's been ${gap} days. One session gets the meter moving again`:hint}</p></section>`}
/* Beat last month: 5 stats vs last month's totals, with a pace marker (where you need to be today) and Gold for each one beaten */
const BEAT_GRIT=10,BEAT_ALL=25;
/* ===== 22 Nov (Tom): Beat Last Month as 3 rings around LIFT =====
   Inner = visits, middle = reps, outer = weight lifted. A full ring = last month's whole total; beat it and the ring laps (brighter second lap).
   The small white marker = where you were at the same point last month (same weekday occurrence: 2nd Tuesday vs last month's 2nd Tuesday).
   Gold star per ring when you're at or ahead of that marker. Sets and time are no longer shown. */
/* 26 Nov (Tom): "this time last month" = the same date last month (26 Nov → 26 Oct), clamped to the end of a shorter month (31 Mar → 28 Feb).
   On the last day of a month it's the last day of last month, so a full month is compared with a full month. (Was: same weekday occurrence, which jumped about and could sit up to a week behind.) */
function gymSameDayLastMonth(t){const lastPrev=new Date(t.getFullYear(),t.getMonth(),0),endThis=new Date(t.getFullYear(),t.getMonth()+1,0);
  if(t.getDate()===endThis.getDate())return lastPrev;return new Date(t.getFullYear(),t.getMonth()-1,Math.min(t.getDate(),lastPrev.getDate()))}
/* keep the rings current — redraw when the app comes back to the front on a new day */
let _gymDayKey=keyOf(new Date());document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const k=keyOf(new Date());if(k!==_gymDayKey){_gymDayKey=k;try{render()}catch(e){}}});
/* 22 Nov (Tom): player picks what the 3 LIFT rings track. u = one segment */
const RING_OPTS={sessions:{n:"Visits",u:1,d:"1 segment = 1 session"},reps:{n:"Reps",u:100,d:"1 segment = 100 reps"},vol:{n:"Weight",u:100,d:"1 segment = 100 kg"},sets:{n:"Sets",u:10,d:"1 segment = 10 sets"},time:{n:"Time",u:60,d:"1 segment = 1 hour"},prs:{n:"PRs",u:1,d:"1 segment = 1 PR"},xp:{n:"Gym XP",u:100,d:"1 segment = 100 XP"}};
const RING_DEF=["sessions","reps","vol"];
function gymRings(){const r=(S.profile||{}).gymRings;return Array.isArray(r)&&r.length===3&&r.every(k=>RING_OPTS[k])?r:RING_DEF}
function ringStats(ws){const b=statsFor(ws);let cardio=0,prs=0,xp=0;ws.forEach(w=>{prs+=realPrs(w);xp+=wXP(w);(w.exercises||[]).forEach(x=>{if(exKind(x.name)==="cardio")x.sets.forEach(s=>{if(s.done)cardio+=+s.min||0})})});return{...b,time:Math.round(b.time/60000),cardio,prs,xp}}
function ringVal(k,v){v=Math.round(v);if(k==="time")return v>=60?Math.floor(v/60)+"h"+(v%60?(""+v%60).padStart(2,"0"):""):v+"m";if(k==="cardio")return v+"m";if(k==="vol")v=Math.round(v*UF());return v>=10000?(Math.round(v/100)/10).toLocaleString("en-GB")+"k":v.toLocaleString("en-GB")}
/* 29 Nov (Tom): the gym rings can compare by WEEK or MONTH (profile.gymRingPeriod "w" | "m", default month).
   Week: this week (Mon → today) vs last week; the tick = where you were on the same weekday last week.
   First period (nothing logged in the period before) = full rings that "set the standard"; comparing starts the next period. */
const gymPeriod=()=>((S.profile||{}).gymRingPeriod==="w"?"w":"m");
function gymMonthCmp(){const t=today(),tk=keyOf(t),all=wList(),P=gymPeriod(),inR=(w,a,b)=>{const k=keyOf(new Date(w.end));return k>=a&&k<=b};
  let cs,ps,pe,ek,lm,E;
  if(P==="w"){const mon=monOf(t);cs=keyOf(mon);ps=keyOf(addDays(mon,-7));pe=keyOf(addDays(mon,-1));E=addDays(t,-7);ek=keyOf(E);lm=null}
  else{lm=new Date(t.getFullYear(),t.getMonth()-1,1);cs=keyOf(new Date(t.getFullYear(),t.getMonth(),1));ps=keyOf(lm);pe=keyOf(new Date(t.getFullYear(),t.getMonth(),0));E=gymSameDayLastMonth(t);ek=keyOf(E)}
  const cw=all.filter(w=>w.end&&inR(w,cs,tk)),lw=all.filter(w=>w.end&&inR(w,ps,pe)),cur=ringStats(cw),last=ringStats(lw),then=ringStats(lw.filter(w=>keyOf(new Date(w.end))<=ek));
  const SC=["var(--gr0,color-mix(in srgb,var(--g-c) 45%,#FFD9B8))","var(--gr1,var(--g-c))","var(--gr2,color-mix(in srgb,var(--g-c) 62%,#2a0d02))"],first=!lw.length;
  const rows=gymRings().map((k,i)=>[k,RING_OPTS[k].n,SC[i]]).map(([k,n,c])=>{const l=last[k]||0,q=l?cur[k]/l:0;return{k,n,c,cur:cur[k],last:l,then:then[k],q,ahead:cur[k]>=then[k]&&cur[k]>0}});
  const anyLog=cur.sessions>0,rr=rows.filter(r=>r.then>0),pv=rr.length?rr.reduce((a,r)=>a+Math.min(1,r.cur/r.then),0)/rr.length:(anyLog?1:0);
  return{rows,E,lm,P,first,stars:first?0:!anyLog?0:pv>=1?3:pv>=.5?2:1}}
function liftBlock(){const C=gymMonthCmp(),btn=`<button class="lift" data-a="g-screen" data-v="start" aria-label="Start a workout"><span class="lift-ring"><span class="lift-core">${ic("dumbbell")}<b>LIFT</b><small>Start a workout</small></span></span></button>`;
  if(!C)return `<div class="lift-wrap">${btn}</div>`;const FIRST=C.first;
  const R=[96,110,124],SW=11,cx=132;/* 22 Nov (Tom): same look as the Home weekly rings — faint track, flat-ended fill, dark segment ticks */
  const ring=(r,i)=>{/* 22 Nov (Tom): 1 segment = 1 visit / 100 reps / 100 kg; ring = last month rounded up to whole segments; fill only counts whole segments */
    const unit=RING_OPTS[r.k].u,seg=FIRST?Math.max(1,Math.min(40,Math.ceil(r.cur/unit))):Math.max(1,Math.ceil(r.last/unit)),full=seg*unit,done=Math.floor(r.cur/unit)*unit,q=FIRST?1:(r.last>0&&r.cur>=r.last)?Math.max(1,done/full):done/full;/* 26 Nov: beating last month always completes the ring (gold), even if the last segment is only part-filled */
    const rad=R[i],L=2*Math.PI*rad,laps=Math.floor(q),fr=q-laps,m=Math.min(1,Math.floor(r.then/unit)*unit/full),a=2*Math.PI*m;/* 23 Nov (Tom): last-month tick snaps to a segment end */
    const arc=(f,col,cls)=>f>0?`<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" class="lr-fg ${cls||""}" style="stroke:${col};color:${col}" stroke-width="${SW}" stroke-dasharray="${(L*Math.min(f,1)).toFixed(2)} ${L.toFixed(2)}"/>`:"";
    const gc=FIRST?r.c:LAP_GOLD[i],fill=laps>=1&&fr===0?arc(1,gc,"full"):laps>=1?arc(1,gc,"full")+arc(fr,`color-mix(in srgb,${gc} 50%,#fff)`,"lap"):arc(fr,r.c);/* 26 Nov (Tom): lapped = gold, still shaded light → deep per ring */
    let tk="";for(let k=0;k<seg;k++){const t=2*Math.PI*k/seg;tk+=`<line x1="${(cx+(rad-SW/2)*Math.cos(t)).toFixed(2)}" y1="${(cx+(rad-SW/2)*Math.sin(t)).toFixed(2)}" x2="${(cx+(rad+SW/2)*Math.cos(t)).toFixed(2)}" y2="${(cx+(rad+SW/2)*Math.sin(t)).toFixed(2)}"/>`}
    const mk=r.last&&!FIRST?`<line x1="${(cx+(rad-SW/2)*Math.cos(a)).toFixed(1)}" y1="${(cx+(rad-SW/2)*Math.sin(a)).toFixed(1)}" x2="${(cx+(rad+SW/2+2)*Math.cos(a)).toFixed(1)}" y2="${(cx+(rad+SW/2+2)*Math.sin(a)).toFixed(1)}" class="lr-mark"/>`:"";
    return `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" class="lr-track" style="stroke:${r.c}" stroke-width="${SW}"/><g filter="url(#uxTex)">${fill}</g><circle cx="${cx}" cy="${cx}" r="${rad+SW/2}" fill="none" class="lr-edge"/><circle cx="${cx}" cy="${cx}" r="${rad-SW/2}" fill="none" class="lr-edge"/><g class="lr-ticks ${seg>60?"xdense":seg>24?"dense":""}" style="stroke:color-mix(in srgb,${laps>=1&&!FIRST?LAP_GOLD[i]:r.c} 55%,#000)">${tk}</g>${mk}`};
  const key=`<div class="lr-key2">${[...C.rows].reverse().map(r=>`<span><i style="background:${r.c}"></i>${r.n}</span>`).join("")}</div>`;
  const stars=`<div class="lr-stars2" aria-label="${C.stars} of 3 ahead of last month">${[1,2,3].map(i=>`<span class="q-star ${C.stars>=i?"on":""}">★</span>`).join("")}</div>`;/* 26 Nov (Tom): days left in the month, under the stars */
  const _t=today(),_dl=C.P==="w"?6-((_t.getDay()+6)%7):new Date(_t.getFullYear(),_t.getMonth()+1,0).getDate()-_t.getDate();const daysLeft=`<div class="lr-left">${FIRST?`Sets the standard · `:""}${C.P==="w"?"Week":"Month"} · ${_dl===0?"Last day":`${_dl} day${_dl===1?"":"s"} left`}</div>`;
  return `<div class="lift-wrap lr-on"><div class="lr-box"><svg class="lr-svg" viewBox="0 0 264 264" aria-hidden="true"><g transform="rotate(-90 ${cx} ${cx})">${C.rows.map(ring).join("")}</g></svg>${btn}</div>${FIRST?"":stars}${daysLeft}${liftBars(C)}</div>`}
function liftBars(C){/* 22 Nov (Tom): bar chart test under the rings — one bar per stat, tick = last month same day, end cap = last month total */
  const val=(r,v)=>ringVal(r.k,v);
  return `<div class="lb-card">${C.rows.map(r=>{const top=Math.max(r.last,r.cur,1),pc=v=>(100*v/top).toFixed(1),over=r.cur>r.last;
    const fill=over?`<i class="lb-fill" style="width:${pc(r.last)}%;background:${r.c}"></i><i class="lb-fill lb-over" style="left:${pc(r.last)}%;width:${(pc(r.cur)-pc(r.last)).toFixed(1)}%"></i>`:`<i class="lb-fill ${r.ahead?"ahead":""}" style="width:${pc(r.cur)}%;background:${r.c}"></i>`;
    if(C.first)return `<div class="lb-row"><span class="lb-n">${r.n}</span><div class="lb-bar"><i class="lb-fill" style="width:100%;background:${r.c}"></i></div><span class="lb-v"><b>${val(r,r.cur)}</b><em>this ${C.P==="w"?"week":"month"}</em></span></div>`;
    return `<div class="lb-row ${r.ahead?"ahead":""}"><span class="lb-n">${r.n}</span><div class="lb-bar">${fill}<i class="lb-end" style="left:${pc(r.last)}%"></i>${r.last?`<i class="lb-mark" style="left:${pc(r.then)}%"></i>`:""}</div><span class="lb-v"><b>${val(r,r.cur)}</b><em>/ ${val(r,r.then)}</em></span></div>`}).join("")}<div class="lb-foot"><span>${C.first?"Next "+(C.P==="w"?"week":"month")+", beat these numbers":`<i class="lb-mk"></i>= This time last ${C.P==="w"?"week":"month"}`}</span><button class="lb-more" data-a="g-rings" aria-label="Edit rings">•••</button></div></div>`}
function beatRingsCard(C){const num=v=>{v=Math.round(v);return v>=10000?(Math.round(v/100)/10).toLocaleString("en-GB")+"k":v.toLocaleString("en-GB")},f=r=>r.k==="vol"?num(r.cur*UF()):num(r.cur),fl=r=>r.k==="vol"?num(r.last*UF())+" "+KU():num(r.last);
  const E=C.E;
  return `<section class="quest beat-card lr-card"><div class="q-head"><div><h2>Beat Last Month</h2><small class="lr-sub">Marker = you on ${DAYS[E.getDay()].slice(0,3)} ${E.getDate()} ${MON[E.getMonth()]}</small></div><div class="q-score"><div class="q-stars lr-stars">${C.rows.map(r=>`<span class="q-star ${r.ahead?"on":""}">★</span>`).join("")}</div><small>${C.stars} / 3 ahead</small></div></div>
    <div class="lr-key">${[...C.rows].reverse().map(r=>`<div class="lr-row ${r.ahead?"ahead":""}"><i style="background:${r.c}"></i><span>${r.n}</span><b>${f(r)}</b><em>/ ${fl(r)}</em>${r.q>=1?`<strong>×${Math.floor(r.q)}</strong>`:""}<span class="q-star ${r.ahead?"on":""}">★</span></div>`).join("")}</div></section>`}
function beatCard(){const C0=gymMonthCmp();if(C0)return "";/* 22 Nov (Tom): no card — stars + key live with the rings */
  const t=today(),mk=keyOf(t).slice(0,7),lm=new Date(t.getFullYear(),t.getMonth()-1,1),lk=keyOf(lm).slice(0,7),all=wList();
  const cur=statsFor(all.filter(w=>(w.end||"").slice(0,7)===mk)),last=statsFor(all.filter(w=>(w.end||"").slice(0,7)===lk));
  const dim=new Date(t.getFullYear(),t.getMonth()+1,0).getDate(),frac=t.getDate()/dim,left=dim-t.getDate();
  const num=v=>{v=Math.round(v);return v>=10000?(Math.round(v/100)/10).toLocaleString("en-GB")+"k":v.toLocaleString("en-GB")},hrs=ms=>{const m=Math.round(ms/60000);return m<60?m+"m":Math.floor(m/60)+"h"+(m%60?String(m%60).padStart(2,"0"):"")};
  const rows=[["Visits","sessions",num,"","calendar-days"],["Sets","sets",num,"","list-checks"],["Reps","reps",num,"","chevron-up"],["Weight","vol",v=>num(v*UF()),KU(),"dumbbell"],["Time","time",hrs,"","timer"]];
  let beaten=0,ahead=0,behindS=0;
  const tiles=rows.map(([lbl,k,f,u,icon])=>{const c=cur[k],l=last[k],p=l?Math.min(100,c/l*100):0,beat=l>0&&c>=l,pace=l*frac,on=l>0&&c>=pace;if(beat)beaten++;if(on)ahead++;if(k==="sessions"&&l&&c<pace)behindS=Math.ceil(pace-c);
    return `<div class="q bm ${beat?"beat":on?"ahead":l?"behind":"none"}" style="--p:${Math.round(p)}"><div class="q-ring"><span class="bm-pace" style="--a:${Math.round(frac*360)}deg" title="Where you need to be today"></span><div class="q-core bm-core">${beat?ic("trophy"):ic(icon)}<b>${lbl}</b></div></div><div class="q-sub bm-v"><b>${f(c)}${u?`<small> ${u}</small>`:""}</b><span class="bm-last">/ <em>${l?f(l):"–"}</em></span></div></div>`}).join("");
  const stars=Array.from({length:5},(_,i)=>`<span class="q-star ${i<beaten?"on":""}">★</span>`).join("");
  const hasLast=last.sessions>0;const d0=gymDay0();if(!d0||keyOf(d0).slice(0,7)===mk)return totalsCard(cur,num,hrs,rows,t);/* 11 Nov: first month = totals card, monthly challenge from the 1st of next month */
  const status=!hasLast?`No ${MONTHS[lm.getMonth()]} workouts to beat yet. This month sets the bar.`:beaten===5?`All 5 beaten. +${5*BEAT_GRIT+BEAT_ALL} coins at month end.`:`${ahead}/5 on pace${behindS?` · ${behindS} session${behindS===1?"":"s"} behind`:""} · ${left} day${left===1?"":"s"} left`;
  return `<section class="quest beat-card"><div class="q-head"><div><h2>Beat Last Month</h2></div><div class="q-score"><div class="q-stars">${stars}</div><small>${beaten} / 5 beaten</small></div></div>
    <div class="q-grid">${tiles}</div>
    </section>`}
/* 11 Nov (Tom): in your first calendar month there's no last month to beat, so the card shows your running totals,
   each ring filling to its next round-number target (1-2-5 ladder). On the 1st of next month it becomes "You vs <this month>". */
function nextNice(v,min){let t=min;while(t<=v){const e=Math.pow(10,Math.floor(Math.log10(t))),m=t/e;t=m<2?2*e:m<5?5*e:10*e}return t}
function totalsCard(cur,num,hrs,rows,t){const nm=MONTHS[(t.getMonth()+1)%12],first=new Date(t.getFullYear(),t.getMonth()+1,1),left=Math.round((first-t)/864e5);
  const MIN={sessions:1,sets:10,reps:100,vol:1000,time:36e5};let hit=0;
  const tiles=rows.map(([lbl,k,f,u,icon])=>{const c=cur[k],sc=k==="time"?36e5:1,tg=nextNice(c/sc,MIN[k]/sc)*sc,p=Math.min(100,c/tg*100);for(let x=MIN[k]/sc;x<=c/sc;x=nextNice(x,x))hit++;
    return `<div class="q bm tot ${c>0?"ahead":"none"}" style="--p:${Math.round(p)}"><div class="q-ring"><div class="q-core">${ic(icon)}<b>${f(c)}</b></div></div>
      <div class="q-lbl">${lbl}</div><div class="q-sub">next<br><span>${k==="vol"?f(tg)+" "+u:f(tg)}</span></div></div>`}).join("");
  return `<section class="quest beat-card tot-card"><div class="q-head"><div><h2>Your Totals</h2></div><div class="q-score tot-score"><b>★ ${hit}</b><small>targets hit</small></div></div>
    <div class="q-grid">${tiles}</div>
    </section>`}
/* 11 Nov (Tom): month loading bar — one segment per day, trained days lit in their PPL colour, today outlined */
function monthBar(t,dim,all){const by={};all.forEach(w=>{const k=keyOf(new Date(w.end));(by[k]=by[k]||[]).push(w)});const td=t.getDate();
  return `<div class="bm-bar">${Array.from({length:dim},(_,i)=>{const d=new Date(t.getFullYear(),t.getMonth(),i+1),L=by[keyOf(d)];
    return `<i class="${i+1<=td?"done":""} ${i+1===td?"now":""}"></i>`}).join("")}</div>`}
/* Gold from finished months: +10 per stat beaten vs the month before, +25 bonus for all 5 */
function beatGrit(){const ws=wList();if(!ws.length)return 0;const first=new Date(ws[ws.length-1].end),t=today();let g=0;
  for(let m=new Date(first.getFullYear(),first.getMonth()+1,1);m<new Date(t.getFullYear(),t.getMonth(),1);m=new Date(m.getFullYear(),m.getMonth()+1,1)){
    const mk=keyOf(m).slice(0,7),pk=keyOf(new Date(m.getFullYear(),m.getMonth()-1,1)).slice(0,7),c=statsFor(ws.filter(w=>(w.end||"").slice(0,7)===mk)),l=statsFor(ws.filter(w=>(w.end||"").slice(0,7)===pk));
    if(!l.sessions)continue;let b=0;["sessions","sets","reps","vol","time"].forEach(k=>{if(c[k]>=l[k]&&l[k]>0)b++});g+=b*BEAT_GRIT+(b===5?BEAT_ALL:0)}
  return g}
function funStats(){
  const t=today(),mk=keyOf(t).slice(0,7),lm=new Date(t.getFullYear(),t.getMonth()-1,1),lk=keyOf(lm).slice(0,7);
  const all=wList(),cur=statsFor(all.filter(w=>(w.end||"").slice(0,7)===mk)),last=statsFor(all.filter(w=>(w.end||"").slice(0,7)===lk));
  const num=v=>{v=Math.round(v);return v>=10000?(Math.round(v/100)/10).toLocaleString("en-GB")+"k":v.toLocaleString("en-GB")};
  const hrs=ms=>{const m=Math.round(ms/60000);return m<60?m+"m":Math.floor(m/60)+"h"+(m%60?pad(m%60):"")};
  const rows=[["Reps","reps",num,"",ic("chevron-up")],["Weight","vol",v=>num(v*UF()),KU(),ic("dumbbell")],["Time","time",hrs,"",ic("timer")],["Sessions","sessions",num,"",ic("calendar-days")],["Sets","sets",num,"",ic("list-checks")]];
  let beaten=0;
  const tiles=rows.map(([lbl,k,f,u,icon])=>{const c=cur[k],l=last[k],pct=l?Math.min(100,c/l*100):0,beat=l>0&&c>=l;if(beat)beaten++;
    return `<div class="q ${beat?"beat":""} ${!l?"none":""}" style="--p:${Math.round(pct)}">
      <div class="q-ring"><div class="q-core">${beat?ic("trophy"):icon}<b>${l?Math.round(c/l*100)+"%":"–"}</b></div></div>
      <div class="q-lbl">${lbl}</div><div class="q-sub">${f(c)}${u?" "+u:""} / ${l?f(l)+(u?" "+u:""):"–"}</div></div>`}).join("");
  const stars=Array.from({length:5},(_,i)=>`<span class="q-star ${i<beaten?"on":""}">★</span>`).join("");
  return `<section class="quest"><div class="q-head"><div><div class="q-kick">Monthly challenge</div><h2>Beat ${MONTHS[lm.getMonth()]}</h2></div><div class="q-score"><div class="q-stars">${stars}</div><small>${beaten} / 5 beaten</small></div></div>
    <div class="q-grid">${tiles}</div>
    <p class="q-foot">${MONTHS[t.getMonth()]} so far against ${MONTHS[lm.getMonth()]}'s total. Fill a ring to beat it.</p></section>`}
function allStats(){const ws=wList();let reps=0,vol=0,time=0,sets=0;ws.forEach(w=>{time+=new Date(w.end)-new Date(w.start);(w.exercises||[]).forEach(x=>x.sets.forEach(s=>{if(s.done){reps+=+s.reps||0;vol+=ld(x.name,s,w.end)*(+s.reps||0);sets++}}))});
  const days=[...new Set(ws.map(w=>keyOf(new Date(w.end))))].sort();let best=0,run=0,prev=null;days.forEach(k=>{run=prev&&keyOf(addDays(parse(prev),1))===k?run+1:1;best=Math.max(best,run);prev=k});
  return{reps,vol,time,sets,sessions:ws.length,streak:best}}
/* 26 Nov (Tom): Stats → Gym ring history. Every finished month drawn as the LIFT rings (your 3 chosen stats),
   where a full ring = the month before's total (same rules as live: whole segments, laps when beaten). Newest first. */
const LAP_GOLD=["#FFE08A","#F5C542","#C98E12"];/* inner → outer */
function gymRingMonthSVG(rows,plain){const R=[96,110,124],SW=12,cx=132;
  return `<svg viewBox="0 0 264 264" aria-hidden="true"><g transform="rotate(-90 ${cx} ${cx})">${rows.map((r,i)=>{const unit=RING_OPTS[r.k].u,seg=Math.max(1,Math.ceil(r.last/unit)),full=seg*unit,q=(r.last>0&&r.cur>=r.last)?Math.max(1,Math.floor(r.cur/unit)*unit/full):Math.floor(r.cur/unit)*unit/full,rad=R[i],L=2*Math.PI*rad,laps=Math.floor(q),fr=q-laps;
    const arc=(f,col)=>f>0?`<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" style="stroke:${col}" stroke-width="${SW}" stroke-dasharray="${(L*Math.min(f,1)).toFixed(2)} ${L.toFixed(2)}"/>`:"";
    const G=plain?r.c:LAP_GOLD[i],fill=laps>=1?arc(1,G)+(fr>0?arc(fr,`color-mix(in srgb,${G} 50%,#fff)`):""):arc(fr,r.c);
    let tk="";if(seg<=60)for(let k=0;k<seg;k++){const t=2*Math.PI*k/seg;tk+=`<line x1="${(cx+(rad-SW/2)*Math.cos(t)).toFixed(1)}" y1="${(cx+(rad-SW/2)*Math.sin(t)).toFixed(1)}" x2="${(cx+(rad+SW/2)*Math.cos(t)).toFixed(1)}" y2="${(cx+(rad+SW/2)*Math.sin(t)).toFixed(1)}"/>`}
    return `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" style="stroke:${r.c};stroke-opacity:.22" stroke-width="${SW}"/><g filter="url(#uxTex)">${fill}</g><g style="stroke:color-mix(in srgb,${laps>=1&&!plain?LAP_GOLD[i]:r.c} 50%,#000);stroke-width:${seg>24?1.4:2.4}">${tk}</g>`}).join("")}</g></svg>`}
function renderGymRingHist(){const ws=wList(),t=today(),SC=["color-mix(in srgb,var(--g-c) 45%,#FFD9B8)","var(--g-c)","color-mix(in srgb,var(--g-c) 62%,#2a0d02)"],keys=gymRings(),items=[];
  const mk=d=>keyOf(d).slice(0,7),inM=k=>ws.filter(w=>(w.end||"").slice(0,7)===k);
  for(let i=0;i<=36;i++){/* 26 Nov (Tom): this month (so far) sits at the top */const m=new Date(t.getFullYear(),t.getMonth()-i,1),p=new Date(t.getFullYear(),t.getMonth()-i-1,1),cw=inM(mk(m)),pw=inM(mk(p));if(!cw.length&&!pw.length){if(!ws.some(w=>(w.end||"").slice(0,7)<mk(m)))break;continue}
    const C=ringStats(cw),Lm=ringStats(pw),rows=keys.map((k,j)=>({k,n:RING_OPTS[k].n,c:SC[j],cur:C[k]||0,last:Lm[k]||0}));
    const beat=rows.filter(r=>r.last>0&&r.cur>=r.last).length,first=!pw.length;
    items.push(`<div class="grh-tile ${beat===3?"full":""} ${i===0?"now":""}"><div class="grh-top"><b>${MONTHS[m.getMonth()]}${m.getFullYear()!==t.getFullYear()?" "+m.getFullYear():""}${i===0?` <em class="grh-now">So far</em>`:""}</b><span class="grh-st">${first?"Sets the standard":`${[1,2,3].map(x=>`<i class="${x<=beat?"on":""}">★</i>`).join("")}`}</span></div>
      <div class="grh-body"><div class="grh-ring">${gymRingMonthSVG(first?rows.map(r=>{const u=RING_OPTS[r.k].u,f=Math.max(1,Math.ceil(r.cur/u))*u;return{...r,last:f,cur:f}}):rows,first)/* 26 Nov (Tom): first month = full rings — it sets the standard */}</div>
      <div class="grh-rows">${[...rows].reverse().map(r=>`<div class="grh-r ${r.last&&r.cur>=r.last?"won":""}"><i style="background:${r.c}"></i><span>${r.n}</span><b>${ringVal(r.k,r.cur)}</b><em>/ ${r.last?ringVal(r.k,r.last):"–"}</em></div>`).join("")}</div></div></div>`)}
  return gHead("Gym ring history","stats")+`<p class="hint" style="margin-top:0">Each month against the month before. A full ring = the previous month's total. ★ = rings beaten.</p>`+(items.length?`<div class="grh-list">${items.join("")}</div>`:`<div class="empty">Your finished months will show up here.</div>`)}
function renderStats(){const a=allStats(),ws=wList();const bw=(G().bw||[]).slice().sort((x,y)=>y.d.localeCompare(x.d))[0];
  const prCount=ws.reduce((n,w)=>n+(w.prs||[]).length,0),earned=Object.values(achLevels(ws)).filter(Boolean).length,exN=new Set(ws.flatMap(w=>(w.exercises||[]).map(x=>x.name))).size;
  const row=(v,icn,t,sub)=>`<button class="mrow" data-a="g-screen" data-v="${v}"><span class="mic">${ic(icn)}</span><span class="mtxt"><b>${t}</b><small>${sub}</small></span>${ic("chevron-right")}</button>`;
  return gHead("Stats","home")+`${strengthBtn()}<div class="sechead"><h2>Gym · all-time</h2></div><section class="allstats">
    <div><b>${a.sessions}</b><span>Sessions</span></div><div><b>${a.sets.toLocaleString("en-GB")}</b><span>Sets</span></div><div><b>${a.reps.toLocaleString("en-GB")}</b><span>Reps</span></div>
    <div><b>${fmtKg(Math.round(a.vol))}</b><span>${KU()} lifted</span></div><div><b>${fmtDur(a.time)}</b><span>Time training</span></div><div><b>${a.streak}</b><span>Longest streak (days)</span></div>
    <div><b>${ws.reduce((n,w)=>n+wXP(w),0).toLocaleString("en-GB")}</b><span>Gym XP</span></div><div><b>${ws.filter(w=>(w.end||"").slice(0,7)===keyOf(today()).slice(0,7)).length}</b><span>Workouts this month</span></div><div><b class="acc">×${(1+0.05*(ws.filter(w=>(w.end||"").slice(0,7)===keyOf(today()).slice(0,7)).length+1)).toFixed(2)}</b><span>Next session bonus</span></div></section>${homeHabitStats()}`/* 11 Nov (Tom): monthly challenge removed from Stats; it lives on the Gym front page */+`
  <div class="menu">${row("badges","trophy","Achievements",earned+" / "+ACH.length+" achieved")}${row("prs","zap","PRs",prCount+" set")}${row("ringhist","target","Gym ring history","Every month vs the month before")}${row("history","calendar-days","Workout history",ws.length+" workout"+(ws.length===1?"":"s"))}${row("bodyweight","person-standing","Bodyweight history",bw?fmtKg(bw.kg)+" "+KU()+" on "+parse(bw.d).getDate()+" "+MON[parse(bw.d).getMonth()]:"Not logged yet")}${row("exercises","list-checks","Exercise history",exN+" exercise"+(exN===1?"":"s"))}</div>`}
function exAgg(){const m={};wList().forEach(w=>(w.exercises||[]).forEach(x=>{const o=m[x.name]||(m[x.name]={name:x.name,sessions:0,sets:0,reps:0,vol:0,bestE:0,last:""});o.sessions++;if(w.end>o.last)o.last=w.end;x.sets.forEach(s=>{if(!s.done)return;o.sets++;o.reps+=+s.reps||0;const k=ld(x.name,s,w.end);o.vol+=k*(+s.reps||0);if(s.reps<=12&&k>0)o.bestE=Math.max(o.bestE,e1(k,s.reps))})}));return Object.values(m)}
function renderExercises(){const sort=S.gSort||"recent";const L=exAgg().sort((a,b)=>sort==="recent"?b.last.localeCompare(a.last):sort==="volume"?b.vol-a.vol:sort==="sessions"?b.sessions-a.sessions:a.name.localeCompare(b.name));
  return gHead("Exercise history","stats")+`<div class="seg sm" role="group" aria-label="Sort">${[["recent","Recent"],["volume","Volume"],["sessions","Sessions"],["name","A–Z"]].map(([k,t])=>`<button data-a="g-sort" data-v="${k}" aria-pressed="${sort===k}">${t}</button>`).join("")}</div>`+
  (L.length?`<div class="list">${L.map(o=>`<button class="card exrow" data-a="g-exd" data-v="${esc(o.name)}"><span class="meta"><span class="name">${esc(o.name)}</span><span class="desc">${o.sessions} session${o.sessions===1?"":"s"} · ${o.sets} sets · ${fmtKg(Math.round(o.vol))} ${KU()}</span></span><span class="pr-e1"><b>${o.bestE?fmtKg(o.bestE):"–"}</b><small>E1RM ${KU()}</small></span></button>`).join("")}</div>`:`<div class="empty">Exercises you've logged show up here.</div>`)}
function renderExDetail(){const n=S.gEx,o=exAgg().find(x=>x.name===n);const hist=wList().filter(w=>(w.exercises||[]).some(x=>x.name===n));
  return gHead(esc(n),"exercises")+(o?`<section class="allstats three"><div><b>${o.sessions}</b><span>Sessions</span></div><div><b>${o.bestE?fmtKg(o.bestE):"–"}</b><span>Best E1RM ${KU()}</span></div><div><b>${fmtKg(Math.round(o.vol))}</b><span>${KU()} lifted</span></div></section>`:"")+
  `<div class="list">${hist.map(w=>{const d=new Date(w.end),x=w.exercises.find(x=>x.name===n);return `<article class="card exhist"><b>${DAYS[d.getDay()].slice(0,3)} ${d.getDate()} ${MON[d.getMonth()]}</b><span>${x.sets.filter(s=>s.done).map(s=>fmtSet(n,s.kg,s.reps)).join(", ")}</span></article>`}).join("")}</div>`}
function renderBW(){const L=(G().bw||[]).slice().sort((a,b)=>b.d.localeCompare(a.d));
  return gHead("Bodyweight","stats")+`<section class="card bwadd"><div class="field"><label for="g-bw">Today's bodyweight (${KU()})</label><div class="bwrow"><input id="g-bw" inputmode="decimal" placeholder="${L[0]?fmtKg(L[0].kg):KU()==="lb"?"e.g. 175":"e.g. 80"}"><button class="btn-primary" data-a="g-bw-add">Log</button></div></div><span class="desc">Lift-offs and friend rankings will use your bodyweight to level the playing field.</span></section>`+
  (L.length?`<div class="list">${L.map((e,i)=>{const d=parse(e.d),prev=L[i+1];const diff=prev?e.kg-prev.kg:0;return `<div class="card bwe"><span>${DAYS[d.getDay()].slice(0,3)} ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}</span><span class="bwv"><b>${fmtKg(e.kg)} ${KU()}</b>${prev&&diff?`<small class="${diff>0?"up":"down"}">${diff>0?"+":""}${fmtKg(diff)}</small>`:""}</span><button class="sx" data-a="g-bw-del" data-v="${e.d}" aria-label="Delete entry">${ic("x")}</button></div>`}).join("")}</div>`:"")}
function renderStart(){
  const ts=tList();
  return gHead("Start a workout","home")+`
  <button class="startcard fs fs2" data-a="g-freestyle"><span><b>${ic("plus")}Freestyle</b><small>Add exercises as you go</small></span></button>
  <button class="startcard fs-past" data-a="g-past"><span><b>${ic("calendar-days")}Add past workout</b><small>Log one you did without the app</small></span>${ic("chevron-right")}</button>
  <div class="sechead"><h2>From a template</h2><button class="ghost" data-a="g-screen" data-v="templates">${ic("pencil")}Manage</button></div>
  ${ts.length?`<div class="list">${ts.map(t=>`<button class="startcard" data-a="g-from-tpl" data-id="${t.id}"><i class="tdot" style="background:${tplColor(t)}"></i><span><b>${esc(t.name)}</b><small>${(t.exercises||[]).map(x=>esc(x.name)).join(" · ")||"No exercises"}</small></span>${ic("chevron-right")}</button>`).join("")}</div>`:`<div class="empty">No templates yet. Finish a workout and save it as a template, or make one in Templates.</div>`}`
}
const isAutoBlank=st=>st&&st.auto&&!st.done&&st.kg===""&&st.reps==="";
function ensureTrailing(x){const L=x.sets;while(L.length>=2&&isAutoBlank(L[L.length-1])&&isAutoBlank(L[L.length-2]))L.pop();if(!isAutoBlank(L[L.length-1]))L.push({kg:"",reps:"",done:false,auto:true})}