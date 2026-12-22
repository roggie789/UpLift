/**
 * Snapshot ↔ Supabase tables.
 * App state stays the in-memory `S` blob; this module is the only DB translator.
 */
import { supabase } from "./supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function newId() {
  const c: any = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function uid(id: any, map: Record<string, string>) {
  const s = String(id || "");
  if (UUID.test(s)) return s;
  if (!map[s]) map[s] = newId();
  return map[s];
}

function throwIf(error: any) {
  if (error) throw new Error(error.message || String(error));
}

async function upsert(table: string, rows: any[], onConflict?: string) {
  if (!rows.length) return;
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const q = supabase.from(table).upsert(chunk, onConflict ? { onConflict } : undefined);
    const { error } = await q;
    throwIf(error);
  }
}

async function delIn(table: string, col: string, ids: string[]) {
  if (!ids.length) return;
  const { error } = await supabase.from(table).delete().in(col, ids);
  throwIf(error);
}

async function all(table: string, userCol = "user_id", uid?: string) {
  let q = supabase.from(table).select("*");
  if (uid && userCol) q = q.eq(userCol, uid);
  const { data, error } = await q;
  throwIf(error);
  return data || [];
}

/** Rewrite non-uuid app ids so they can live in uuid columns. Mutates snapshot. */
export function ensureSnapshotIds(snap: any) {
  const map: Record<string, string> = {};
  const habits: any = {};
  Object.values(snap.habits || {}).forEach((h: any) => {
    const id = uid(h.id, map);
    habits[id] = { ...h, id };
  });
  snap.habits = habits;

  const workouts: any = {};
  Object.values(snap.gym?.workouts || {}).forEach((w: any) => {
    const id = uid(w.id, map);
    workouts[id] = { ...w, id, tplId: w.tplId ? uid(w.tplId, map) : w.tplId };
  });
  const templates: any = {};
  Object.values(snap.gym?.templates || {}).forEach((t: any) => {
    const id = uid(t.id, map);
    templates[id] = { ...t, id };
  });
  let active = snap.gym?.active || null;
  if (active) active = { ...active, id: uid(active.id, map), tplId: active.tplId ? uid(active.tplId, map) : active.tplId };
  snap.gym = { ...(snap.gym || {}), workouts, templates, active };

  snap.todos = (snap.todos || []).map((t: any) => ({ ...t, id: uid(t.id, map) }));
  snap.todoHist = (snap.todoHist || []).map((t: any) => ({ ...t, id: uid(t.id, map) }));
  if (snap.journal?.entries) {
    snap.journal = {
      entries: snap.journal.entries.map((e: any) => ({ ...e, id: uid(e.id, map) })),
    };
  }
  const challenges: any = {};
  Object.values(snap.challenges || {}).forEach((c: any) => {
    const id = uid(c.id, map);
    challenges[id] = { ...c, id };
  });
  snap.challenges = challenges;

  const days: any = {};
  Object.entries(snap.days || {}).forEach(([k, r]: any) => {
    days[k] = {
      ...r,
      rem: (r.rem || []).map((x: any) => ({ ...x, id: uid(x.id, map) })),
    };
  });
  snap.days = days;

  const runs: any = {};
  Object.values(snap.cardio?.runs || {}).forEach((r: any) => {
    const id = uid(r.id, map);
    runs[id] = { ...r, id };
  });
  snap.cardio = { steps: snap.cardio?.steps || {}, runs };

  const sessions: any = {};
  Object.values(snap.focus?.sessions || {}).forEach((s: any) => {
    const id = uid(s.id, map);
    sessions[id] = { ...s, id };
  });
  snap.focus = { ...(snap.focus || {}), sessions };

  const trees: any = {};
  Object.values(snap.trees || {}).forEach((t: any) => {
    const id = uid(t.id, map);
    trees[id] = { ...t, id };
  });
  snap.trees = trees;

  const trackers: any = {};
  Object.values(snap.trackers || {}).forEach((t: any) => {
    const id = uid(t.id, map);
    trackers[id] = { ...t, id };
  });
  snap.trackers = trackers;
  return snap;
}

