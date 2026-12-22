import AsyncStorage from "@react-native-async-storage/async-storage";
import { S, render } from "./state";
import { hydrateKV, localStorage } from "./kv";
import { toast } from "./toast";
import { currentUserId, supabaseConfigured } from "./supabase";
import { ensureFriendCode, loadSnapshot, saveSnapshot } from "./db";
import { getSessionUser, rememberMeOn, signOut } from "./auth";

export const LS = "upliftxp-habits-v1";

/**
 * Where saved data goes. Today: one JSON snapshot on the device (same shape as the prototype's localStorage).
 * The Supabase phase swaps this object for one that writes per-entity rows; every persistX() already funnels here.
 */
export interface Backend {
  load(): Promise<any | null>;
  saveAll(snapshot: any): Promise<void>;
}

const deviceBackend: Backend = {
  async load() {
    const raw = await AsyncStorage.getItem(LS);
    return raw ? JSON.parse(raw) : null;
  },
  async saveAll(snapshot) {
    await AsyncStorage.setItem(LS, JSON.stringify(snapshot));
  },
};
const cloudBackend: Backend = {
  async load() {
    const uid = await currentUserId();
    if (!uid) return null;
    return loadSnapshot(uid);
  },
  async saveAll(snap) {
    const uid = await currentUserId();
    if (!uid) return;
    const saved = await saveSnapshot(uid, snap);
    await deviceBackend.saveAll(saved);
  },
};
let backend: Backend = deviceBackend;
export const setBackend = (b: Backend) => {
  backend = b;
};

function applySnapshot(raw: any) {
  if (!raw) return;
  S.habits = raw.habits || {};
  S.settings = { ...S.settings, ...(raw.settings || {}) };
  S.trees = raw.trees || {};
  if (raw.gym) Object.assign(S.gym, raw.gym);
  if (raw.grit) S.grit = { ...S.grit, ...raw.grit };
  if (Array.isArray(raw.todos)) S.todos = raw.todos;
  if (Array.isArray(raw.todoHist)) S.todoHist = raw.todoHist;
  if (raw.days && typeof raw.days === "object") S.days = raw.days;
  if (raw.challenges && typeof raw.challenges === "object") S.challenges = raw.challenges;
  if (raw.cardio && typeof raw.cardio === "object") S.cardio = raw.cardio;
  if (raw.focus && typeof raw.focus === "object") S.focus = raw.focus;
  if (raw.journal && Array.isArray(raw.journal.entries)) S.journal = raw.journal;
  if (raw.trackers) S.trackers = raw.trackers;
  if (raw.food) S.food = raw.food;
  if (raw.crafts) S.crafts = raw.crafts;
  if (raw.profile) S.profile = { ...S.profile, ...raw.profile };
  S.identity = raw.identity || "";
  loadHooks.forEach((f) => {
    try {
      f(raw);
    } catch (e) {
      console.warn(e);
    }
  });
}

function resetUserState() {
  S.days = {};
  S.challenges = {};
  S.cardio = { steps: {}, runs: {} };
  S.focus = { sessions: {} };
  S.todos = [];
  S.todoHist = [];
  S.journal = { entries: [] };
  S.trackers = {};
  S.grit = { claims: [], spent: 0, owned: [], skin: "" };
  S.gym = { workouts: {}, templates: {}, active: null, screen: "home", bw: [], plan: { dates: {}, weekly: {} } };
  S.habits = {};
  S.trees = {};
  S.identity = "";
  S.profile = { name: "You", color: "#D85A30" };
  S.settings = { start: 10, cap: 15, days: 66, floor: 55 };
  S.food = undefined;
  S.crafts = undefined;
}

async function attachFriendCode() {
  const uid = await currentUserId();
  if (!uid || S.mode !== "db") return;
  try {
    const code = await ensureFriendCode(uid, S.profile?.name);
    if (code && S.profile?.frCode !== code) {
      S.profile = { ...S.profile, frCode: code };
      saveLocal();
    }
  } catch (e) {
    console.warn(e);
  }
}

