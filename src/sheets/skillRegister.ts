/**
 * skillAction (prototype 5282–5480) + hm list drag end for data-kind="hm" (9212).
 * Registers as a catch-all that returns false for unknown actions; close/close-bg/undo
 * are left for the habits main switch.
 */
import * as Clipboard from "expo-clipboard";
import { S, G, render, renderModal } from "../core/state";
import {
  keyOf,
  today,
  addDays,
  parse,
  uid,
  XP_SESSION,
  nodeOf,
  votes,
  lvl,
  treesList,
  kids,
  localStorage,
  toast,
  buzz,
  chime,
  floatAt,
  registerHandler,
} from "../core";
import { syncSheet, persistTree, removeTree, descendants } from "../logic/skill";
import {
  persistProfile,
  persistIdentity,
  persistTodos,
  persistJournal,
  persistCh,
  persistCardio,
  persistFocus,
  persistDays,
  addTodo,
  newTreeId,
  cloneTree,
  saveHomeEdit,
  homeEditStart,
  homeAvail,
  homeSort,
  homeHide,
  homeWidgets,
  wkGoals,
  WK_DEF,
  WD_DEF,
  CH_XP,
  CH_MAX,
  CH_TPL,
  CH_TYPES,
  chActive,
  chState,
  chDone,
  chnSync,
  CD,
  CD_TYPES,
  stepGoal,
  ringCfg,
  focusRun,
  fcElapsed,
  fcFinish,
  FC,
  dayRec,
  refreshTodos,
  jrSync,
  GRIT,
  HOME_CUSTOM,
} from "../logic/home";
import { persistBW, persistTemplate, gid } from "../logic/gym";
import { myClan, FRIENDS, tourStart, obStart, frCode, jrOpenToday, jrClean, jrBook } from "../logic/meta";
import { gymRings, gymPeriod, RING_DEF } from "../logic/gymStats";
import { scrollGrids } from "../screens/habits/fx";
import { COLORS } from "../ui/iconData";
import { fromU } from "../core/settings";

/** Prototype `applySkin` — RN theme recomputes via `activeSkin()` on render (theme/skins). */
function applySkin() {
  render();
}
/** Strength-score cache — owned by GYM-PAGES (`_ssCache`). Cleared after BW/sex changes. */
function clearSsCache() {
  try {
    const g = require("../logic/gymStats");
    if (g && "_ssCache" in g) g._ssCache = null;
  } catch (_) {}
}
/** Profile BW save — lives in nutrition block in the prototype; used by sk-profile-save. */
function logBW(raw: any) {
  raw = String(raw ?? "").replace(",", ".").trim();
  if (!raw) return false;
  const kg = fromU(parseFloat(raw));
  const L = (G().bw || []).slice().sort((a: any, b: any) => b.d.localeCompare(a.d))[0];
  if (!(kg > 0) || (L && Math.abs(L.kg - kg) <= 0.04)) return false;
  const d = keyOf(today());
  G().bw = (G().bw || []).filter((e: any) => e.d !== d).concat([{ d, kg: Math.round(kg * 100) / 100 }]);
  clearSsCache();
  persistBW();
  return true;
}