export function friendPrefix(name?: string) {
  const n = ((name && name !== "You" ? name : "PLAYER") as string).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6) || "PLAYER";
  return n;
}

function friendSuffix() {
  return String(1000 + Math.floor(Math.random() * 9000));
}

function suffixOf(code?: string) {
  const s = String(code || "").split("#")[1] || "";
  return /^\d{4}$/.test(s) ? s : "";
}

/** Keep one unique friend code per user. Same names are allowed; the full code is not. */
export async function ensureFriendCode(userId: string, name?: string) {
  const prefix = friendPrefix(name);
  const { data, error } = await supabase.from("friend_codes").select("code").eq("user_id", userId).maybeSingle();
  throwIf(error);
  if (data?.code) {
    const old = String(data.code);
    const suf = suffixOf(old);
    const next = suf ? `${prefix}#${suf}` : old;
    if (next === old) return old;
    const upd = await supabase.from("friend_codes").update({ code: next }).eq("user_id", userId);
    if (!upd.error) return next;
    return old;
  }
  for (let i = 0; i < 24; i++) {
    const code = `${prefix}#${friendSuffix()}`;
    const ins = await supabase.from("friend_codes").insert({ user_id: userId, code });
    if (!ins.error) return code;
    const again = await supabase.from("friend_codes").select("code").eq("user_id", userId).maybeSingle();
    if (again.data?.code) return String(again.data.code);
  }
  throw new Error("Couldn't assign a unique friend code");
}

function prefsFromProfile(profile: any, identity: string, gymPlan: any) {
  const p = { ...(profile || {}) };
  const prefs = { ...p };
  delete prefs.name;
  delete prefs.color;
  delete prefs.sex;
  delete prefs.units;
  delete prefs.onboarded;
  prefs.gymPlan = gymPlan || { dates: {}, weekly: {} };
  return {
    display_name: p.name || "You",
    color: p.color || "#D85A30",
    sex: p.sex === "female" ? "female" : "male",
    units: p.units === "lb" ? "lb" : "kg",
    identity: identity || "",
    onboarded: !!p.onboarded,
    prefs,
    updated_at: new Date().toISOString(),
  };
}

