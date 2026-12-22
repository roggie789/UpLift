import fs from "fs";
const lines = fs.readFileSync("E:/UpliftXP-prototype.html", "utf8").split(/\r?\n/);
const get = (a, b) => lines.slice(a - 1, b).join("\n");

const parts = [];
parts.push(`/* Ported from UpliftXP-prototype.html GYM-PAGES (6119–6760) — logic + SVG string helpers. */`);
parts.push(`// @ts-nocheck`);
parts.push(`import { S, G } from "../core/state";`);
parts.push(`import { keyOf, parse, addDays, today } from "../core/dates";`);
parts.push(`import { COLORS } from "../core";`);
parts.push(`import { UF } from "../core/settings";`);
parts.push(`import { wList, e1, ld, bwOn, wXP, workoutCalc, exKind, EX_MULT, EX_GROUP, realPrs } from "./gym";`);
parts.push(`import * as gymLogic from "./gym";`);
parts.push(`import { monOf, wkGoals } from "./home";`);
parts.push(`import { mix } from "../theme/color";`);
parts.push(`import { T } from "../theme/theme";`);
parts.push(`const gymColor = () => (gymLogic as any).GYM_COLOR || "#D85A30";`);
parts.push(`export const setGymColor = (c) => { try { (gymLogic as any).GYM_COLOR = c; } catch (_) {} };`);
parts.push(``);

parts.push(get(6130, 6188));
parts.push(get(6189, 6203));
parts.push(`export const fmtSetsN = (v) => (Math.round(v * 2) / 2).toString();`);
parts.push(get(6221, 6226));
parts.push(get(6273, 6335));
parts.push(get(6341, 6362));
parts.push(get(6367, 6394));
parts.push(get(6395, 6402));
parts.push(get(6406, 6410));
parts.push(get(6430, 6435));
parts.push(`export const k0 = (v) => v || 0;`);
parts.push(get(6520, 6548));
parts.push(get(6553, 6570));
parts.push(get(6591, 6594));
parts.push(get(6606, 6606));
parts.push(get(6613, 6614));
parts.push(`export let _gymDayKey = keyOf(new Date());`);
parts.push(get(6618, 6635));
parts.push(get(6678, 6678));
parts.push(get(6692, 6696));
parts.push(get(6712, 6717));
parts.push(get(6718, 6723));
parts.push(get(6741, 6741));
parts.push(get(6759, 6760));

let src = parts.join("\n\n");

src = src
  .replace(/^const /gm, "export const ")
  .replace(/^let /gm, "export let ")
  .replace(/^function /gm, "export function ")
  .replace(/export export /g, "export ");

src = src.split('try{document.body.insertAdjacentHTML("beforeend",GRIT_DEFS)}catch(e){}').join("");
src = src.replace(/document\.addEventListener\("visibilitychange"[\s\S]*?\}\);?/g, "");

