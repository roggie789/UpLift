/* Habits catch-all action handler — prototype main switch 9129–9167 + close/undo/cel-close. */
import { S, render, renderModal } from "../../core/state";
import { today, keyOf } from "../../core/dates";
import { localStorage } from "../../core/kv";
import { toast, clearToast } from "../../core/toast";
import { onBoot, onLoad } from "../../core/storage";
import { registerHandler, type Btn } from "../../core/actions";
import { COLORS } from "../../ui/iconData";
import { registerBack, registerModalCheck } from "../../app/registry";
import {
  persist,
  removeHabit,
  persistSettings,
  active,
  stats,
  canTick,
  dayResult,
  clampRule,
  orderAll,
  DEFAULTS,
  DAY_WIN_XP,
  newId,
  purgeOld,
  upgradeXP,
} from "../../logic/habits";
import { celebrate, playDayWin, scrollGrids, flashHabit, ensureCelOverlay } from "./fx";

/* Cross-domain (HOME-A). Fallbacks until that port exports these. */
import * as Home from "../../logic/home";
const habitAward: (H?: any) => any =
  (Home as any).habitAward || (() => ({ byDay: {}, award: {}, n: {}, total: 0, ticks: 0 }));
const HAB_XP_CAP: number = (Home as any).HAB_XP_CAP ?? 5;
const dayDone: () => void = (Home as any).dayDone || (() => {});

/* GYM-WORKOUT owns isGymHabit / gymWord — local stand-ins until that module exists */
function isGymHabit(h: any) {
  return !!h?.gymLink;
}
function gymWord(_name: string) {
  return false;
}

/* Switched-off features: neutral stubs for undo paths that touch Track / Skills */
function persistTracker(_t: any) {
  /* TRACK_ON off */
}
function cloneTree(t: any) {
  /* SKILLS_ON off */ return t;
}
function persistTree(_t: any) {
  /* SKILLS_ON off */
}

function safeHabitAward(H?: any) {
  return habitAward(H);
}
function safeIsGymHabit(h: any) {
  return isGymHabit(h);
}
function safeGymWord(name: string) {
  return gymWord(name);
}
function safeDayDone() {
  dayDone();
}