/** Prototype `skillAction`. Returns true when handled. */
export function skillAction(a: string, b: any, ev?: any): boolean {
  const id = b.dataset.id,
    v = b.dataset.v;
  if (a !== "sk-tree-delete" && a !== "sk-node-delete") S.skArmed = null;
  if (a !== "sk-del-sess") S.sessArmed = null;
  if (a !== "sk-log" && S.logArmed) {
    S.logArmed = null;
  }
  switch (a) {
    case "hm-gs":
      S.spEnter = true;
      S.section = "gym";
      G().screen = v;
      render();
      return true;
    case "section":
      S.spEnter = true;
      if (v === "gym" && S.profile && S.profile.tourGym === false)
        setTimeout(() => {
          if (S.section === "gym" && !S.gym.active) tourStart("gym");
        }, 450);
      if (v === "habits" && S.profile && S.profile.tourHabits === false)
        setTimeout(() => {
          if (S.section === "habits") tourStart("habits");
        }, 450);
      if (v !== "home" && S.homeEdit) saveHomeEdit(true);
      if (v === "home") {
        S.treeOpen = null;
        S.path = [];
        S.trScreen = null;
      }
      if (v !== S.section) {
        S.craftOpen = null;
        if (v === "gym" && S.gym) S.gym.screen = "home";
      }
      S.homeAnim = v === "home";
      S.section = v;
      render();
      if (v === "habits") scrollGrids();
      else scrollGrids();
      return true;
    case "sk-open":
      S.treeOpen = id;
      S.spEnter = true;
      S.path = [];
      render();
      scrollGrids();
      return true;
    case "sk-back":
      S.spEnter = true;
      if (S.path && S.path.length) {
        S.path.pop();
      } else S.treeOpen = null;
      render();
      return true;
    case "sk-ov":
      S.treeOpen = id;
      S.spEnter = true;
      S.path = (b.dataset.path || "").split(",").filter(Boolean);
      render();
      return true;
    case "sk-dive":
      S.spEnter = true;
      S.path = [...(S.path || []), id];
      render();
      return true;
    case "sk-crumb":
      S.spEnter = true;
      S.path = S.path.slice(0, parseInt(String(v), 10) + 1);
      render();
      return true;
    case "sk-layout":
      S.spEnter = true;
      S.skLayout = v;
      try {
        localStorage.setItem("upliftxp-sklayout", String(v));
      } catch (e) {}
      render();
      return true;
    case "sk-twist":
      S.collapsed[id!] = !S.collapsed[id!];
      render();
      return true;
    case "td-toggle": {
      const t = (S.todos || []).find((x: any) => x.id === id);
      if (t) {
        t.done = !t.done;
        t.doneAt = t.done ? keyOf(today()) : null;
        S.todos = [...S.todos.filter((x: any) => !x.done), ...S.todos.filter((x: any) => x.done)];
        persistTodos();
      }
      return true;
    }
    case "td-del":
      S.todos = (S.todos || []).filter((x: any) => x.id !== id);
      persistTodos();
      return true;
    case "jr-new":
      jrOpenToday();
      return true;
    case "jr-open": {
      S.skillSheet = null;
      renderModal();
      jrClean();
      const j = jrBook().findIndex((x: any) => x.id === v);
      if (j < 0) return true;
      S.jrPage = j;
      S.jrSearch = false;
      S.section = "journal";
      render();
      return true;
    }
    case "jr-turn": {
      if (jrClean()) render();
      const n = jrBook().length,
        j = Math.max(0, Math.min(n - 1, (S.jrPage ?? n - 1) + +v!));
      if (j === S.jrPage) return true;
      S.jrFlip = "";
      S.jrPage = j;
      buzz(8);
      render();
      return true;
    }
    case "jr-search":
      S.jrSearch = !S.jrSearch;
      S.jrQ = "";
      render();
      return true;
    case "jr-goto": {
      const B = jrBook(),
        j = B.findIndex((x: any) => x.id === v);
      if (j >= 0) {
        S.jrPage = j;
        S.jrSearch = false;
        S.jrQ = "";
        render();
      }
      return true;
    }
    case "jr-history":
      jrOpenToday();
      return true;
    case "jr-mood": {
      const k = S.skillSheet;
      jrSync(k);
      k.mood = +k.mood === +v! ? 0 : +v!;
      renderModal();
      return true;
    }
    case "jr-save": {
      const k = S.skillSheet;
      jrSync(k);
      if (!(k.text || "").trim() && !(k.title || "").trim()) {
        k.err = "Write something first.";
        renderModal();
        return true;
      }
      const e = {
        id: k.id || "jr" + uid(),
        date: k.date || keyOf(today()),
        title: (k.title || "").trim(),
        text: (k.text || "").trim(),
        mood: +k.mood || 0,
        at: k.at || new Date().toISOString(),
      };
      S.journal.entries = [...(S.journal.entries || []).filter((x: any) => x.id !== e.id), e];
      S.jrPage = jrBook().findIndex((x: any) => x.id === e.id);
      S.skillSheet = null;
      renderModal();
      persistJournal();
      render();
      toast(k.id ? "Entry saved" : "Entry added");
      buzz(15);
      return true;
    }
    case "jr-del": {
      const k = S.skillSheet;
      if (!k.arm) {
        jrSync(k);
        k.arm = true;
        renderModal();
        return true;
      }
      S.journal.entries = (S.journal.entries || []).filter((x: any) => x.id !== k.id);
      S.skillSheet = null;
      renderModal();
      persistJournal();
      render();
      toast("Entry deleted");
      return true;
    }
    case "wd-go":
      S.wdIdx = +v!;
      render();
      return true;
    case "wd-edit":
      S.skillSheet = { type: "widgets", list: [...homeWidgets()] };
      renderModal();
      return true;
    case "wds-up": {
      const L = S.skillSheet.list,
        i = +v!;
      if (i > 0) [L[i - 1], L[i]] = [L[i], L[i - 1]];
      renderModal();
      return true;
    }
    case "wds-down": {
      const L = S.skillSheet.list,
        i = +v!;
      if (i < L.length - 1) [L[i + 1], L[i]] = [L[i], L[i + 1]];
      renderModal();
      return true;
    }
    case "wds-rm":
      S.skillSheet.list = S.skillSheet.list.filter((w: any) => w !== v);
      renderModal();
      return true;
    case "wds-add":
      S.skillSheet.list = [...S.skillSheet.list, v];
      renderModal();
      return true;
    case "wds-reset":
      S.skillSheet.list = [...WD_DEF];
      renderModal();
      return true;
    case "wds-save":
      S.profile = { ...S.profile, homeWidgets: S.skillSheet.list, dayringsAdded: true };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      toast("Home widgets saved");
      return true;
    case "hf-set":
      S.profile = { ...S.profile, homeFocus: v };
      persistProfile();
      render();
      return true;
    case "ch-quick": {
      if (chActive().length >= CH_MAX) {
        toast("Max 3 challenges at once");
        return true;
      }
      const t = CH_TPL[+v!];
      S.skillSheet = { type: "chnew", name: t[0], icon: t[1], ct: t[2], target: t[3], unit: t[4], days: t[5] };
      renderModal();
      return true;
    }
    case "ch-new": {
      if (chActive().length >= CH_MAX) {
        toast("Max 3 challenges at once");
        return true;
      }
      S.skillSheet = { type: "chnew", name: "", icon: "target", ct: "tick", target: "", unit: "", days: 30 };
      renderModal();
      return true;
    }
    case "chn-tpl": {
      const t = CH_TPL[+v!],
        k = S.skillSheet;
      Object.assign(k, { name: t[0], icon: t[1], ct: t[2], target: t[3], unit: t[4], days: t[5] });
      renderModal();
      return true;
    }
    case "chn-icon":
      chnSync();
      S.skillSheet.icon = v;
      renderModal();
      return true;
    case "chn-type":
      chnSync();
      S.skillSheet.ct = v;
      S.skillSheet.unit = CH_TYPES[v!][1];
      renderModal();
      return true;
    case "chn-days":
      chnSync();
      S.skillSheet.days = +v!;
      renderModal();
      return true;
    case "ch-create": {
      chnSync();
      const k = S.skillSheet,
        name = (k.name || "").trim();
      if (!name) {
        toast("Give it a name");
        return true;
      }
      if (k.ct !== "tick" && !(+k.target > 0)) {
        toast("Set a daily target");
        return true;
      }
      const nid = "ch" + uid();
      S.challenges = {
        ...(S.challenges || {}),
        [nid]: {
          id: nid,
          name: name.slice(0, 40),
          icon: k.icon || "target",
          type: k.ct,
          target: k.ct === "tick" ? 1 : +k.target,
          unit: k.ct === "tick" ? "" : k.unit || CH_TYPES[k.ct][1],
          days: k.days || 30,
          start: keyOf(today()),
          created: new Date().toISOString(),
          log: {},
        },
      };
      S.chIdx = chActive().findIndex((c: any) => c.id === nid);
      S.skillSheet = null;
      renderModal();
      persistCh();
      toast("Challenge started. Day 1!");
      return true;
    }
    case "ch-tick": {
      const c = S.challenges[id!],
        tk = keyOf(today());
      if (!c) return true;
      const log = { ...(c.log || {}) };
      if (log[tk]) delete log[tk];
      else log[tk] = 1;
      S.challenges = { ...S.challenges, [id!]: { ...c, log } };
      persistCh();
      if (log[tk]) toast(`+${CH_XP} XP`);
      return true;
    }
    case "ch-log":
      S.skillSheet = { type: "chlog", id, val: (S.challenges[id!]?.log || {})[keyOf(today())] || "" };
      renderModal();
      return true;
    case "chl-save": {
      const c = S.challenges[S.skillSheet.id],
        val = +(S.skillSheet.val || 0) || 0,
        tk = keyOf(today()),
        log = { ...(c.log || {}) };
      if (val > 0) log[tk] = val;
      else delete log[tk];
      S.challenges = { ...S.challenges, [c.id]: { ...c, log } };
      S.skillSheet = null;
      renderModal();
      persistCh();
      if (chDone(c, val)) toast(`Target hit! +${CH_XP} XP`);
      return true;
    }
    case "ch-go":
      S.chIdx = +v!;
      render();
      return true;
    case "ch-menu":
      S.skillSheet = { type: "chmenu", arm: null };
      renderModal();
      return true;
    case "chm-del": {
      const k = S.skillSheet;
      if (k.arm !== id) {
        k.arm = id;
        renderModal();
        return true;
      }
      const c = S.challenges[id!];
      S.challenges = { ...S.challenges, [id!]: { ...c, deleted: true } };
      k.arm = null;
      S.chIdx = 0;
      persistCh();
      renderModal();
      toast("Challenge deleted");
      return true;
    }
    case "ch-archive": {
      const c = S.challenges[id!];
      S.challenges = { ...S.challenges, [id!]: { ...c, archived: true } };
      S.chIdx = 0;
      persistCh();
      toast(chState(c).win ? "Added to your trophy case" : "Challenge closed");
      return true;
    }
    case "cd-steps":
      S.skillSheet = { type: "cdsteps", date: keyOf(today()), steps: CD().steps[keyOf(today())] || "", goal: stepGoal() };
      renderModal();
      return true;
    case "cds-save": {
      const k = S.skillSheet,
        d = k.date || keyOf(today()),
        n = Math.max(0, Math.round(+k.steps || 0));
      const C = CD();
      if (n) C.steps[d] = n;
      else delete C.steps[d];
      const g = Math.max(1000, Math.round(+k.goal || stepGoal()));
      if (g !== stepGoal()) {
        S.profile = { ...S.profile, stepGoal: g };
        persistProfile();
      }
      S.skillSheet = null;
      renderModal();
      persistCardio();
      toast(n >= g ? "Step goal hit!" : "Steps saved");
      return true;
    }
    case "cd-new":
      S.skillSheet = { type: "cdrun", ct: "run", rd: keyOf(today()), km: "", h: "", m: "", s: "" };
      renderModal();
      return true;
    case "cd-edit": {
      const r = CD().runs[id!];
      if (!r) return true;
      const sec = r.sec || 0;
      S.skillSheet = {
        type: "cdrun",
        id,
        ct: r.type || "run",
        rd: r.date,
        km: r.km || "",
        h: sec >= 3600 ? Math.floor(sec / 3600) : "",
        m: sec ? Math.floor((sec % 3600) / 60) : "",
        s: sec % 60 || "",
      };
      renderModal();
      return true;
    }
    case "cdr-type": {
      const k = S.skillSheet;
      k.ct = v;
      renderModal();
      return true;
    }
    case "cdr-save": {
      const k = S.skillSheet,
        km = Math.max(0, +k.km || 0),
        sec = Math.round((+k.h || 0) * 3600 + (+k.m || 0) * 60 + (+k.s || 0));
      if (!km && !sec) {
        toast("Add a distance or a time");
        return true;
      }
      const C = CD(),
        rid = k.id || "cd" + uid();
      C.runs[rid] = {
        ...(C.runs[rid] || {}),
        id: rid,
        type: k.ct || "run",
        date: k.rd || keyOf(today()),
        km: Math.round(km * 100) / 100,
        sec,
        at: (C.runs[rid] && C.runs[rid].at) || new Date().toISOString(),
      };
      S.skillSheet = null;
      renderModal();
      persistCardio();
      toast(k.id ? "Session updated" : `+${Math.round(Math.min(120, sec / 60) * CD_TYPES[k.ct || "run"][2])} XP`);
      return true;
    }
    case "cdr-del": {
      const k = S.skillSheet;
      if (!k.arm) {
        k.arm = 1;
        renderModal();
        return true;
      }
      delete CD().runs[k.id];
      S.skillSheet = null;
      renderModal();
      persistCardio();
      toast("Session deleted");
      return true;
    }
    case "rg-edit": {
      const c = ringCfg();
      S.skillSheet = { type: "rings", tracks: [...c.tracks], habDays: c.habDays, stepDays: c.stepDays, focusH: c.focusH, gym: wkGoals().gym };
      renderModal();
      return true;
    }
    case "rg-pick": {
      const k = S.skillSheet,
        L = k.tracks;
      if (L.includes(v)) {
        if (L.length > 1) k.tracks = L.filter((x: any) => x !== v);
      } else if (L.length < 3) L.push(v);
      else toast("Up to 3 rings");
      renderModal();
      return true;
    }
    case "rg-step": {
      const [f, d] = String(v).split(":"),
        k = S.skillSheet,
        lim: any = { gym: [1, 14], habDays: [1, 7], stepDays: [1, 7], focusH: [1, 40] }[f];
      k[f] = Math.max(lim[0], Math.min(lim[1], (+k[f] || 0) + +d));
      renderModal();
      return true;
    }
    case "rg-save": {
      const k = S.skillSheet;
      S.profile = {
        ...S.profile,
        rings: { tracks: k.tracks, habDays: k.habDays, stepDays: k.stepDays, focusH: k.focusH },
        wk: { ...((S.profile || {}).wk || {}), gym: k.gym },
      };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      toast("Rings saved");
      return true;
    }
    case "fc-new":
      S.skillSheet = { type: "fcnew", mode: "timer", dur: 25 };
      renderModal();
      return true;
    case "fc-mode":
      S.skillSheet.mode = v;
      renderModal();
      return true;
    case "fc-dur":
      S.skillSheet.dur = +v!;
      renderModal();
      return true;
    case "fc-start": {
      const k = S.skillSheet;
      FC().run = { start: new Date().toISOString(), mode: k.mode, dur: (k.dur || 25) * 60, acc: 0 };
      S.skillSheet = null;
      renderModal();
      persistFocus();
      render();
      return true;
    }
    case "fc-open":
      S.skillSheet = { type: "fcrun" };
      renderModal();
      return true;
    case "fc-pause": {
      const r = focusRun();
      if (!r) return true;
      if (r.paused) {
        r.start = new Date().toISOString();
        r.paused = false;
      } else {
        r.acc = fcElapsed(r);
        r.paused = true;
      }
      persistFocus();
      renderModal();
      render();
      return true;
    }
    case "fc-stop":
      S.skillSheet = null;
      renderModal();
      fcFinish();
      return true;
    case "fc-cancel": {
      const k = S.skillSheet;
      if (!k.arm) {
        k.arm = 1;
        renderModal();
        return true;
      }
      FC().run = null;
      S.skillSheet = null;
      renderModal();
      persistFocus();
      render();
      toast("Session discarded");
      return true;
    }
    case "fc-note-save": {
      const k = S.skillSheet,
        x = FC().sessions[k.id];
      if (x) x.note = String(k.note || "").trim().slice(0, 80);
      S.skillSheet = null;
      renderModal();
      persistFocus();
      render();
      toast(`+${Math.round(Math.min(60, (x ? x.sec : 0) / 60) * 0.5)} XP`);
      return true;
    }
    case "td-add":
      addTodo();
      return true;
    case "td-edit":
      S.tdEdit = id;
      render();
      return true;
    case "td-hist":
      S.skillSheet = { type: "tdhist", arm: null };
      renderModal();
      return true;
    case "tdh-del": {
      const k = S.skillSheet;
      if (k.arm !== id) {
        k.arm = id;
        renderModal();
        return true;
      }
      S.todoHist = (S.todoHist || []).filter((h: any) => h.id !== id);
      S.todos = (S.todos || []).filter((t: any) => !(t.id === id && t.done));
      k.arm = null;
      persistTodos();
      renderModal();
      toast("Deleted for good");
      return true;
    }
    case "h-friends":
      S.section = "gym";
      S.gym.screen = "clan";
      render();
      return true;
    case "dv-radd": {
      const k = v,
        t = String(S.skillSheet?.rin || "").trim();
      if (!t) return true;
      S.days = { ...(S.days || {}) };
      const r = { ...dayRec(k) };
      r.rem = [...(r.rem || []), { id: "r" + uid(), text: t.slice(0, 80), time: S.skillSheet?.rtime || "", done: false }];
      S.days[k!] = r;
      persistDays(true);
      if (S.skillSheet) {
        S.skillSheet.rin = "";
        S.skillSheet.rtime = "";
      }
      renderModal();
      if (S.section === "home") render();
      return true;
    }
    case "dv-rtog": {
      const r = dayRec(v),
        x = (r.rem || []).find((y: any) => y.id === id);
      if (x) {
        x.done = !x.done;
        S.days = { ...(S.days || {}), [v!]: r };
        persistDays(true);
        if (S.skillSheet && S.skillSheet.type === "day") renderModal();
        if (S.section === "home") refreshTodos();
      }
      return true;
    }
    case "dv-rdel": {
      const r = dayRec(v);
      r.rem = (r.rem || []).filter((y: any) => y.id !== id);
      S.days = { ...(S.days || {}), [v!]: r };
      persistDays(true);
      renderModal();
      if (S.section === "home") render();
      return true;
    }
    case "h-mrank":
      S.section = "rank";
      S.rkLadder = false;
      render();
      return true;
    case "h-settings":
      S.skillSheet = { type: "settings" };
      renderModal();
      return true;
    case "h-set-edit":
      S.skillSheet = null;
      renderModal();
      S.homeEdit = homeEditStart();
      S.homeAnim = false;
      render();
      return true;
    case "set-sex":
      S.profile = { ...S.profile, sex: v === "female" ? "female" : "male" };
      persistProfile();
      clearSsCache();
      renderModal();
      render();
      return true;
    case "set-units":
      S.profile = { ...S.profile, units: v === "lb" ? "lb" : "kg" };
      persistProfile();
      renderModal();
      render();
      return true;
    case "set-fx":
      S.profile = { ...S.profile, fx: v === "on" ? "on" : "auto" };
      persistProfile();
      applySkin();
      renderModal();
      return true;
    case "set-sound":
      S.profile = { ...S.profile, sound: v === "off" ? "off" : "on" };
      persistProfile();
      renderModal();
      if (v === "on") chime(false);
      return true;
    case "set-buzz":
      S.profile = { ...S.profile, buzz: v === "off" ? "off" : "on" };
      persistProfile();
      renderModal();
      if (v === "on") buzz(40);
      return true;
    case "hm-edit":
      if (S.homeEdit) {
        saveHomeEdit(false);
        return true;
      }
      S.homeEdit = homeEditStart();
      S.homeAnim = false;
      render();
      return true;
    case "hb-hide": {
      const E = S.homeEdit;
      E.hide = { ...E.hide, [v!]: true };
      buzz(10);
      render();
      return true;
    }
    case "hm-hide": {
      const E = S.homeEdit;
      if (homeAvail().filter((k: any) => !E.hide[k]).length <= 1) {
        toast("Keep at least one section.");
        return true;
      }
      E.hide = { ...E.hide, [v!]: true };
      render();
      return true;
    }
    case "hm-show":
      S.homeEdit.hide = { ...S.homeEdit.hide, [v!]: false };
      buzz(10);
      render();
      return true;
    case "hm-done":
      saveHomeEdit(false);
      return true;
    case "hm-tog": {
      const k = S.skillSheet,
        av = homeAvail();
      if (!k.hide[v!] && av.filter((x: any) => !k.hide[x]).length <= 1) return true;
      k.hide = { ...k.hide, [v!]: !k.hide[v!] };
      renderModal();
      return true;
    }
    case "g-rings":
      S.skillSheet = { type: "gymrings", v: [...gymRings()] };
      renderModal();
      return true;
    case "gr-pick": {
      const [i, key] = String(v).split(":"),
        a = S.skillSheet.v,
        j = a.indexOf(key);
      if (j > -1 && j !== +i) return true;
      a[+i] = key;
      renderModal();
      return true;
    }
    case "gr-per":
      S.skillSheet.per = v;
      renderModal();
      return true;
    case "gr-reset":
      S.skillSheet.v = [...RING_DEF];
      renderModal();
      return true;
    case "cl-join": {
      const v2 = String(S.skillSheet?.code || "").trim();
      if (v2.length < 4) {
        toast("Enter the clan code");
        return true;
      }
      S.skillSheet = null;
      renderModal();
      S.profile = {
        ...S.profile,
        clan: { name: "Iron Pact", demo: true, leader: false, code: "IRON-482", members: FRIENDS.map((f: any) => f.id), invited: [] },
      };
      persistProfile();
      render();
      toast("You joined Iron Pact (demo)");
      return true;
    }
    case "cl-inv": {
      const L = S.skillSheet.inv,
        i = L.indexOf(v);
      if (i > -1) L.splice(i, 1);
      else L.push(v);
      renderModal();
      return true;
    }
    case "cl-copy":
      try {
        Clipboard.setStringAsync((myClan() || {}).code || "");
      } catch (e) {}
      toast("Clan code copied");
      return true;
    case "cl-leave": {
      if (!S.skillSheet.leave) {
        S.skillSheet.leave = true;
        renderModal();
        return true;
      }
      const { clan, ...rest } = S.profile;
      S.profile = { ...rest, clanInvNo: false };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      toast("You left the clan");
      return true;
    }
    case "cl-col":
      S.skillSheet.col = v;
      renderModal();
      return true;
    case "cl-save": {
      const C = { ...myClan() },
        n = String(S.skillSheet.name || C.name || "").trim();
      if (n.length >= 3) C.name = n;
      if (C.leader && S.skillSheet.col) C.color = S.skillSheet.col;
      C.invited = [...(C.invited || []), ...S.skillSheet.inv];
      S.profile = { ...S.profile, clan: C };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      toast("Clan saved");
      return true;
    }
    case "fr-fav": {
      const L = [...((S.profile || {}).frFav || [])],
        i = L.indexOf(v);
      if (i < 0) L.push(v);
      else L.splice(i, 1);
      S.profile = { ...S.profile, frFav: L };
      persistProfile();
      render();
      return true;
    }
    case "rk-ladder":
      S.rkLadder = !S.rkLadder;
      render();
      return true;
    case "rk-hist":
      S.skillSheet = null;
      renderModal();
      S.section = "rankhist";
      render();
      return true;
    case "guide-open":
      S.skillSheet = null;
      renderModal();
      S.section = "guide";
      render();
      return true;
    case "ob-replay":
      S.skillSheet = null;
      renderModal();
      S.section = "home";
      render();
      obStart(true);
      return true;
    case "guide-sec":
      S.guideOpen = S.guideOpen === v ? null : v;
      render();
      return true;
    case "fr-copy":
      try {
        Clipboard.setStringAsync(frCode());
      } catch (e) {}
      toast("Friend code copied");
      return true;
    case "fr-add": {
      const c = String(S.frCodeDraft || "").trim();
      if (!/.+#\d{3,}/.test(c)) {
        toast("Codes look like NAME#1234");
        return true;
      }
      S.frCodeDraft = "";
      toast(`Friend request sent to ${c.split("#")[0]}`);
      return true;
    }
    case "fr-yes":
      S.profile = { ...S.profile, samOk: true };
      persistProfile();
      render();
      toast("Sam added");
      return true;
    case "fr-no":
      S.profile = { ...S.profile, samNo: true };
      persistProfile();
      render();
      return true;
    case "fr-open":
      if (v === "sam") {
        toast("Sam's profile (demo) — not built yet");
        return true;
      }
      S.gFriend = v;
      S.frBack = true;
      S.section = "gym";
      S.gym.screen = "friend";
      render();
      return true;
    case "tf-mode":
      S.skillSheet.mode = v;
      renderModal();
      return true;
    case "tf-save": {
      const k = S.skillSheet,
        n = String(k.name || "").trim(),
        w = G().workouts[k.wid];
      if (!n) {
        toast("Give the template a name");
        return true;
      }
      const ex = w.exercises
        .map((x: any) => ({ name: x.name, sets: x.sets.filter((t: any) => t.done).map((t: any) => ({ kg: t.kg, reps: t.reps })) }))
        .filter((x: any) => x.sets.length);
      if (k.mode === "update" && k.tid && G().templates[k.tid]) {
        persistTemplate({ ...G().templates[k.tid], name: n, exercises: ex });
        toast(`Updated "${n}"`);
      } else {
        persistTemplate({ id: gid("t"), name: n, exercises: ex });
        toast(`Saved "${n}" as a template`);
      }
      S.skillSheet = null;
      renderModal();
      return true;
    }
    case "cs-pick":
      S.skillSheet.v = v;
      renderModal();
      return true;
    case "cs-save":
      S.profile = { ...S.profile, clanStat: S.skillSheet.v };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      return true;
    case "cc-pick":
      S.skillSheet.c = v;
      renderModal();
      return true;
    case "cc-save":
      S.profile = { ...S.profile, clanColor: S.skillSheet.c };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      toast("Colour saved");
      return true;
    case "gr-save":
      S.profile = { ...S.profile, gymRings: S.skillSheet.v, gymRingPeriod: S.skillSheet.per || gymPeriod() };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      render();
      return true;
    case "g-calview":
      S.skillSheet = { type: "gymview", v: (S.profile || {}).gymView || "month" };
      renderModal();
      return true;
    case "gv-pick":
      S.skillSheet.v = v;
      renderModal();
      return true;
    case "gv-save":
      S.profile = { ...S.profile, gymView: S.skillSheet.v };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      return true;
    case "hm-mv": {
      const [x, d] = String(v).split(":"),
        k = S.skillSheet,
        o = homeSort(homeAvail(), k.order),
        i = o.indexOf(x),
        j = i + +d;
      if (j < 0 || j >= o.length) return true;
      [o[i], o[j]] = [o[j], o[i]];
      k.order = o;
      renderModal();
      return true;
    }
    case "hm-save": {
      S.profile = { ...S.profile, homeHide: S.skillSheet.hide, homeOrder: S.skillSheet.order };
      S.skillSheet = null;
      renderModal();
      S.homeAnim = false;
      persistProfile();
      toast("Home screen updated.");
      return true;
    }
    case "wk-info":
      S.skillSheet = { type: "weekinfo" };
      renderModal();
      return true;
    case "wk-day":
      S.skillSheet = { type: "day", k: v };
      renderModal();
      return true;
    case "day-nav": {
      const k = S.skillSheet,
        d = addDays(parse(k.k), +v!);
      if (keyOf(d) > keyOf(addDays(today(), 6))) return true;
      k.k = keyOf(d);
      renderModal();
      return true;
    }
    case "day-go":
      S.skillSheet = null;
      renderModal();
      if (v === "craft") S.craftOpen = null;
      if (v === "gym" && S.gym && S.section !== "gym") S.gym.screen = "home";
      S.spEnter = true;
      S.section = v;
      render();
      return true;
    case "h-custom":
      S.skillSheet = { type: "custom", hide: { ...homeHide() } };
      renderModal();
      return true;
    case "hc-tog": {
      const k = S.skillSheet;
      const on = !k.hide[v!];
      const shown = HOME_CUSTOM.filter(([id]: any) => id !== "todo" && !k.hide[id]).length;
      if (on && v !== "todo" && shown <= 1) {
        toast("Keep at least one section on Home.");
        return true;
      }
      k.hide = { ...k.hide, [v!]: on };
      renderModal();
      return true;
    }
    case "hc-save": {
      S.profile = { ...S.profile, homeHide: S.skillSheet.hide };
      S.skillSheet = null;
      renderModal();
      S.homeAnim = false;
      persistProfile();
      render();
      toast("Home screen updated.");
      return true;
    }
    case "hist-mode":
      S.histMode = v;
      render();
      return true;
    case "wk-goals":
      S.skillSheet = { type: "week", ...wkGoals() };
      renderModal();
      return true;
    case "wk-step": {
      const [f, d] = String(v).split(":"),
        k = S.skillSheet,
        L: any = { gym: [1, 14, 1], skills: [1, 30, 1], habitPct: [60, 100, 5], food: [1, 7, 1], focusH: [1, 40, 1] }[f];
      k[f] = Math.min(L[1], Math.max(L[0], k[f] + Number(d) * L[2]));
      renderModal();
      return true;
    }
    case "wk-reset":
      Object.assign(S.skillSheet, WK_DEF, { off: {} });
      renderModal();
      return true;
    case "wk-tog": {
      const k = S.skillSheet;
      k.off = { ...(k.off || {}) };
      const on = ["g", "h", "s", "n"].filter((x) => !k.off[x]);
      if (!k.off[v!] && on.length <= 1) {
        toast("Keep at least one in the ring.");
        return true;
      }
      k.off[v!] = !k.off[v!];
      renderModal();
      return true;
    }
    case "wk-save": {
      const k = S.skillSheet;
      S.profile = { ...S.profile, wk: { gym: k.gym, skills: k.skills, habitPct: k.habitPct, food: k.food, focusH: k.focusH, off: k.off || {} } };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      toast("Weekly goals saved.");
      return true;
    }
    case "sk-fx":
      syncSheet();
      S.skillSheet.fx = v;
      renderModal();
      return true;
    case "sk-profile":
      S.skillSheet = { type: "profile", fx: S.profile.fx || "auto", name: S.profile.name === "You" ? "" : S.profile.name, color: S.profile.color, focus: true };
      renderModal();
      return true;
    case "sk-profile-save":
      syncSheet();
      {
        if (S.skillSheet.bw != null) logBW(S.skillSheet.bw);
      }
      S.profile = { ...S.profile, name: (S.skillSheet.name || "").trim() || "You", color: S.skillSheet.color, fx: S.skillSheet.fx || "auto" };
      S.skillSheet = null;
      renderModal();
      persistProfile();
      return true;
    case "sk-tips":
      S.hideTips = !S.hideTips;
      try {
        localStorage.setItem("upliftxp-tips", S.hideTips ? "1" : "0");
      } catch (e) {}
      render();
      return true;
    case "sk-id-toggle":
      S.idHidden = !S.idHidden;
      try {
        localStorage.setItem("upliftxp-idhidden", S.idHidden ? "1" : "0");
      } catch (e) {}
      render();
      return true;
    case "sk-identity":
      S.skillSheet = { type: "identity", text: S.identity || "", focus: true };
      renderModal();
      return true;
    case "sk-identity-save":
      syncSheet();
      S.identity = (S.skillSheet.text || "").trim();
      S.skillSheet = null;
      renderModal();
      persistIdentity();
      toast("Saved.");
      return true;
    case "sk-new":
      S.skillSheet = { type: "tree", id: null, name: "", icon: "sparkles", color: COLORS[treesList().length * 3 % COLORS.length], focus: true };
      renderModal();
      return true;
    case "sk-tree-edit": {
      const t = S.trees[S.treeOpen];
      S.skillSheet = { type: "tree", id: t.id, name: t.name, icon: t.icon, color: t.color, focus: false };
      renderModal();
      return true;
    }
    case "sk-pick-icon":
      syncSheet();
      S.skillSheet.icon = v;
      renderModal();
      return true;
    case "sk-bwdel":
      syncSheet();
      {
        const k = S.skillSheet;
        if (k.bwDel === v) {
          const g = G();
          g.bw = (g.bw || []).filter((e: any) => e.d !== v);
          k.bwDel = null;
          k.bw = null;
          persistBW();
          clearSsCache();
          toast("Weight log removed");
        } else k.bwDel = v;
      }
      renderModal();
      return true;
    case "sk-bwhist":
      syncSheet();
      S.skillSheet.hist = !S.skillSheet.hist;
      renderModal();
      return true;
    case "sk-pick-color":
      syncSheet();
      S.skillSheet.color = v;
      renderModal();
      return true;
    case "sk-tree-save": {
      syncSheet();
      const k = S.skillSheet;
      k.name = (k.name || "").trim();
      if (!k.name) {
        k.err = true;
        k.focus = true;
        renderModal();
        return true;
      }
      if (k.id) {
        persistTree({ ...cloneTree(S.trees[k.id]), name: k.name, icon: k.icon, color: k.color });
      } else {
        const nid = newTreeId();
        const ord = treesList().reduce((m: number, t: any) => Math.max(m, t.order ?? 0), -1) + 1;
        persistTree({ id: nid, name: k.name, icon: k.icon, color: k.color, order: ord, nodes: [], sessions: [], created: keyOf(today()) });
        S.treeOpen = nid;
        render();
      }
      S.skillSheet = null;
      renderModal();
      return true;
    }
    case "sk-tree-delete": {
      const k = S.skillSheet;
      if (S.skArmed === k.id) {
        const name = S.trees[k.id].name;
        S.skArmed = null;
        S.skillSheet = null;
        renderModal();
        S.treeOpen = null;
        removeTree(k.id);
        toast("Deleted " + name + ".");
      } else {
        syncSheet();
        S.skArmed = k.id;
        renderModal();
      }
      return true;
    }
    case "sk-add-node":
      S.skillSheet = { type: "node", tree: S.treeOpen, id: null, parent: b.dataset.parent || null, name: "", count: 0, color: S.trees[S.treeOpen].color, focus: true };
      renderModal();
      return true;
    case "sk-node": {
      const t = S.trees[S.treeOpen],
        n = nodeOf(t, id);
      const c = (n.sessions || []).length;
      S.skillSheet = { type: "node", tree: t.id, id, parent: n.parent || null, name: n.name, count: c, orig: c, color: t.color };
      renderModal();
      return true;
    }
    case "sk-node-save":
    case "sk-node-child": {
      syncSheet();
      const k = S.skillSheet;
      k.name = (k.name || "").trim();
      if (!k.name) {
        k.err = true;
        k.focus = true;
        renderModal();
        return true;
      }
      const t = cloneTree(S.trees[k.tree]);
      t.nodes = t.nodes || [];
      let nodeId = k.id;
      if (k.id) {
        const n = t.nodes.find((x: any) => x.id === k.id);
        n.name = k.name;
        n.sessions = n.sessions || [];
      } else {
        nodeId = uid();
        t.nodes.push({ id: nodeId, name: k.name, parent: k.parent || null, order: kids(t, k.parent || null).length, sessions: [] });
      }
      if (k.parent) S.collapsed[k.parent] = false;
      persistTree(t);
      if (a === "sk-node-child") {
        S.collapsed[nodeId] = false;
        S.skillSheet = { type: "node", tree: t.id, id: null, parent: nodeId, name: "", count: 0, color: t.color, focus: true };
      } else S.skillSheet = null;
      renderModal();
      return true;
    }
    case "sk-node-delete": {
      const k = S.skillSheet;
      if (S.skArmed === k.id) {
        const t = cloneTree(S.trees[k.tree]);
        const gone = new Set([k.id, ...descendants(t, k.id)]);
        const name = nodeOf(t, k.id).name;
        t.nodes = t.nodes.filter((n: any) => !gone.has(n.id));
        S.path = (S.path || []).filter((x: any) => !gone.has(x));
        S.skArmed = null;
        S.skillSheet = null;
        renderModal();
        persistTree(t);
        toast("Deleted " + name + ".");
      } else {
        syncSheet();
        S.skArmed = k.id;
        renderModal();
      }
      return true;
    }
    case "sk-del-sess": {
      const nid = b.dataset.node || null,
        idx = parseInt(String(b.dataset.idx), 10),
        key = (nid || "root") + ":" + idx;
      if (S.sessArmed !== key) {
        S.sessArmed = key;
        renderModal();
        return true;
      }
      const tid = S.skillSheet.type === "tree" ? S.skillSheet.id : S.skillSheet.tree;
      const t = cloneTree(S.trees[tid]);
      const arr = nid ? t.nodes.find((x: any) => x.id === nid).sessions : t.sessions;
      arr.splice(idx, 1);
      S.sessArmed = null;
      syncSheet();
      persistTree(t);
      renderModal();
      return true;
    }
    case "sk-log": {
      const tid = b.dataset.tree || S.treeOpen;
      const armKey = b.dataset.node || "root:" + tid;
      if (S.logArmed !== armKey) {
        S.logArmed = armKey;
        render();
        clearTimeout(S.logT);
        S.logT = setTimeout(() => {
          if (S.logArmed === armKey) {
            S.logArmed = null;
            render();
          }
        }, 3500);
        return true;
      }
      S.logArmed = null;
      clearTimeout(S.logT);
      const t = cloneTree(S.trees[tid]);
      const nid = b.dataset.node || null;
      const r = b.getBoundingClientRect();
      const beforeN = nid ? lvl(votes(t, nid) * XP_SESSION).L : null,
        beforeT = lvl(votes(t, null) * XP_SESSION).L;
      if (nid) {
        const n = t.nodes.find((x: any) => x.id === nid);
        n.sessions = [...(n.sessions || []), keyOf(today())];
      } else t.sessions = [...(t.sessions || []), keyOf(today())];
      const afterN = nid ? lvl(votes(t, nid) * XP_SESSION).L : null,
        afterT = lvl(votes(t, null) * XP_SESSION).L;
      persistTree(t);
      floatAt(r, "+" + XP_SESSION + " XP · +" + GRIT.vote + " Gold");
      const name = nid ? nodeOf(t, nid).name : t.name;
      const up =
        afterT > beforeT!
          ? `${t.name} reached Level ${afterT}!`
          : nid && afterN! > beforeN!
            ? `${name} reached Level ${afterN}!`
            : `Vote cast: ${name}.`;
      toast(up, { type: "sk-unlog", tree: t.id, node: nid });
      return true;
    }
  }
  return false;
}

/** End of hm-row drag: write new order onto the open home sheet (prototype endDrag hm branch). */
export function endHmDrag(ids: string[]) {
  if (S.skillSheet && S.skillSheet.type === "home") {
    S.skillSheet.order = ids;
    renderModal();
  }
}

export function registerSkill() {
  registerHandler((a) => a !== "close" && a !== "close-bg" && a !== "undo", (a, b, ev) => skillAction(a, b, ev));
}
