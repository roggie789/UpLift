export type Habit = {
  id: string;
  name: string;
  desc: string;
  icon: string;
  color: string;
  order: number;
  start: string; // YYYY-MM-DD the habit was created
  days: string[]; // days ticked
  archived?: boolean;
  archivedAt?: string;
  deleted?: boolean;
  deletedAt?: string;
};

/** Mastery + XP rules for habits (tunable in the Rules sheet). */
export type HabitRules = { start: number; cap: number; days: number; floor: number };

export type SkillNode = { id: string; name: string; parent: string | null; order: number; sessions: string[] };
export type Tree = {
  id: string;
  name: string;
  icon: string;
  color: string;
  order: number;
  created: string;
  sessions: string[]; // sessions logged on the skill itself (before it had branches)
  nodes: SkillNode[];
};
export type Profile = { name: string; color: string };

export type SetRow = { kg: number | ''; reps: number | ''; done: boolean; auto?: boolean };
export type TargetSet = { kg: number | ''; reps: number | '' };
export type WExercise = { name: string; mult: number; sets: SetRow[]; tpl?: TargetSet[] };
export type PR = { name: string; label: string };
export type Workout = {
  id: string;
  name: string;
  start: string; // ISO
  end?: string; // ISO
  exercises: WExercise[];
  xp?: number;
  sets?: number;
  volume?: number;
  mult?: number;
  prs?: PR[];
  tplId?: string;
  color?: string;
};
export type Template = { id: string; name: string; color?: string; exercises: { name: string; sets: TargetSet[] }[] };
export type Plan = { dates: Record<string, string | null>; weekly: Record<string, { id: string; from: string }> };
export type BodyweightEntry = { d: string; kg: number };
export type Grit = { claims: string[]; spent: number; owned: string[]; skin: string };
