/* HOME-A action wiring: checkLevelUp hook, home-edit / todo / hist / day-note handlers.
   Shop/skin "h-*" actions belong to HOME-B (homeAction in meta). Skill sheets own most sheet actions;
   this handler covers home-local actions and returns false for unknowns so skill/habits can catch them. */
import { registerHandler, type Btn } from "../../core/actions";
import { registerRenderHook, registerBack } from "../../app/registry";
import { S, render, renderModal, keyOf, today, toast, buzz, addDays, parse } from "../../core";
import {
  checkLevelUp, persistTodos, addTodo, homeEditStart, saveHomeEdit,
  homeAvail, dayRec, persistDays, dayDone, CH_XP, persistCh,
  homeWidgets, ringCfg, wkGoals,
} from "../../logic/home";

export function registerHome() {
  registerRenderHook(() => {
    try { checkLevelUp(); } catch (_) {}
  });

  registerBack(() => {
    if (S.homeEdit) { saveHomeEdit(true); return true; }
    if (S.section === "hist" || S.section === "rhist" || S.section === "todo") {
      S.section = "home"; render(); return true;
    }
    return false;
  });

  registerHandler((a) => {
    return [
      "td-toggle", "td-add", "td-del", "td-edit", "td-hist",
      "hm-edit", "hm-done", "hm-hide", "hm-show",
      "hist-mode", "wk-day", "day-nav", "day-go",
      "dv-rtog", "dv-rdel", "dv-radd",
      "wd-edit", "wd-go", "hf-set", "rg-edit",
      "ch-tick", "ch-log", "ch-go", "ch-new", "ch-menu", "ch-archive",
      "section",
    ].includes(a);
  }, homeLocalAction);
}

function homeLocalAction(a: string, b: Btn): boolean {
  const id = b.dataset.id, v = b.dataset.v;

  switch (a) {
    case "section": {
      S.spEnter = true;
      if (v !== "home" && S.homeEdit) saveHomeEdit(true);
      if (v === "home") { S.treeOpen = null; S.path = []; S.trScreen = null; }
      if (v !== S.section) { S.craftOpen = null; if (v === "gym" && S.gym) S.gym.screen = "home"; }
      S.homeAnim = v === "home";
      S.section = v || "home";
      render();
      return true;
    }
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
    case "td-add": {
      addTodo(typeof b.value === "string" ? b.value : S.tdNew);
      return true;
    }
    case "td-del": {
      S.todos = (S.todos || []).filter((x: any) => x.id !== id);
      S.todoHist = (S.todoHist || []).filter((h: any) => h.id !== id);
      persistTodos();
      return true;
    }
    case "td-edit": {
      const t = (S.todos || []).find((x: any) => x.id === id);
      if (t && !t.done) { S.tdEdit = id; S.tdEditText = t.text; render(); }
      return true;
    }
    case "td-hist": {
      S.skillSheet = { type: "tdhist" };
      renderModal();
      return true;
    }
    case "hm-edit":
    case "hm-done": {
      if (S.homeEdit) saveHomeEdit(false);
      else { S.homeEdit = homeEditStart(); S.homeAnim = false; buzz([12, 30, 12]); render(); }
      return true;
    }
    case "hm-hide": {
      const E = S.homeEdit;
      if (!E) return true;
      if (homeAvail().filter((k: string) => !E.hide[k]).length <= 1) { toast("Keep at least one section."); return true; }
      E.hide = { ...E.hide, [v as string]: true };
      render();
      return true;
    }
    case "hm-show": {
      const E = S.homeEdit;
      if (!E || !v) return true;
      const hide = { ...E.hide }; delete hide[v];
      E.hide = hide;
      render();
      return true;
    }
    case "hist-mode": {
      S.histMode = v;
      render();
      return true;
    }
    case "wk-day": {
      S.skillSheet = { type: "day", k: v };
      renderModal();
      return true;
    }
    case "day-nav": {
      const k = S.skillSheet;
      if (!k || k.type !== "day") return true;
      const d = addDays(parse(k.k), +v!);
      if (keyOf(d) > keyOf(addDays(today(), 6))) return true;
      k.k = keyOf(d);
      renderModal();
      return true;
    }
    case "day-go": {
      S.skillSheet = null;
      renderModal();
      if (v === "gym") { S.section = "gym"; if (S.gym) S.gym.screen = "home"; }
      else if (v === "habits") S.section = "habits";
      else if (v === "craft") S.section = "craft";
      else if (v === "food") S.section = "food";
      render();
      return true;
    }
    case "dv-rtog": {
      const r = dayRec(v as string);
      const x = (r.rem || []).find((y: any) => y.id === id);
      if (x) {
        x.done = !x.done;
        S.days = { ...(S.days || {}), [v as string]: r };
        persistDays(true);
        if (S.skillSheet && S.skillSheet.type === "day") renderModal();
        if (S.section === "home") render();
      }
      return true;
    }
    case "dv-rdel": {
      const r = dayRec(v as string);
      r.rem = (r.rem || []).filter((y: any) => y.id !== id);
      S.days = { ...(S.days || {}), [v as string]: r };
      persistDays(true);
      if (S.skillSheet && S.skillSheet.type === "day") renderModal();
      render();
      return true;
    }
    case "dv-radd": {
      dayDone();
      return true;
    }
    case "wd-edit": {
      S.skillSheet = { type: "widgets", list: [...homeWidgets()] };
      renderModal();
      return true;
    }
    case "wd-go": {
      S.wdIdx = +v!;
      render();
      return true;
    }
    case "hf-set": {
      S.profile = { ...S.profile, homeFocus: v };
      render();
      return true;
    }
    case "rg-edit": {
      const c = ringCfg();
      S.skillSheet = { type: "rings", tracks: [...c.tracks], habDays: c.habDays, stepDays: c.stepDays, focusH: c.focusH, gym: wkGoals().gym };
      renderModal();
      return true;
    }
    case "ch-tick": {
      const c = S.challenges[id as string], tk = keyOf(today());
      if (!c) return true;
      const log = { ...(c.log || {}) };
      if (log[tk]) delete log[tk]; else log[tk] = 1;
      S.challenges = { ...S.challenges, [id as string]: { ...c, log } };
      persistCh();
      if (log[tk]) toast(`+${CH_XP} XP`);
      return true;
    }
    case "ch-log": {
      S.skillSheet = { type: "chlog", id };
      renderModal();
      return true;
    }
    case "ch-go": {
      S.chIdx = +v!;
      render();
      return true;
    }
    case "ch-new": {
      S.skillSheet = { type: "chnew", name: "", icon: "flame", typeVal: "tick", target: 1, unit: "", days: 30 };
      renderModal();
      return true;
    }
    case "ch-menu": {
      S.skillSheet = { type: "chmenu" };
      renderModal();
      return true;
    }
    case "ch-archive": {
      const c = S.challenges[id as string];
      if (c) { S.challenges = { ...S.challenges, [id as string]: { ...c, archived: true } }; persistCh(); }
      return true;
    }
  }
  return false;
}