export async function loadSnapshot(userId: string) {
  const { data: profile, error: pErr } = await supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle();
  throwIf(pErr);
  const { data: settings, error: sErr } = await supabase.from("habit_settings").select("*").eq("user_id", userId).maybeSingle();
  throwIf(sErr);

  const habitsRows = await all("habits", "user_id", userId);
  const habitIds = habitsRows.map((h: any) => h.id);
  let checks: any[] = [];
  if (habitIds.length) {
    const { data, error } = await supabase.from("habit_checks").select("*").in("habit_id", habitIds);
    throwIf(error);
    checks = data || [];
  }
  const habits: any = {};
  habitsRows.forEach((h: any) => {
    habits[h.id] = {
      id: h.id,
      name: h.name,
      desc: h.description || "",
      icon: h.icon,
      color: h.color,
      order: h.sort_order,
      start: h.start_date,
      archived: !!h.archived,
      deleted: !!h.deleted,
      archivedAt: h.archived_at,
      deletedAt: h.deleted_at,
      gymLink: !!h.gym_link,
      example: !!h.example,
      days: checks.filter((c) => c.habit_id === h.id).map((c) => c.day),
    };
  });

  const templatesRows = await all("workout_templates", "user_id", userId);
  const tplIds = templatesRows.map((t: any) => t.id);
  let tplEx: any[] = [];
  let tplSets: any[] = [];
  if (tplIds.length) {
    const a = await supabase.from("template_exercises").select("*").in("template_id", tplIds);
    throwIf(a.error);
    tplEx = a.data || [];
    const exIds = tplEx.map((e) => e.id);
    if (exIds.length) {
      const b = await supabase.from("template_sets").select("*").in("template_exercise_id", exIds);
      throwIf(b.error);
      tplSets = b.data || [];
    }
  }
  const templates: any = {};
  templatesRows.forEach((t: any) => {
    const exs = tplEx.filter((e) => e.template_id === t.id).sort((a, b) => a.idx - b.idx);
    templates[t.id] = {
      id: t.id,
      name: t.name,
      color: t.color,
      exercises: exs.map((e) => ({
        name: e.name,
        sets: tplSets
          .filter((s) => s.template_exercise_id === e.id)
          .sort((a, b) => a.set_index - b.set_index)
          .map((s) => ({ kg: s.kg ?? "", reps: s.reps ?? "" })),
      })),
    };
  });

  const workoutRows = await all("workouts", "user_id", userId);
  const wIds = workoutRows.map((w: any) => w.id);
  let wEx: any[] = [];
  let wSets: any[] = [];
  let wPrs: any[] = [];
  if (wIds.length) {
    const a = await supabase.from("workout_exercises").select("*").in("workout_id", wIds);
    throwIf(a.error);
    wEx = a.data || [];
    const exIds = wEx.map((e) => e.id);
    if (exIds.length) {
      const b = await supabase.from("workout_sets").select("*").in("exercise_id", exIds);
      throwIf(b.error);
      wSets = b.data || [];
    }
    const c = await supabase.from("workout_prs").select("*").in("workout_id", wIds);
    throwIf(c.error);
    wPrs = c.data || [];
  }
  const workouts: any = {};
  let active: any = null;
  const hydrateWorkout = (w: any) => {
    const exs = wEx.filter((e) => e.workout_id === w.id).sort((a, b) => a.idx - b.idx);
    return {
      id: w.id,
      name: w.name,
      start: w.started_at,
      end: w.ended_at,
      xp: w.xp,
      xs: w.xs,
      sets: w.sets_count,
      volume: w.volume_kg,
      mult: w.mult,
      tplId: w.template_id,
      color: w.color,
      prs: wPrs.filter((p) => p.workout_id === w.id).map((p) => ({ name: p.exercise_name, label: p.label, real: p.is_real })),
      exercises: exs.map((e, idx) => {
        const T = w.template_id && templates[w.template_id];
        const te = T && ((T.exercises || [])[idx] && (T.exercises || [])[idx].name === e.name ? T.exercises[idx] : (T.exercises || []).find((y: any) => y.name === e.name));
        return {
          name: e.name,
          mult: e.mult,
          fin: !!e.finished,
          ...(te ? { tpl: te.sets } : {}),
          sets: wSets
            .filter((s) => s.exercise_id === e.id)
            .sort((a, b) => a.set_index - b.set_index)
            .map((s) => ({
              kg: s.kg ?? "",
              reps: s.reps ?? "",
              km: s.km ?? "",
              min: s.minutes ?? "",
              sec: s.sec ?? "",
              done: !!s.done,
              _xp: s.xp_snapshot,
              _fat: s.fat,
            })),
        };
      }),
    };
  };
  workoutRows.forEach((w: any) => {
    const obj = hydrateWorkout(w);
    if (w.status === "active") active = obj;
    else workouts[w.id] = obj;
  });

  const bw = (await all("bodyweight_logs", "user_id", userId)).map((r: any) => ({ d: r.day, kg: +r.kg }));
  const prefs = profile?.prefs || {};
  const plan = prefs.gymPlan || { dates: {}, weekly: {} };

  const todos = (await all("todos", "user_id", userId))
    .sort((a: any, b: any) => a.sort_order - b.sort_order)
    .map((t: any) => ({ id: t.id, text: t.text, done: !!t.done, doneAt: t.done_at }));
  const todoHist = (await all("todo_history", "user_id", userId)).map((t: any) => ({ id: t.id, text: t.text, doneAt: t.done_at }));
  const journal = {
    entries: (await all("journal_entries", "user_id", userId)).map((e: any) => ({
      id: e.id,
      date: e.day,
      title: e.title,
      text: e.body,
      mood: e.mood,
      at: e.created_at,
      parts: e.parts || [],
    })),
  };

  const notes = await all("day_notes", "user_id", userId);
  const rems = await all("day_reminders", "user_id", userId);
  const days: any = {};
  notes.forEach((n: any) => {
    days[n.day] = { note: n.note || "", rem: [] };
  });
  rems.forEach((r: any) => {
    if (!days[r.day]) days[r.day] = { note: "", rem: [] };
    days[r.day].rem.push({ id: r.id, text: r.text, time: r.time_hm || "", done: !!r.done });
  });

  const chRows = await all("challenges", "user_id", userId);
  const chIds = chRows.map((c: any) => c.id);
  let chLogs: any[] = [];
  if (chIds.length) {
    const { data, error } = await supabase.from("challenge_logs").select("*").in("challenge_id", chIds);
    throwIf(error);
    chLogs = data || [];
  }
  const challenges: any = {};
  chRows.forEach((c: any) => {
    const log: any = {};
    chLogs.filter((l) => l.challenge_id === c.id).forEach((l) => {
      log[l.day] = +l.value;
    });
    challenges[c.id] = {
      id: c.id,
      name: c.name,
      icon: c.icon,
      type: c.type,
      target: +c.target,
      unit: c.unit,
      days: c.duration_days,
      start: c.start_date,
      created: c.created_at,
      log,
    };
  });

  const steps: any = {};
  (await all("cardio_steps", "user_id", userId)).forEach((r: any) => {
    steps[r.day] = r.steps;
  });
  const runs: any = {};
  (await all("cardio_runs", "user_id", userId)).forEach((r: any) => {
    runs[r.id] = { id: r.id, date: r.day, km: +r.km, sec: r.duration_sec, note: r.note || "" };
  });

  const sessions: any = {};
  (await all("focus_sessions", "user_id", userId)).forEach((s: any) => {
    sessions[s.id] = { id: s.id, start: s.started_at, end: s.ended_at, sec: s.sec, note: s.note || "" };
  });

  const { data: wallet } = await supabase.from("grit_wallets").select("*").eq("user_id", userId).maybeSingle();
  const claims = (await all("grit_claims", "user_id", userId)).map((c: any) => c.day);
  const owned = (await all("grit_owned_skins", "user_id", userId)).map((c: any) => c.skin_id);

  const trees: any = {};
  (await all("skill_trees", "user_id", userId)).forEach((t: any) => {
    trees[t.id] = { id: t.id, name: t.name, icon: t.icon, color: t.color, ...(t.data || {}) };
  });
  const trackers: any = {};
  (await all("trackers", "user_id", userId)).forEach((t: any) => {
    trackers[t.id] = { id: t.id, name: t.name, unit: t.unit, target: t.target, archived: t.archived, deleted: t.deleted, ...(t.data || {}) };
  });

  const foodLogs = await all("food_log_entries", "user_id", userId);
  const food: any = { log: {}, custom: {}, meals: {}, recent: [], water: {} };
  foodLogs.forEach((e: any) => {
    (food.log[e.day] = food.log[e.day] || []).push({ id: e.id, meal: e.meal, key: e.food_key, name: e.name, amt: e.amount, unit: e.unit, kcal: e.kcal, p: e.protein, c: e.carbs, f: e.fat, ...(e.payload || {}) });
  });
  (await all("food_custom_items", "user_id", userId)).forEach((e: any) => {
    food.custom[e.id] = { name: e.name, serving: e.serving, kcal: e.kcal, p: e.protein, c: e.carbs, f: e.fat, items: e.items };
  });
  (await all("food_saved_meals", "user_id", userId)).forEach((e: any) => {
    food.meals[e.id] = { name: e.name, items: e.items };
  });
  (await all("food_water_logs", "user_id", userId)).forEach((e: any) => {
    (food.water[e.day] = food.water[e.day] || []).push(e.ml);
  });
  food.recent = (await all("food_recent", "user_id", userId)).sort((a: any, b: any) => a.sort_order - b.sort_order).map((e: any) => e.food_key);
  const { data: foodProf } = await supabase.from("food_profile").select("*").eq("user_id", userId).maybeSingle();
  if (foodProf) food.prof = foodProf;

  const crafts: any = { skills: {}, sessions: {} };
  (await all("craft_skills", "user_id", userId)).forEach((s: any) => {
    crafts.skills[s.id] = { id: s.id, name: s.name, icon: s.icon, status: s.status, desc: s.description, created: s.created_at };
  });
  (await all("craft_sessions", "user_id", userId)).forEach((s: any) => {
    crafts.sessions[s.id] = { id: s.id, skill: s.skill_id, start: s.started_at, end: s.ended_at, sec: s.sec, mode: s.mode, note: s.note };
  });

  const { data: friendRow } = await supabase.from("friend_codes").select("code").eq("user_id", userId).maybeSingle();
  const profileOut = {
    ...(prefs || {}),
    name: profile?.display_name || "You",
    color: profile?.color || "#D85A30",
    sex: profile?.sex || "male",
    units: profile?.units || "kg",
    onboarded: !!profile?.onboarded,
    frCode: friendRow?.code || prefs.frCode || "",
  };
  delete profileOut.gymPlan;

  /* Empty skin means "follow the device". Cloud defaults used to write Light over that. */
  const savedSkin = wallet?.skin || "";
  const skinChosen = !!(prefs && prefs.skinChosen) || (!!savedSkin && savedSkin !== "default");
  const skin = skinChosen ? savedSkin : "";

  return {
    habits,
    settings: settings
      ? { start: settings.start_xp, cap: settings.cap_xp, days: settings.mastery_days, floor: settings.floor_pct }
      : undefined,
    trees,
    identity: profile?.identity || "",
    profile: profileOut,
    gym: { workouts, templates, active, bw, plan },
    grit: {
      claims,
      spent: wallet?.spent || 0,
      owned,
      skin,
      bg: wallet?.bg || null,
      bgBy: wallet?.bg_by || {},
    },
    todos,
    todoHist,
    days,
    challenges,
    cardio: { steps, runs },
    focus: { sessions },
    journal,
    trackers,
    food,
    crafts,
  };
}