export function registerHabits() {
  ensureCelOverlay();
  onLoad(() => {
    upgradeXP();
  });
  onBoot(() => {
    upgradeXP();
    purgeOld();
    scrollGrids();
  });

  registerModalCheck(() => !!(S.editing || S.xpOpen || S.cel));
  registerBack(() => {
    if (S.cel) {
      S.cel = null;
      render();
      return true;
    }
    if (S.editing || S.xpOpen) {
      S.editing = null;
      S.xpOpen = false;
      renderModal();
      return true;
    }
    if (S.section === "habits" && S.screen && S.screen !== "main") {
      S.screen = S.screen === "settings" ? "main" : "settings";
      S.armed = null;
      render();
      return true;
    }
    return false;
  });

  registerHandler(() => true, (a, b, ev) => {
    const id = b.dataset.id as string | undefined;
    const v = b.dataset.v as string | undefined;

    if ((a === "close-bg" || a.endsWith("-close-bg")) && ev && ev.target !== b) return true;
    if (a !== "delete") S.armed = null;

    switch (a) {
      case "toggle": {
        const h = S.habits[id!];
        if (!h) return true;
        const days = new Set(h.days || []);
        const k = b.dataset.day!;
        if (!canTick(h, k)) {
          toast("You can't tick days in the future.");
          break;
        }
        const adding = !days.has(k);
        adding ? days.add(k) : days.delete(k);
        const nh = { ...h, days: [...days].sort() };
        const before = stats(h),
          after = stats(nh);
        const tk0 = keyOf(today()),
          wasWon = (dayResult(tk0) || ({} as any)).won;
        if (adding && k === keyOf(today())) {
          const b4 = safeHabitAward().byDay[k] || 0,
            A2 = safeHabitAward({ ...S.habits, [nh.id]: nh }),
            gain = Math.max(0, (A2.byDay[k] || 0) - b4);
          S.pop = { id, xp: gain, capped: (A2.n[k] || 0) > HAB_XP_CAP && gain < after.todayXp, rect: b.getBoundingClientRect() };
        }
        if (adding && k === tk0) {
          S.habits[nh.id] = nh;
          const nowWon = (dayResult(tk0) || ({} as any)).won;
          if (!wasWon && nowWon) S.dayWinAnim = true;
        }
        persist(nh);
        if (S.dayWinAnim) {
          playDayWin();
          toast(`Day won! +${DAY_WIN_XP} XP`);
        }
        if (adding && !before.mastered && after.mastered) celebrate(nh, before.ever);
        if (S.view === "total") scrollGrids();
        break;
      }
      case "add":
        S.editing = {
          id: null,
          name: "",
          desc: "",
          icon: "sparkles",
          color: COLORS[active().length % COLORS.length],
          gymLink: null,
          focus: true,
        };
        renderModal();
        break;
      case "edit": {
        const h = S.habits[id!];
        if (!h || h.archived) break;
        S.editing = {
          id,
          name: h.name,
          desc: h.desc || "",
          icon: h.icon,
          color: h.color,
          gymLink: safeIsGymHabit(h),
          focus: false,
        };
        renderModal();
        break;
      }
      case "pick-gymlink":
        if (S.editing) {
          S.editing.gymLink = !S.editing.gymLink;
          renderModal();
        }
        break;
      case "pick-icon":
        if (S.editing) {
          S.editing.icon = v;
          renderModal();
        }
        break;
      case "pick-color":
        if (S.editing) {
          S.editing.color = v;
          renderModal();
        }
        break;
      case "save": {
        const e = S.editing;
        if (!e) break;
        e.name = (e.name || "").trim();
        e.desc = (e.desc || "").trim();
        if (!e.name) {
          e.err = true;
          e.focus = true;
          renderModal();
          break;
        }
        if (e.id) {
          const h = S.habits[e.id];
          persist({ ...h, name: e.name, desc: e.desc, icon: e.icon, color: e.color, gymLink: !!e.gymLink, example: false });
        } else {
          const ord = (Object.values(S.habits) as any[]).reduce((m: number, h: any) => Math.max(m, h.order ?? 0), -1) + 1;
          const nid = newId();
          persist({
            id: nid,
            name: e.name,
            desc: e.desc,
            icon: e.icon,
            color: e.color,
            gymLink: e.gymLink == null ? safeGymWord(e.name) : !!e.gymLink,
            order: ord,
            archived: false,
            start: keyOf(today()),
            days: [],
          });
          toast("Added " + e.name + " to the bottom of your list.");
          S.flash = nid;
        }
        S.editing = null;
        renderModal();
        scrollGrids();
        if (S.flash) flashHabit();
        break;
      }
      case "archive": {
        const e = S.editing;
        if (!e) break;
        e.confirmArchive = true;
        renderModal();
        break;
      }
      case "archive-no":
        if (S.editing) {
          S.editing.confirmArchive = false;
          S.editing.focus = false;
          renderModal();
        }
        break;
      case "archive-yes": {
        const h = S.habits[id!];
        S.editing = null;
        renderModal();
        S.screen = "main";
        persist({ ...h, archived: true, archivedAt: new Date().toISOString() });
        scrollGrids();
        toast("Archived " + h.name + ".", { type: "unarchive", id });
        break;
      }
      case "restore": {
        const h = S.habits[id!];
        const ord = (active() as any[]).reduce((m: number, x: any) => Math.max(m, x.order ?? 0), -1) + 1;
        persist({ ...h, archived: false, order: ord });
        toast("Restored " + h.name + ".");
        break;
      }
      case "delete":
        if (S.armed === id) {
          const name = S.habits[id!].name;
          S.armed = null;
          removeHabit(id!);
          toast("Deleted " + name + ".");
        } else {
          S.armed = id;
          render();
        }
        break;
      case "undo": {
        if (S.undo?.type === "sk-unlog") {
          const u = S.undo;
          const t = S.trees[u.tree];
          if (t) {
            const c = cloneTree(t);
            const arr = u.node ? (c.nodes.find((n: any) => n.id === u.node) || {}).sessions : c.sessions;
            if (arr) {
              const i = arr.lastIndexOf(keyOf(today()));
              if (i >= 0) arr.splice(i, 1);
            }
            persistTree(c);
          }
        }
        if (S.undo?.type === "unarchive") {
          const h = S.habits[S.undo.id];
          if (h) persist({ ...h, archived: false });
        }
        if (S.undo?.type === "tr-unarchive") {
          const tr = S.trackers?.[S.undo.id];
          if (tr) persistTracker({ ...tr, archived: false, archivedAt: null });
          render();
        }
        if (S.undo?.type === "tr-undelete") {
          const tr = S.trackers?.[S.undo.id];
          if (tr) persistTracker({ ...tr, deleted: false, deletedAt: null });
          render();
        }
        if (S.undo?.type === "undelete") {
          const h = S.habits[S.undo.id];
          if (h) persist({ ...h, deleted: false, deletedAt: null });
        }
        clearToast();
        break;
      }
      case "cel-close":
        S.cel = null;
        render();
        break;
      case "close":
      case "close-bg":
        if (S.skillSheet && S.skillSheet.type === "day") {
          safeDayDone();
          break;
        }
        if (S.gymSheet && S.gymSheet.type === "picker" && S.gymReturn) {
          S.gymSheet = S.gymReturn;
          S.gymReturn = null;
          renderModal();
          break;
        }
        S.gymSheet = null;
        S.editing = null;
        S.xpOpen = false;
        S.skillSheet = null;
        S.skArmed = null;
        S.sessArmed = null;
        renderModal();
        break;
      case "dw-view":
        S.dwView = v;
        S.dwMonOff = 0;
        try {
          localStorage.setItem("upliftxp-dwview", v!);
        } catch {}
        render();
        break;
      case "dw-prev":
        S.dwMonOff = (S.dwMonOff || 0) - 1;
        render();
        break;
      case "dw-next":
        S.dwMonOff = Math.min(0, (S.dwMonOff || 0) + 1);
        render();
        break;
      case "view":
        S.view = v;
        try {
          localStorage.setItem("upliftxp-view", v!);
        } catch {}
        render();
        scrollGrids();
        break;
      case "prev":
        S.view === "week" ? S.weekOff-- : S.monthOff--;
        render();
        break;
      case "next":
        S.view === "week" ? (S.weekOff = Math.min(0, S.weekOff + 1)) : (S.monthOff = Math.min(0, S.monthOff + 1));
        render();
        break;
      case "screen":
        S.screen = v;
        S.armed = null;
        render();
        if (v === "main") scrollGrids();
        break;
      case "soft-delete": {
        const h = S.habits[id!];
        persist({ ...h, deleted: true, deletedAt: new Date().toISOString() });
        toast(h.name + " moved to Recently deleted.", { type: "undelete", id });
        break;
      }
      case "undelete": {
        const h = S.habits[id!];
        const ord = (active() as any[]).reduce((m: number, x: any) => Math.max(m, x.order ?? 0), -1) + 1;
        persist({ ...h, deleted: false, deletedAt: null, archived: false, order: ord });
        toast("Restored " + h.name + " to your habits.");
        break;
      }
      case "up":
      case "down": {
        const ids = active().map((h: any) => h.id);
        const i = ids.indexOf(id!);
        const j = a === "up" ? i - 1 : i + 1;
        if (j < 0 || j >= ids.length) break;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        orderAll(ids);
        break;
      }
      case "clear-examples":
        Object.values(S.habits)
          .filter((h: any) => h.example)
          .forEach((h: any) => removeHabit(h.id));
        toast("Examples cleared. Add your own habits to get started.");
        break;
      case "xp":
        S.xpOpen = { ...S.settings };
        renderModal();
        break;
      case "xp-reset":
        S.xpOpen = { ...DEFAULTS };
        renderModal();
        break;
      case "xp-save": {
        const x = S.xpOpen;
        if (!x) break;
        ["start", "cap", "days", "floor"].forEach((k) => {
          x[k] = clampRule(k, x[k]);
        });
        x.floor = Math.min(x.floor, x.days);
        S.settings = { ...x };
        S.xpOpen = false;
        renderModal();
        persistSettings();
        toast("Rules saved. Progress and XP have been recalculated.");
        break;
      }
      default:
        return false;
    }
    return true;
  });
}

/* Btn type kept for signature parity with handlers */
void (null as unknown as Btn);