if (src.includes("export const shade=")) {
  src = src.replace("export const shade=", "export const hexShade=");
}
src = src.replace(/\bshade\(/g, "hexShade(");

src = src.split('GYM_COLOR=t?t.split(",")[0]:"#D85A30"').join('setGymColor(t?t.split(",")[0]:"#D85A30")');
src = src.split('GYM_COLOR=on?(dark?"#FFFFFF":"#111111"):"#D85A30"').join('setGymColor(on?(dark?"#FFFFFF":"#111111"):"#D85A30")');

// dayColor / sessColor / tplColor — use gymColor()
src = src.replace(
  /export const dayColor=ws=>\{[\s\S]*?return t\?PPL\[t\]\.c:GYM_COLOR\};/,
  `export const dayColor=ws=>{const t=pplType(ws.flatMap(w=>w.exercises||[]).filter(x=>!["core","cardio"].includes(PPL_OF[EX_GROUP[x.name]])),true);return t?PPL[t].c:gymColor()};`
);
src = src.replace(
  /export const sessColor=w=>\{const t=pplType\(w&&w\.exercises,true\);return t\?PPL\[t\]\.c:GYM_COLOR\};/,
  `export const sessColor=w=>{const t=pplType(w&&w.exercises,true);return t?PPL[t].c:gymColor()};`
);
src = src.replace(
  /export const tplColor=t=>\{if\(t\)\{const ty=pplType\(t\.exercises\);if\(ty\)return PPL\[ty\]\.c\}if\(!t\)return GYM_COLOR;if\(t\.color\)return t\.color;let h=0;for\(const c of String\(t\.id\|\|t\.name\)\)h=\(h\*31\+c\.charCodeAt\(0\)\)>>>0;const alt=COLORS\.filter\(c=>c!==GYM_COLOR\);return alt\[h%alt\.length\]\};/,
  `export const tplColor=t=>{if(t){const ty=pplType(t.exercises);if(ty)return PPL[ty].c}if(!t)return gymColor();if(t.color)return t.color;let h=0;for(const c of String(t.id||t.name))h=(h*31+c.charCodeAt(0))>>>0;const gc=gymColor(),alt=COLORS.filter(c=>c!==gc);return alt[h%alt.length]};`
);

// ring colours without CSS var()/color-mix
src = src.replace(
  `const SC=["var(--gr0,color-mix(in srgb,var(--g-c) 45%,#FFD9B8))","var(--gr1,var(--g-c))","var(--gr2,color-mix(in srgb,var(--g-c) 62%,#2a0d02))"],first=!lw.length;`,
  `const gc=(T().v["gr1"]||T().gc),SC=[T().v["gr0"]||mix(gc,45,"#FFD9B8"),gc,T().v["gr2"]||mix(gc,62,"#2a0d02")],first=!lw.length;`
);
src = src.replace(
  "const G=plain?r.c:LAP_GOLD[i],fill=laps>=1?arc(1,G)+(fr>0?arc(fr,`color-mix(in srgb,${G} 50%,#fff)`):\"\"):arc(fr,r.c);",
  "const Gcol=plain?r.c:LAP_GOLD[i],fill=laps>=1?arc(1,Gcol)+(fr>0?arc(fr,mix(Gcol,50,\"#fff\")):\"\"):arc(fr,r.c);"
);
src = src.replace(
  "return `<circle cx=\"${cx}\" cy=\"${cx}\" r=\"${rad}\" fill=\"none\" style=\"stroke:${r.c};stroke-opacity:.22\" stroke-width=\"${SW}\"/><g filter=\"url(#uxTex)\">${fill}</g><g style=\"stroke:color-mix(in srgb,${laps>=1&&!plain?LAP_GOLD[i]:r.c} 50%,#000);stroke-width:${seg>24?1.4:2.4}\">${tk}</g>`}).join(\"\")}</g></svg>`}",
  "return `<circle cx=\"${cx}\" cy=\"${cx}\" r=\"${rad}\" fill=\"none\" style=\"stroke:${r.c};stroke-opacity:.22\" stroke-width=\"${SW}\"/><g filter=\"url(#uxTex)\">${fill}</g><g style=\"stroke:${mix(laps>=1&&!plain?LAP_GOLD[i]:r.c,50,\"#000\")};stroke-width:${seg>24?1.4:2.4}\">${tk}</g>`}).join(\"\")}</g></svg>`}"
);

src = src.split(/export function strBadge\(v,size\)\{const t=strTier\(v\);return emblem\(\{\.\.\.t,title:""\},v,size\)\}/).join("");

fs.writeFileSync("e:/Downloads/UpLift/src/logic/gymStats.ts", src);
console.log("wrote gymStats.ts", src.length, "bytes");
console.log("export count", (src.match(/^export /gm) || []).length);
console.log("GYM_COLOR leftover", (src.match(/\bGYM_COLOR\b/g) || []).length);
console.log("color-mix leftover", (src.match(/color-mix/g) || []).length);