/** After auth: load this account from the database. Never copy leftover phone data onto a new account. */
export async function syncAfterAuth(opts?: { fresh?: boolean }) {
  const uid = await currentUserId();
  if (!uid) return;
  setBackend(cloudBackend);
  S.mode = "db";
  if (opts?.fresh) {
    resetUserState();
    await saveSnapshot(uid, snapshot());
    applySnapshot(await loadSnapshot(uid));
  } else {
    applySnapshot(await loadSnapshot(uid));
  }
  await attachFriendCode();
  S.loaded = true;
  render();
}

/** Sign out, clear in-memory user data, and return to the auth gate. */
export async function logoutAccount() {
  clearTimeout(saveT);
  try {
    const uid = await currentUserId();
    if (uid && S.mode === "db") await saveSnapshot(uid, snapshot());
  } catch (e) {
    console.warn(e);
  }
  await signOut();
  resetUserState();
  setBackend(deviceBackend);
  S.mode = "auth";
  S.skillSheet = null;
  S.gymSheet = null;
  S.ob = null;
  S.section = "home";
  S.loaded = true;
  render();
}

let saveT: any = null;

const queues: Record<string, Promise<any>> = {};
export function queue(id: string, fn: () => Promise<any> | any) {
  queues[id] = (queues[id] || Promise.resolve()).then(fn).catch(() => {
    toast("Couldn't save that change. Check your connection and try again.");
  });
}

export function snapshot() {
  return {
    habits: S.habits,
    settings: S.settings,
    trees: S.trees,
    identity: S.identity,
    profile: S.profile,
    gym: { workouts: S.gym.workouts, templates: S.gym.templates, active: S.gym.active, bw: S.gym.bw, plan: S.gym.plan },
    grit: S.grit,
    todos: S.todos,
    todoHist: S.todoHist,
    days: S.days,
    challenges: S.challenges,
    cardio: S.cardio,
    focus: S.focus,
    journal: S.journal,
    trackers: S.trackers,
    food: S.food,
    crafts: S.crafts,
  };
}

/** Save everything. Debounced so a burst of edits writes once. */
export function saveLocal() {
  clearTimeout(saveT);
  saveT = setTimeout(() => queue("all", () => backend.saveAll(JSON.parse(JSON.stringify(snapshot())))), 250);
}

export function newId() {
  const c: any = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/* Hooks other modules register to run once data has loaded (purge old deleted habits, upgrade rules, etc.). */
const bootHooks: Array<() => void> = [];
export const onBoot = (f: () => void) => {
  bootHooks.push(f);
};
const loadHooks: Array<(raw: any) => void> = [];
/** Run while applying saved data, before the first render with data. */
export const onLoad = (f: (raw: any) => void) => {
  loadHooks.push(f);
};

export async function boot() {
  await hydrateKV();
  try {
    S.hideTips = localStorage.getItem("upliftxp-tips") === "1";
    S.idHidden = localStorage.getItem("upliftxp-idhidden") === "1";
    S.skLayout = localStorage.getItem("upliftxp-sklayout") === "list" ? "list" : "map";
    const v = localStorage.getItem("upliftxp-view");
    if (v && ["total", "week", "month"].includes(v)) S.view = v;
  } catch {}
  try {
    if (supabaseConfigured) {
      const user = await getSessionUser();
      if (user && !rememberMeOn()) {
        await signOut();
        S.mode = "auth";
      } else if (user) {
        setBackend(cloudBackend);
        S.mode = "db";
        const raw = await cloudBackend.load();
        applySnapshot(raw);
        await attachFriendCode();
      } else {
        S.mode = "auth";
      }
    } else {
      S.mode = "local";
      const raw = await backend.load();
      applySnapshot(raw);
    }
  } catch (e) {
    console.warn(e);
  }
  S.loaded = true;
  S.skLoaded = true;
  render();
  bootHooks.forEach((f) => {
    try {
      f();
    } catch (e) {
      console.warn(e);
    }
  });
}
