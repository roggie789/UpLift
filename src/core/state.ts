import { useSyncExternalStore } from "react";

/**
 * The whole app state lives on one mutable object, exactly like the prototype's `S`.
 * Mutate it, then call `render()` to repaint. Screens read it during render via `useApp()`.
 */
export type AppState = { [key: string]: any };

export const S: AppState = {
  days: {},
  challenges: {},
  cardio: { steps: {}, runs: {} },
  focus: { sessions: {} },
  todos: [],
  todoHist: [],
  journal: { entries: [] },
  trackers: {},
  trSheet: null,
  trScreen: null,
  grit: { claims: [], spent: 0, owned: [], skin: "" },
  homeAnim: true,
  gym: { workouts: {}, templates: {}, active: null, screen: "home", bw: [], plan: { dates: {}, weekly: {} } },
  gymSheet: null,
  hideTips: false,
  profile: { name: "You", color: "#D85A30" },
  idHidden: false,
  spEnter: true,
  skLayout: "map",
  path: [],
  section: "home",
  trees: {},
  identity: "",
  treeOpen: null,
  collapsed: {},
  skillSheet: null,
  skArmed: null,
  skLoaded: false,
  habits: {},
  settings: { start: 10, cap: 15, days: 66, floor: 55 },
  view: "total",
  tab: "active",
  screen: "main",
  weekOff: 0,
  monthOff: 0,
  mode: "loading",
  editing: null,
  xpOpen: false,
  armed: null,
  pop: null,
  food: undefined,
  crafts: undefined,
  /* Keys assigned dynamically by handlers — declare up front so a worklet
     that accidentally captures `S` can't leave the object sealed against new props. */
  craftOpen: null,
  buyArmed: null,
  dayWinAnim: false,
  flashAnim: null,
  homeEdit: null,
  previewSkin: null,
  pvBg: null,
  pvY: 0,
  ob: null,
  tour: null,
  gDone: null,
  gExWin: null,
  gStrFull: null,
  gSetWin: null,
  gPeek: null,
  dwView: null,
  tdNew: "",
  frDraft: "",
};

export const G = () => S.gym;

let version = 0;
let scheduled = false;
const subs = new Set<() => void>();

/** Repaint everything that reads `S`. Batched to one notify per tick. */
export function render() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    version++;
    subs.forEach((f) => f());
  });
}
/** Sheets are part of the same tree in React Native, so this is the same as `render()`. */
export const renderModal = render;

export function subscribe(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

/** Re-render this component whenever `render()` is called. Returns a version number. */
export function useApp() {
  return useSyncExternalStore(subscribe, () => version);
}

/* Feature switches carried over from the prototype. Data for switched-off features is kept. */
export const SKILLS_ON = false;
export const TRACK_ON = false;
export const FOOD_ON = false;
export const CRAFT_ON = false;