export async function saveSnapshot(userId: string, raw: any) {
  const snap = ensureSnapshotIds(JSON.parse(JSON.stringify(raw)));
  if (snap.grit?.skin) snap.profile = { ...(snap.profile || {}), skinChosen: true };

  const frCode = await ensureFriendCode(userId, snap.profile?.name);
  snap.profile = { ...(snap.profile || {}), frCode };
  const profileRow = { user_id: userId, ...prefsFromProfile(snap.profile, snap.identity, snap.gym?.plan) };
  throwIf((await supabase.from("profiles").upsert(profileRow)).error);

  const st = snap.settings || {};
  throwIf(
    (
      await supabase.from("habit_settings").upsert({
        user_id: userId,
        start_xp: st.start ?? 10,
        cap_xp: st.cap ?? 15,
        mastery_days: st.days ?? 66,
        floor_pct: st.floor ?? 55,
      })
    ).error,
  );

  const habitRows = Object.values(snap.habits || {}).map((h: any) => ({
    id: h.id,
    user_id: userId,
    name: h.name || "Habit",
    description: h.desc || "",
    icon: h.icon || "sparkles",
    color: h.color || "#D85A30",
    sort_order: h.order ?? 0,
    start_date: h.start || new Date().toISOString().slice(0, 10),
    archived: !!h.archived,
    deleted: !!h.deleted,
    archived_at: h.archivedAt || null,
    deleted_at: h.deletedAt || null,
    gym_link: !!h.gymLink,
    example: !!h.example,
  }));
  const existingHabits = await all("habits", "user_id", userId);
  const keepH = new Set(habitRows.map((h) => h.id));
  const dropH = existingHabits.map((h: any) => h.id).filter((id: string) => !keepH.has(id));
  if (dropH.length) {
    await delIn("habit_checks", "habit_id", dropH);
    await delIn("habits", "id", dropH);
  }
  await upsert("habits", habitRows);
  if (habitRows.length) {
    await delIn(
      "habit_checks",
      "habit_id",
      habitRows.map((h) => h.id),
    );
    const checks: any[] = [];
    Object.values(snap.habits || {}).forEach((h: any) => {
      (h.days || []).forEach((day: string) => checks.push({ habit_id: h.id, day }));
    });
    await upsert("habit_checks", checks, "habit_id,day");
  }

  const tplRows = Object.values(snap.gym?.templates || {}).map((t: any) => ({
    id: t.id,
    user_id: userId,
    name: t.name || "Template",
    color: t.color || null,
  }));
  const existingTpl = await all("workout_templates", "user_id", userId);
  const dropT = existingTpl.map((t: any) => t.id).filter((id: string) => !tplRows.some((t) => t.id === id));
  if (dropT.length) await delIn("workout_templates", "id", dropT);
  await upsert("workout_templates", tplRows);
  if (tplRows.length) {
    const oldEx = await supabase.from("template_exercises").select("id").in(
      "template_id",
      tplRows.map((t) => t.id),
    );
    throwIf(oldEx.error);
    const oldExIds = (oldEx.data || []).map((e: any) => e.id);
    if (oldExIds.length) await delIn("template_sets", "template_exercise_id", oldExIds);
    await delIn(
      "template_exercises",
      "template_id",
      tplRows.map((t) => t.id),
    );
    const exRows: any[] = [];
    const setRows: any[] = [];
    Object.values(snap.gym?.templates || {}).forEach((t: any) => {
      (t.exercises || []).forEach((ex: any, idx: number) => {
        const eid = newId();
        exRows.push({ id: eid, template_id: t.id, idx, name: ex.name });
        (ex.sets || []).forEach((s: any, set_index: number) => {
          setRows.push({ id: newId(), template_exercise_id: eid, set_index, kg: s.kg === "" ? null : s.kg, reps: s.reps === "" ? null : s.reps });
        });
      });
    });
    await upsert("template_exercises", exRows);
    await upsert("template_sets", setRows);
  }

  const doneW = Object.values(snap.gym?.workouts || {});
  const active = snap.gym?.active;
  const workoutRows = [
    ...doneW.map((w: any) => ({ w, status: "done" })),
    ...(active ? [{ w: active, status: "active" }] : []),
  ].map(({ w, status }: any) => ({
    id: w.id,
    user_id: userId,
    name: w.name || "Workout",
    status,
    started_at: w.start || new Date().toISOString(),
    ended_at: w.end || null,
    xp: w.xp || 0,
    xs: w.xs || 1,
    sets_count: w.sets || 0,
    volume_kg: w.volume || 0,
    mult: w.mult || 1,
    template_id: w.tplId && UUID.test(String(w.tplId)) ? w.tplId : null,
    color: w.color || null,
  }));
  const existingW = await all("workouts", "user_id", userId);
  const keepW = new Set(workoutRows.map((w) => w.id));
  const dropW = existingW.map((w: any) => w.id).filter((id: string) => !keepW.has(id));
  if (dropW.length) await delIn("workouts", "id", dropW);
  await upsert("workouts", workoutRows);
  if (workoutRows.length) {
    const ids = workoutRows.map((w) => w.id);
    const oldEx = await supabase.from("workout_exercises").select("id").in("workout_id", ids);
    throwIf(oldEx.error);
    const oldExIds = (oldEx.data || []).map((e: any) => e.id);
    if (oldExIds.length) await delIn("workout_sets", "exercise_id", oldExIds);
    await delIn("workout_exercises", "workout_id", ids);
    await delIn("workout_prs", "workout_id", ids);
    const exRows: any[] = [];
    const setRows: any[] = [];
    const prRows: any[] = [];
    [...doneW, ...(active ? [active] : [])].forEach((w: any) => {
      (w.exercises || []).forEach((ex: any, idx: number) => {
        const eid = newId();
        exRows.push({ id: eid, workout_id: w.id, idx, name: ex.name, mult: ex.mult ?? 1, finished: !!ex.fin });
        (ex.sets || [])
          .filter((s: any) => !(s && s.auto && !s.done && (s.kg === "" || s.kg == null) && (s.reps === "" || s.reps == null) && !s.min && !s.km && !s.sec))
          .forEach((s: any, set_index: number) => {
          setRows.push({
            id: newId(),
            exercise_id: eid,
            set_index,
            kg: s.kg === "" || s.kg == null ? null : +s.kg,
            reps: s.reps === "" || s.reps == null ? null : +s.reps,
            km: s.km === "" || s.km == null ? null : +s.km,
            minutes: s.min === "" || s.min == null ? null : +s.min,
            sec: s.sec === "" || s.sec == null ? null : +s.sec,
            done: !!s.done,
            xp_snapshot: s._xp ?? null,
            fat: s._fat ?? null,
          });
        });
      });
      (w.prs || []).forEach((p: any) => prRows.push({ id: newId(), workout_id: w.id, exercise_name: p.name, label: p.label, is_real: p.real !== false }));
    });
    await upsert("workout_exercises", exRows);
    await upsert("workout_sets", setRows);
    await upsert("workout_prs", prRows);
  }

  throwIf((await supabase.from("bodyweight_logs").delete().eq("user_id", userId)).error);
  await upsert(
    "bodyweight_logs",
    (snap.gym?.bw || []).map((b: any) => ({ user_id: userId, day: b.d, kg: b.kg })),
    "user_id,day",
  );

  const plan = snap.gym?.plan || { dates: {}, weekly: {} };
  throwIf((await supabase.from("plan_dates").delete().eq("user_id", userId)).error);
  throwIf((await supabase.from("plan_weekly").delete().eq("user_id", userId)).error);
  await upsert(
    "plan_dates",
    Object.entries(plan.dates || {}).map(([day, v]: any) => ({
      user_id: userId,
      day,
      template_id: v && UUID.test(String(v)) ? v : null,
      label: v == null ? "__skip__" : null,
    })),
    "user_id,day",
  );
  await upsert(
    "plan_weekly",
    Object.entries(plan.weekly || {}).map(([dow, v]: any) => ({
      user_id: userId,
      weekday: +dow,
      template_id: typeof v === "string" ? v : v?.id || null,
    })),
    "user_id,weekday",
  );

  const todoRows = (snap.todos || []).map((t: any, i: number) => ({
    id: t.id,
    user_id: userId,
    text: t.text,
    done: !!t.done,
    done_at: t.doneAt || null,
    sort_order: i,
  }));
  const existingTodos = await all("todos", "user_id", userId);
  await delIn(
    "todos",
    "id",
    existingTodos.map((t: any) => t.id).filter((id: string) => !todoRows.some((t) => t.id === id)),
  );
  await upsert("todos", todoRows);

  throwIf((await supabase.from("todo_history").delete().eq("user_id", userId)).error);
  await upsert(
    "todo_history",
    (snap.todoHist || []).map((t: any) => ({ id: t.id, user_id: userId, text: t.text, done_at: t.doneAt })),
  );

  const jr = snap.journal?.entries || [];
  const existingJr = await all("journal_entries", "user_id", userId);
  await delIn(
    "journal_entries",
    "id",
    existingJr.map((e: any) => e.id).filter((id: string) => !jr.some((e: any) => e.id === id)),
  );
  await upsert(
    "journal_entries",
    jr.map((e: any) => ({
      id: e.id,
      user_id: userId,
      day: e.date,
      title: e.title || "",
      body: e.text || "",
      mood: e.mood || 0,
      created_at: e.at || new Date().toISOString(),
      parts: e.parts || [],
    })),
  );

  throwIf((await supabase.from("day_notes").delete().eq("user_id", userId)).error);
  throwIf((await supabase.from("day_reminders").delete().eq("user_id", userId)).error);
  const noteRows: any[] = [];
  const remRows: any[] = [];
  Object.entries(snap.days || {}).forEach(([day, r]: any) => {
    noteRows.push({ user_id: userId, day, note: r.note || "" });
    (r.rem || []).forEach((x: any) => remRows.push({ id: x.id, user_id: userId, day, text: x.text, time_hm: x.time || "", done: !!x.done }));
  });
  await upsert("day_notes", noteRows, "user_id,day");
  await upsert("day_reminders", remRows);

  const chRows = Object.values(snap.challenges || {}).map((c: any) => ({
    id: c.id,
    user_id: userId,
    name: c.name,
    icon: c.icon || "target",
    type: c.type || "tick",
    target: c.target ?? 1,
    unit: c.unit || "",
    duration_days: c.days || 30,
    start_date: c.start,
    created_at: c.created || new Date().toISOString(),
  }));
  const existingCh = await all("challenges", "user_id", userId);
  const dropC = existingCh.map((c: any) => c.id).filter((id: string) => !chRows.some((c) => c.id === id));
  if (dropC.length) await delIn("challenges", "id", dropC);
  await upsert("challenges", chRows);
  if (chRows.length) {
    await delIn(
      "challenge_logs",
      "challenge_id",
      chRows.map((c) => c.id),
    );
    const logs: any[] = [];
    Object.values(snap.challenges || {}).forEach((c: any) => {
      Object.entries(c.log || {}).forEach(([day, value]) => logs.push({ challenge_id: c.id, day, value }));
    });
    await upsert("challenge_logs", logs, "challenge_id,day");
  }

  throwIf((await supabase.from("cardio_steps").delete().eq("user_id", userId)).error);
  await upsert(
    "cardio_steps",
    Object.entries(snap.cardio?.steps || {}).map(([day, steps]) => ({ user_id: userId, day, steps: +steps || 0 })),
    "user_id,day",
  );
  const runRows = Object.values(snap.cardio?.runs || {}).map((r: any) => ({
    id: r.id,
    user_id: userId,
    day: r.date || r.day,
    km: r.km || 0,
    duration_sec: r.sec || r.duration_sec || 0,
    note: r.note || "",
  }));
  const existingRuns = await all("cardio_runs", "user_id", userId);
  await delIn(
    "cardio_runs",
    "id",
    existingRuns.map((r: any) => r.id).filter((id: string) => !runRows.some((r) => r.id === id)),
  );
  await upsert("cardio_runs", runRows);

  const focusRows = Object.values(snap.focus?.sessions || {}).map((s: any) => ({
    id: s.id,
    user_id: userId,
    started_at: s.start,
    ended_at: s.end,
    sec: s.sec || 0,
    note: s.note || "",
  }));
  const existingF = await all("focus_sessions", "user_id", userId);
  await delIn(
    "focus_sessions",
    "id",
    existingF.map((s: any) => s.id).filter((id: string) => !focusRows.some((s) => s.id === id)),
  );
  await upsert("focus_sessions", focusRows);

  const grit = snap.grit || {};
  throwIf(
    (
      await supabase.from("grit_wallets").upsert({
        user_id: userId,
        spent: grit.spent || 0,
        skin: grit.skin || "",
        bg: grit.bg || "light",
        bg_by: grit.bgBy || {},
      })
    ).error,
  );
  throwIf((await supabase.from("grit_claims").delete().eq("user_id", userId)).error);
  await upsert(
    "grit_claims",
    (grit.claims || []).map((day: string) => ({ user_id: userId, day })),
    "user_id,day",
  );
  throwIf((await supabase.from("grit_owned_skins").delete().eq("user_id", userId)).error);
  await upsert(
    "grit_owned_skins",
    (grit.owned || ["default"]).map((skin_id: string) => ({ user_id: userId, skin_id })),
    "user_id,skin_id",
  );

  return snap;
}

export function snapshotIsEmpty(snap: any) {
  if (!snap) return true;
  const habits = Object.values(snap.habits || {}).filter((h: any) => !h.deleted);
  const workouts = Object.keys(snap.gym?.workouts || {});
  return !habits.length && !workouts.length && !(snap.todos || []).length && !(snap.profile && snap.profile.onboarded);
}
