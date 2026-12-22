/**
 * renderSkillSheet (prototype 5055–5280) + hm list drag (9212).
 * Returns null when `S.skillSheet` is closed.
 */
import React, { useEffect, useState } from "react";
import { View, ScrollView, Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import { S, G, useApp, FOOD_ON } from "../core/state";
import { DAYS, MON, MONTHS, parse, today, keyOf } from "../core/dates";
import { esc, XP_SESSION, logsFor, SKILL_ICONS, nodeOf, votes } from "../core/util";
import { KU, soundOn, buzzOn, reduceFX } from "../core/settings";
import { useT } from "../theme/theme";
import { mix } from "../theme/color";
import { Sheet, SheetHead, SheetActions } from "../ui/chrome";
import { Btn } from "../ui/Btn";
import { Icon } from "../ui/Icon";
import { Txt } from "../ui/Txt";
import {
  Field,
  Input,
  GhostBtn,
  PrimaryBtn,
  Seg,
  IconBtn,
  Hint,
  Menu,
  MRow,
  Row,
} from "../ui/kit";
import { COLORS } from "../ui/iconData";
import { descendants } from "../logic/skill";
import { endHmDrag } from "./skillRegister";
import {
  rankNow,
  rankBadges,
  rankBadge,
  RP,
  MRANKS,
  RP_MIN_GOAL,
  HOME_CUSTOM,
  HOME_TILES,
  homeAvail,
  homeSort,
  homeHide,
  wkGoals,
  weekShow,
  weekTitle,
  WIDGETS,
  CH_TPL,
  CH_ICONS,
  CH_TYPES,
  CH_MAX,
  chActive,
  chList,
  chState,
  chFmt,
  CD,
  CD_TYPES,
  stepGoal,
  focusRun,
  fcClock,
  FC,
} from "../logic/home";
import { fmtKg } from "../logic/gym";
import { myClan, friendsList, CLAN_COLS, CLAN_STATS, JR_MOODS } from "../logic/meta";
import { gymPeriod, RING_OPTS } from "../logic/gymStats";
import { active } from "../logic/habits";

/* HOME-A owns dayView; import when that export lands. Soft stub until then. */
let dayView: any;
try {
  dayView = require("../logic/home").dayView;
} catch (_) {
  dayView = null;
}
/** Prototype `fmtMin` — private in home; small display helper for focus/rings sheets. */
const fmtMin = (m: number) => {
  m = Math.round(m || 0);
  return m < 60 ? m + "m" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
};

/* ---------- session list (prototype sessionList) ---------- */
function SessionList({ t, id }: { t: any; id: any }) {
  const theme = useT();
  const arr = id ? (nodeOf(t, id) || {}).sessions || [] : t.sessions || [];
  const rows = arr.map((d: string, i: number) => ({ d, i })).sort((a: any, b: any) => b.d.localeCompare(a.d) || b.i - a.i);
  if (!rows.length) {
    return (
      <Field label="Sessions">
        <Txt size={13} color={theme.muted}>No sessions logged here yet.</Txt>
      </Field>
    );
  }
  return (
    <Field label={`Sessions · ${rows.length}`}>
      <View style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 12, maxHeight: 240, overflow: "hidden" }}>
        <ScrollView nestedScrollEnabled>
          {rows.map((r: any) => {
            const dt = parse(r.d);
            const key = (id || "root") + ":" + r.i;
            const armed = S.sessArmed === key;
            return (
              <View key={key} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6, paddingLeft: 12, paddingRight: 6, borderTopWidth: rows.indexOf(r) ? 1 : 0, borderTopColor: theme.line }}>
                <Txt size={14} style={{ fontVariant: ["tabular-nums"] }}>
                  {DAYS[dt.getDay()].slice(0, 3)} {dt.getDate()} {MON[dt.getMonth()]} {dt.getFullYear()}
                </Txt>
                <Btn
                  a="sk-del-sess"
                  d={{ node: id || "", idx: r.i }}
                  accessibilityLabel={`Delete session on ${dt.getDate()} ${MON[dt.getMonth()]}`}
                  style={{
                    height: 28,
                    paddingHorizontal: armed ? 8 : 0,
                    minWidth: 28,
                    borderRadius: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: armed ? "#C23B3B" : "transparent",
                    flexDirection: "row",
                    gap: 4,
                  }}
                >
                  {armed ? <Txt w={800} size={12} color="#fff">Delete</Txt> : null}
                  <Icon name="trash-2" size={15} color={armed ? "#fff" : theme.faint} />
                </Btn>
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Field>
  );
}

/* ---------- hm-row drag (prototype handle drag → endDrag hm branch) ---------- */
function HmRow({ x, i, total, shown, on, draggingId, setDraggingId }: { x: string; i: number; total: number; shown: boolean; on: number; draggingId: string | null; setDraggingId: (id: string | null) => void }) {
  const theme = useT();
  const t = HOME_TILES[x];
  const ty = useSharedValue(0);
  const z = useSharedValue(0);
  const reorder = (from: number, to: number) => {
    const k = S.skillSheet;
    if (!k || k.type !== "home") return;
    const o = homeSort(homeAvail(), k.order).slice();
    if (from < 0 || to < 0 || from >= o.length || to >= o.length) return;
    const [item] = o.splice(from, 1);
    o.splice(to, 0, item);
    endHmDrag(o);
  };
  const pan = Gesture.Pan()
    .activateAfterLongPress(0)
    .onBegin(() => {
      runOnJS(setDraggingId)(x);
      z.value = 2;
    })
    .onUpdate((e) => {
      ty.value = e.translationY;
    })
    .onEnd((e) => {
      const rowH = 56;
      const delta = Math.round(e.translationY / rowH);
      const to = Math.max(0, Math.min(total - 1, i + delta));
      ty.value = withSpring(0);
      z.value = 0;
      runOnJS(setDraggingId)(null);
      if (to !== i) runOnJS(reorder)(i, to);
    });
  const lifted = draggingId === x;
  const liftBg = theme.surface2; // primitive string — don't capture theme object in the worklet
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: ty.value }, { scale: lifted ? 1.02 : 1 }] as any,
    zIndex: z.value,
    backgroundColor: lifted ? liftBg : "transparent",
  }));
  if (!t) return null;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingLeft: 8,
            paddingVertical: 8,
            width: "100%",
            opacity: shown ? 1 : 0.85,
          },
          style,
        ]}
      >
        <View style={{ width: 22, alignItems: "center" }} accessibilityElementsHidden>
          <Icon name="grip-vertical" size={18} color={theme.faint} />
        </View>
        <View style={{ flexDirection: "column" }}>
          <IconBtn icon="chevron-up" size={22} iconSize={18} a="hm-mv" v={`${x}:-1`} disabled={i === 0} label={`Move ${t[0]} up`} style={{ width: 30, height: 22, borderWidth: 0 }} />
          <IconBtn icon="chevron-down" size={22} iconSize={18} a="hm-mv" v={`${x}:1`} disabled={i === total - 1} label={`Move ${t[0]} down`} style={{ width: 30, height: 22, borderWidth: 0 }} />
        </View>
        <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: mix(t[2]?.includes("var") ? theme.accent : t[2], 15, theme.surface), opacity: shown ? 1 : 0.5 }}>
          <Icon name={t[1]} size={18} color={t[2]?.includes("var") ? theme.hc : t[2]} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt w={650} size={15}>{t[0]}</Txt>
          <Txt size={12} color={theme.muted}>{shown ? "Shown" : "Hidden"}</Txt>
        </View>
        <Btn
          a="hm-tog"
          v={x}
          disabled={shown && on <= 1}
          accessibilityLabel={`${shown ? "Hide" : "Show"} ${t[0]}`}
          accessibilityState={{ selected: shown }}
          style={{
            width: 48,
            height: 28,
            borderRadius: 14,
            backgroundColor: shown ? (t[2]?.includes("var") ? theme.hc : t[2]) : theme.cell,
            justifyContent: "center",
            paddingHorizontal: 3,
          }}
        >
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff", alignSelf: shown ? "flex-end" : "flex-start" }} />
        </Btn>
      </Animated.View>
    </GestureDetector>
  );
}

function DraftInput({ value, onChange, ...rest }: any) {
  /* Local state so typing works without a full sheet re-render on every keystroke.
     Controlled TextInput bound only to S.skillSheet (no render) appears frozen. */
  const [text, setText] = useState(value ?? "");
  useEffect(() => {
    setText(value ?? "");
  }, [value]);
  return (
    <Input
      value={text}
      onChangeText={(txt: string) => {
        setText(txt);
        onChange(txt);
      }}
      {...rest}
    />
  );
}

function setDraft(field: string, value: any) {
  if (S.skillSheet) S.skillSheet[field] = value;
}

function Body() {
  useApp();
  const theme = useT();
  const k = S.skillSheet;
  if (!k) return null;
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showDate, setShowDate] = useState(false);

  useEffect(() => {
    if (k.focus) k.focus = false;
  }, [k.type, k.focus]);

  /* ---- tree ---- */
  if (k.type === "tree") {
    return (
      <>
        <SheetHead title={k.id ? "Edit skill" : "New skill"} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, backgroundColor: theme.surface2 }}>
          <View style={{ width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: mix(k.color || theme.accent, 18, theme.surface) }}>
            <Icon name={k.icon || "sparkles"} size={22} color={k.color || theme.accent} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt w={650} size={16}>{k.name || "Skill name"}</Txt>
            <Txt size={13} color={theme.muted}>Level 0 · 0 / {XP_SESSION * logsFor(0)} XP</Txt>
          </View>
        </View>
        <Field label="Name" err={k.err ? "Give the skill a name." : false}>
          <DraftInput value={k.name} onChange={(t: string) => setDraft("name", t)} maxLength={30} placeholder="e.g. Art" autoFocus={!!k.focus} />
        </Field>
        {k.id && (S.trees[k.id]?.sessions || []).length ? <SessionList t={S.trees[k.id]} id={null} /> : null}
        <Field label="Icon">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {SKILL_ICONS.map((n) => (
              <Btn key={n} a="sk-pick-icon" v={n} accessibilityLabel={n.replace(/-/g, " ")} accessibilityState={{ selected: k.icon === n }} style={{ width: 42, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: k.icon === n ? k.color || theme.accent : "transparent", backgroundColor: k.icon === n ? mix(k.color || theme.accent, 15, theme.surface) : "transparent" }}>
                <Icon name={n} size={18} color={k.icon === n ? k.color || theme.accent : theme.muted} />
              </Btn>
            ))}
          </View>
        </Field>
        <Field label="Colour">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {COLORS.map((c) => (
              <Btn key={c} a="sk-pick-color" v={c} accessibilityLabel={`Colour ${c}`} accessibilityState={{ selected: k.color === c }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c, alignItems: "center", justifyContent: "center", boxShadow: k.color === c ? `0px 0px 0px 2px ${theme.surface}, 0px 0px 0px 4px ${c}` : undefined }}>
                {k.color === c ? <Icon name="check" size={14} color="#fff" /> : null}
              </Btn>
            ))}
          </View>
        </Field>
        <SheetActions
          left={
            k.id ? (
              <GhostBtn a="sk-tree-delete" danger armed={S.skArmed === k.id} icon="trash-2" label={S.skArmed === k.id ? `Tap again to delete ${esc(S.trees[k.id].name)} and all its votes` : "Delete skill"} />
            ) : null
          }
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="sk-tree-save" label={k.id ? "Save" : "Create skill"} />
            </>
          }
        />
      </>
    );
  }

  /* ---- node ---- */
  if (k.type === "node") {
    const t = S.trees[k.tree];
    const parent = k.parent ? nodeOf(t, k.parent) : null;
    const inside = k.id ? descendants(t, k.id).length : 0;
    const total = k.id ? votes(t, k.id) : 0;
    return (
      <>
        <SheetHead>
          <Txt w={650} size={12} caps ls={0.7} color={theme.muted}>{parent ? `Inside ${esc(parent.name)}` : `In ${esc(t.name)}`}</Txt>
          <Txt d w={800} size={22}>{k.id ? `Edit ${parent ? "step" : "branch"}` : `New ${parent ? "step" : "branch"}`}</Txt>
        </SheetHead>
        <Field label="Name" err={k.err ? "Give it a name." : false}>
          <DraftInput value={k.name} onChange={(txt: string) => setDraft("name", txt)} maxLength={40} placeholder={parent ? "e.g. Perspective" : "e.g. Fundamentals"} autoFocus={!!k.focus} />
        </Field>
        {k.id ? <SessionList t={t} id={k.id} /> : null}
        <SheetActions
          left={
            k.id ? (
              <>
                <GhostBtn a="sk-node-delete" danger armed={S.skArmed === k.id} icon="trash-2" label={S.skArmed === k.id ? `Tap again: deletes ${total} vote${total === 1 ? "" : "s"}${inside ? ` and ${inside} step${inside === 1 ? "" : "s"}` : ""}` : "Delete"} />
                <GhostBtn a="sk-node-child" icon="plus" label="Add a step inside" />
              </>
            ) : null
          }
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="sk-node-save" label={k.id ? "Save" : "Add"} />
            </>
          }
        />
      </>
    );
  }

  /* ---- profile ---- */
  if (k.type === "profile") {
    const L = (G().bw || []).slice().sort((a: any, b: any) => b.d.localeCompare(a.d))[0];
    const H = (G().bw || []).slice().sort((a: any, b: any) => b.d.localeCompare(a.d));
    const sx = (S.profile || {}).sex === "female" ? "female" : "male";
    return (
      <>
        <SheetHead title="You" />
        <Field label="Name">
          <DraftInput value={k.name} onChange={(t: string) => setDraft("name", t)} maxLength={20} placeholder="e.g. Tom" autoFocus={!!k.focus} />
        </Field>
        <Field label={`Bodyweight (${KU()})`}>
          <DraftInput
            value={k.bw != null ? String(k.bw) : L ? fmtKg(L.kg).replace(/,/g, "") : ""}
            onChange={(t: string) => setDraft("bw", t)}
            keyboardType="decimal-pad"
            placeholder={KU() === "lb" ? "e.g. 175" : "e.g. 80"}
          />
          {L ? (
            <Row gap={8} style={{ marginTop: 6 }}>
              <Txt size={13} color={theme.muted}>Last logged {parse(L.d).getDate()} {MON[parse(L.d).getMonth()]}</Txt>
              <Btn a="sk-bwhist" accessibilityState={{ expanded: !!k.hist }} style={{ height: 26, paddingHorizontal: 9, borderRadius: 8, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface2, flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Icon name="calendar-days" size={13} color={theme.ink} />
                <Txt w={700} size={12}>{k.hist ? "Hide history" : "Weight history"}</Txt>
              </Btn>
            </Row>
          ) : null}
        </Field>
        {H.length && k.hist ? (
          <Field>
            <View style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 12, maxHeight: 220, overflow: "hidden" }}>
              <ScrollView nestedScrollEnabled>
                {H.map((e: any, i: number) => {
                  const d = parse(e.d),
                    prev = H[i + 1],
                    diff = prev ? e.kg - prev.kg : 0;
                  const arm = k.bwDel === e.d;
                  return (
                    <View key={e.d} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 9, paddingHorizontal: 12, borderTopWidth: i ? 1 : 0, borderTopColor: theme.line }}>
                      <Txt size={14} color={theme.muted}>{d.getDate()} {MON[d.getMonth()]} {d.getFullYear()}</Txt>
                      <Row gap={8}>
                        <Txt w={700} size={14}>{fmtKg(e.kg)} {KU()}</Txt>
                        {prev && Math.abs(diff) >= 0.05 ? (
                          <Txt w={700} size={12} color={diff > 0 ? theme.warn : "#2F9E6B"}>
                            {diff > 0 ? "+" : "−"}{fmtKg(Math.abs(diff))}
                          </Txt>
                        ) : null}
                        <Btn a="sk-bwdel" v={e.d} accessibilityLabel={`${arm ? "Tap again to delete" : "Delete"} ${fmtKg(e.kg)} ${KU()} on ${d.getDate()} ${MON[d.getMonth()]}`} style={{ minWidth: 28, height: 28, borderRadius: 8, paddingHorizontal: arm ? 8 : 0, alignItems: "center", justifyContent: "center", backgroundColor: arm ? theme.bad : "transparent" }}>
                          {arm ? <Txt w={800} size={12} color="#fff">Delete?</Txt> : <Icon name="trash-2" size={15} color={theme.faint} />}
                        </Btn>
                      </Row>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </Field>
        ) : null}
        <Field label="Gender">
          <Seg options={[["male", "Male"], ["female", "Female"]]} value={sx} a="set-sex" style={{ alignSelf: "flex-start" }} />
        </Field>
        <Field label="Weight units">
          <Seg options={[["kg", "kg"], ["lb", "lbs"]]} value={KU()} a="set-units" style={{ alignSelf: "flex-start" }} />
        </Field>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="sk-profile-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- mrank ---- */
  if (k.type === "mrank") {
    const M: any = rankNow(),
      hist = rankBadges(6),
      T: any = M.tot || {};
    const pct = M.next ? Math.min(100, ((M.rp - M.r.min) / (M.next.min - M.r.min)) * 100) : 100;
    const src: any[] = [
      ["Day wins", `${T.h / RP.habits}`, T.h, "list-checks", theme.hc],
      ...(FOOD_ON ? [["Food", `${T.f / RP.food}`, T.f, "utensils", theme.nc]] : []),
      ["Strength score", `${T.ls.score}`, T.gs, "dumbbell", theme.gc],
      ["Sessions", `${T.sess.n}/${T.sess.need}`, T.gn, "calendar-days", theme.gc],
      ["Perfect days", `${T.p / RP.perfect}`, T.p, "star", theme.goldB],
    ];
    const badgeXml = typeof rankBadge === "function" ? rankBadge(M.r, 64) : "";
    return (
      <>
        <SheetHead title="Rank" />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          {badgeXml ? <SvgXml xml={badgeXml} width={64} height={70} /> : <View style={{ width: 64, height: 70, borderRadius: 12, backgroundColor: M.r?.c1 || theme.accent }} />}
          <View style={{ flex: 1, gap: 5 }}>
            <Txt w={800} size={18}>{M.r.name}</Txt>
            <Txt size={13} color={theme.muted}>{M.rp} RP · past 30 days</Txt>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.cell, overflow: "hidden" }}>
              <View style={{ width: `${pct}%`, height: "100%", backgroundColor: M.r.c1 }} />
            </View>
            <Txt size={12} color={theme.muted}>
              {M.next ? `${M.next.min - M.rp} RP to ${M.next.name}` : "Top rank"}
              {M.falls ? ` · ` : ""}
              {M.falls ? <Txt size={12} w={700} color={theme.bad}>−{M.falls} RP drops off tomorrow</Txt> : null}
            </Txt>
          </View>
        </View>
        <Txt size={13} color={theme.muted} lh={18}>
          {`Rank points from the last 30 days: +${RP.habits} each day you win the day, ${FOOD_ON ? `+${RP.food} each day food is on target, ` : ""}+${RP.perfect} for a perfect day (${FOOD_ON ? "both" : "day won"}, plus a workout), and gym points: your strength score for your bodyweight (up to ${Math.round(100 * RP.liftMult)}) plus hitting your weekly session goal (up to ${RP.sessMax}). XP and your level are separate and never drop.`}
        </Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {src.map(([l, n, v, i, c]: any) => (
            <View key={l} style={{ width: "47%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 11, backgroundColor: theme.surface2, flexWrap: "wrap" }}>
              <Icon name={i} size={16} color={c} />
              <Txt w={650} size={12.5} color={theme.muted} style={{ flex: 1 }}>{l}</Txt>
              <Txt w={650} size={14} style={{ width: "100%", paddingLeft: 23 }}>
                {n} · <Txt color={theme.muted}>+{v}</Txt>
              </Txt>
            </View>
          ))}
        </View>
        {!(G().bw || []).length ? (
          <Txt size={13} color={theme.muted}>Add your bodyweight in Edit profile so your lifts can score.</Txt>
        ) : T.ls.lifts ? (
          <Txt size={13} color={theme.muted}>
            {`Strength score: average strength-to-bodyweight across the ${T.ls.lifts} lift${T.ls.lifts === 1 ? "" : "s"} you've done in the last 30 days (100 = elite), × ${RP.liftMult}. Sessions: days trained vs your goal of ${T.sess.goal}/week${T.sess.goal > (+wkGoals().gym || 0) ? ` (counts as at least ${RP_MIN_GOAL} for rank)` : ""}, up to ${RP.sessMax}.`}
          </Txt>
        ) : null}
        <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Ladder</Txt>
        <View style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 12, overflow: "hidden" }}>
          {[...MRANKS].reverse().map((r: any) => (
            <View key={r.name} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: theme.line, backgroundColor: r.name === M.r.name ? mix(r.c1, 12, theme.surface) : "transparent", opacity: M.rp >= r.min ? 1 : 0.45 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.c1 }} />
              <Txt style={{ flex: 1 }}>{r.name}</Txt>
              <Txt w={700}>{r.min} RP</Txt>
            </View>
          ))}
        </View>
        <MRow a="rk-hist" icon="calendar-days" title="Rank history" sub="Where you finished every month" />
        {hist.length ? (
          <>
            <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Monthly badges</Txt>
            <View style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 12, overflow: "hidden" }}>
              {hist.map((h: any) => (
                <View key={h.month + h.year} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: theme.line }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: h.r.c1 }} />
                  <Txt style={{ flex: 1 }}>{h.month}{h.year !== today().getFullYear() ? " " + h.year : ""}</Txt>
                  <Txt w={700}>{h.r.name} · {h.rp} RP</Txt>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </>
    );
  }

  /* ---- settings ---- */
  if (k.type === "settings") {
    const P = S.profile || {};
    const reduce = reduceFX();
    return (
      <>
        <SheetHead title="Settings" />
        <View style={{ gap: 8 }}>
          <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Profile</Txt>
          <Menu>
            <MRow a="sk-profile" icon="user" title="Edit profile" sub={`${esc(P.name && P.name !== "You" ? P.name : "Add your name")} · name, bodyweight, gender and units`} />
          </Menu>
        </View>
        <View style={{ gap: 8 }}>
          <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Help</Txt>
          <Menu>
            <MRow a="guide-open" icon="help-circle" title="How it works" sub="XP, coins, rank, rings, gold, stars and clans explained" />
            <MRow a="ob-replay" icon="sparkles" title="Replay the intro" sub="Set-up and the tour, as a new player sees it" />
          </Menu>
        </View>
        <View style={{ gap: 8 }}>
          <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Home screen</Txt>
          <Menu>
            <MRow a="h-set-edit" icon="layout-grid" title="Edit Home screen" sub="Move, remove and add back sections. Or press and hold on Home." />
            <MRow a="wk-goals" icon="target" title="Weekly goals" sub="What fills the rings in This week" />
          </Menu>
        </View>
        <View style={{ gap: 10 }}>
          <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Feel</Txt>
          <Row style={{ justifyContent: "space-between" }}>
            <Row gap={6}><Icon name="sparkles" size={16} color={theme.muted} /><Txt size={14}>Animations</Txt></Row>
            <Seg sm options={[["auto", "Follow phone"], ["on", "Always on"]]} value={P.fx === "on" ? "on" : "auto"} a="set-fx" />
          </Row>
          {reduce && P.fx !== "on" ? <Txt size={13} color={theme.muted}>Your phone has Reduce Motion on, so animations are off unless you pick Always on.</Txt> : null}
          <Row style={{ justifyContent: "space-between" }}>
            <Row gap={6}><Icon name="volume-2" size={16} color={theme.muted} /><Txt size={14}>Sounds</Txt></Row>
            <Seg sm options={[["on", "On"], ["off", "Off"]]} value={soundOn() ? "on" : "off"} a="set-sound" />
          </Row>
          <Row style={{ justifyContent: "space-between" }}>
            <Row gap={6}><Icon name="vibrate" size={16} color={theme.muted} /><Txt size={14}>Vibration</Txt></Row>
            <Seg sm options={[["on", "On"], ["off", "Off"]]} value={buzzOn() ? "on" : "off"} a="set-buzz" />
          </Row>
        </View>
        {S.mode === "db" ? (
          <View style={{ gap: 8 }}>
            <Txt d w={800} size={14} caps ls={0.6} color={theme.muted}>Account</Txt>
            <Menu>
              <MRow a="h-logout" icon="log-out" title="Log out" sub="Sign out of this account on this phone" />
            </Menu>
          </View>
        ) : null}
        <SheetActions right={<PrimaryBtn a="close" label="Done" />} />
      </>
    );
  }

  /* ---- custom ---- */
  if (k.type === "custom") {
    return (
      <>
        <SheetHead title="Customise Home" />
        <Txt size={13} color={theme.muted}>Turn off anything you don't use. It comes off the Home tiles, the This week rings, the day boxes and the daily view. Your data is kept, so you can turn it back on any time.</Txt>
        <View style={{ gap: 8 }}>
          {HOME_CUSTOM.map(([id, n, icn, c, sub]: any) => {
            const on = !k.hide[id];
            const col = c?.includes("var(--h") ? theme.hc : c?.includes("var(--g") ? theme.gc : c?.includes("var(--n") ? theme.nc : c?.includes("var(--k") ? theme.kc : theme.accent;
            return (
              <Btn key={id} a="hc-tog" v={id} accessibilityState={{ selected: on }} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, backgroundColor: theme.surface2, borderWidth: 1.5, borderColor: theme.line, opacity: on ? 1 : 0.75 }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? col : mix(col, 15, theme.surface) }}>
                  <Icon name={icn} size={18} color={on ? "#fff" : col} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt w={700}>{n}</Txt>
                  <Txt size={12} color={theme.muted}>{on ? sub : "Hidden from Home"}</Txt>
                </View>
                <View style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: on ? col : theme.cell, justifyContent: "center", paddingHorizontal: 3 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff", alignSelf: on ? "flex-end" : "flex-start" }} />
                </View>
              </Btn>
            );
          })}
        </View>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="hc-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- journal ---- */
  if (k.type === "journal") {
    const e = k;
    return (
      <>
        <SheetHead title={e.id ? "Edit entry" : "New entry"} />
        <Field label="Date">
          <Btn onPress={() => setShowDate(true)} style={{ minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface2, paddingHorizontal: 12, justifyContent: "center" }}>
            <Txt size={15}>{e.date || keyOf(today())}</Txt>
          </Btn>
          {showDate ? (
            <DateTimePicker
              value={parse(e.date || keyOf(today()))}
              mode="date"
              maximumDate={today()}
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(_, d) => {
                setShowDate(Platform.OS === "ios");
                if (d) setDraft("date", keyOf(d));
              }}
            />
          ) : null}
        </Field>
        <Field label="How was it?">
          <View style={{ flexDirection: "row", gap: 6 }}>
            {JR_MOODS.map(([v, n, c]: any) => (
              <Btn key={v} a="jr-mood" v={v} accessibilityState={{ selected: +e.mood === v }} style={{ flex: 1, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: +e.mood === v ? c : theme.surface2, borderWidth: 1.5, borderColor: +e.mood === v ? c : theme.line }}>
                <Txt w={800} size={13} color={+e.mood === v ? "#fff" : theme.muted}>{n}</Txt>
              </Btn>
            ))}
          </View>
        </Field>
        <Field label="Title (optional)">
          <DraftInput value={e.title || ""} onChange={(t: string) => setDraft("title", t)} maxLength={60} placeholder="e.g. New squat PR" />
        </Field>
        <Field label="Entry">
          <DraftInput value={e.text || ""} onChange={(t: string) => setDraft("text", t)} multiline placeholder="What happened today? Wins, struggles, what you learned…" style={{ minHeight: 160 }} />
        </Field>
        {e.err ? <Txt size={13} color={theme.bad}>{e.err}</Txt> : null}
        <SheetActions
          left={e.id ? <GhostBtn a="jr-del" danger armed={!!e.arm} icon="trash-2" label={e.arm ? "Delete?" : ""} /> : null}
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="jr-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- day (HOME-A owns dayView) ---- */
  if (k.type === "day") {
    return <>{typeof dayView === "function" ? dayView(k.k) : null}</>;
  }

  /* ---- weekinfo ---- */
  if (k.type === "weekinfo") {
    const W = weekShow();
    const lbl: any = { g: ["Gym sessions", "sessions"], h: ["Habit ticks", "ticks"], s: ["Skill focus", "hours"], n: ["Food on target", "days"] };
    return (
      <>
        <SheetHead>
          <Txt w={650} size={12} caps ls={0.7} color={theme.muted}>This week · Score {W.score}</Txt>
          <Txt d w={800} size={22}>{weekTitle(W.score)}</Txt>
        </SheetHead>
        <View style={{ borderWidth: 1, borderColor: theme.line, borderRadius: 12, overflow: "hidden" }}>
          {W.rings.map((r: any) => {
            const sub = r.k === "h" ? (r.of ? `Ring full at ${r.need} (${r.share}% of ${r.of})` : "No habits yet") : r.k === "n" ? `Days your calories land in your goal window · goal ${r.of}` : r.k === "s" ? `Hours focused on your skills · goal ${r.of}h a week` : `Weekly goal: ${r.of}`;
            const col = r.k === "g" ? theme.gc : r.k === "h" ? theme.hc : r.k === "s" ? theme.kc : theme.nc;
            return (
              <View key={r.k} style={{ padding: 12, gap: 6, borderTopWidth: 1, borderTopColor: theme.line }}>
                <Row>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: col }} />
                  <View style={{ flex: 1 }}>
                    <Txt w={700}>{lbl[r.k][0]}</Txt>
                    <Txt size={12} color={theme.muted}>{sub}</Txt>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Txt w={800}>{r.n}</Txt>
                    <Txt size={12} color={theme.muted}>/ {r.of || 0}</Txt>
                  </View>
                </Row>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: theme.cell, overflow: "hidden" }}>
                  <View style={{ width: `${Math.round(r.pct * 100)}%`, height: "100%", backgroundColor: col }} />
                </View>
              </View>
            );
          })}
        </View>
        <Row gap={6} style={{ alignSelf: "flex-start", opacity: W.streak ? 1 : 0.5 }}>
          <Icon name="flame" size={16} color={W.streak ? theme.warn : theme.muted} />
          <Txt w={700} size={13} color={W.streak ? theme.ink : theme.muted}>{W.streak ? `${W.streak}-day streak` : "No streak yet"}</Txt>
        </Row>
        <SheetActions
          right={
            <>
              <GhostBtn a="wk-goals" icon="settings-2" label="Weekly goals" />
              <PrimaryBtn a="close" label="Done" />
            </>
          }
        />
      </>
    );
  }

  /* ---- tplfrom ---- */
  if (k.type === "tplfrom") {
    const T = k.tid && G().templates[k.tid];
    return (
      <>
        <SheetHead title="Save as template" />
        <Field label="Template name">
          <DraftInput value={k.name} onChange={(t: string) => setDraft("name", t)} maxLength={40} placeholder="e.g. Push day" />
        </Field>
        {T ? (
          <>
            <Seg options={[["update", `Update ${esc(T.name)}`], ["new", "Save as new"]]} value={k.mode || "new"} a="tf-mode" />
            <Txt size={12} color={theme.muted}>{k.mode === "update" ? `Replaces the exercises and sets in "${esc(T.name)}" with this workout's.` : "Keeps your old template and adds a new one."}</Txt>
          </>
        ) : null}
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="tf-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- clanjoin ---- */
  if (k.type === "clanjoin") {
    return (
      <>
        <SheetHead title="Join a clan" />
        <Txt size={14} color={theme.muted}>Ask the clan leader for the clan code.</Txt>
        <DraftInput value={k.code || ""} onChange={(t: string) => setDraft("code", t)} placeholder="e.g. IRON-482" autoCapitalize="characters" />
        <SheetActions right={<PrimaryBtn a="cl-join" label="Join" />} />
      </>
    );
  }

  /* ---- clanset ---- */
  if (k.type === "clanset") {
    const C = myClan() || {},
      inClan = new Set([...(C.members || []), ...(C.invited || [])]),
      can = friendsList().filter((f: any) => !inClan.has(f.id));
    return (
      <>
        <SheetHead title="Clan settings" />
        {C.leader ? (
          <Field label="Clan name">
            <DraftInput value={k.name} onChange={(t: string) => setDraft("name", t)} maxLength={20} />
          </Field>
        ) : (
          <Txt size={14} color={theme.muted}><Txt w={700}>{esc(C.name)}</Txt> · only the leader can rename the clan, change the clan colour or remove people.</Txt>
        )}
        {C.leader ? (
          <Field label="Clan colour">
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {CLAN_COLS.map((c: string) => (
                <Btn key={c} a="cl-col" v={c} accessibilityState={{ selected: k.col === c }} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, alignItems: "center", justifyContent: "center", borderWidth: k.col === c ? 3 : 0, borderColor: theme.ink }}>
                  {k.col === c ? <Icon name="check" size={14} color="#fff" /> : null}
                </Btn>
              ))}
            </View>
            <Txt size={12} color={theme.muted}>Colours the clan level badge and bar for everyone.</Txt>
          </Field>
        ) : null}
        <Row style={{ justifyContent: "space-between", padding: 12, borderRadius: 12, backgroundColor: theme.surface2 }}>
          <View>
            <Txt size={12} color={theme.muted}>Clan code</Txt>
            <Txt w={800} size={18}>{C.code || "–"}</Txt>
          </View>
          <GhostBtn a="cl-copy" icon="copy" label="Copy" />
        </Row>
        {can.length ? (
          <Field label="Invite friends">
            {can.map((f: any) => {
              const on = k.inv.includes(f.id);
              return (
                <Btn key={f.id} a="cl-inv" v={f.id} accessibilityState={{ selected: on }} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: 12, backgroundColor: on ? mix(f.color, 15, theme.surface) : theme.surface2, marginBottom: 6 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: f.color, alignItems: "center", justifyContent: "center" }}>
                    <Txt w={800} color="#fff">{f.name[0]}</Txt>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt w={700}>{f.name}</Txt>
                    <Txt size={12} color={theme.muted}>Level {f.level}</Txt>
                  </View>
                  <Icon name={on ? "check" : "plus"} size={18} color={theme.ink} />
                </Btn>
              );
            })}
          </Field>
        ) : null}
        <GhostBtn a="cl-leave" danger armed={!!k.leave} label={k.leave ? "Tap again to leave" : C.leader ? "Leave clan (leadership passes on)" : "Leave clan"} style={{ alignSelf: "stretch", justifyContent: "center" }} />
        <SheetActions right={<PrimaryBtn a="cl-save" label={k.inv.length ? `Send ${k.inv.length} invite${k.inv.length === 1 ? "" : "s"} & save` : "Save"} />} />
      </>
    );
  }

  /* ---- clanstat ---- */
  if (k.type === "clanstat") {
    return (
      <>
        <SheetHead title="Clan challenge" />
        <Txt size={14} color={theme.muted}>Pick what the clan is trying to beat this month. Everyone's numbers add up together.</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {Object.entries(CLAN_STATS).map(([key, o]: any) => (
            <Btn key={key} a="cs-pick" v={key} accessibilityState={{ selected: k.v === key }} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: k.v === key ? theme.ink : theme.line, backgroundColor: k.v === key ? theme.ink : theme.surface }}>
              <Txt w={650} color={k.v === key ? theme.bg : theme.ink}>{o.n}</Txt>
            </Btn>
          ))}
        </View>
        <Txt size={12} color={theme.muted}>In the real app the clan votes on this at the start of the month.</Txt>
        <SheetActions right={<PrimaryBtn a="cs-save" label="Save" />} />
      </>
    );
  }

  /* ---- clancol ---- */
  if (k.type === "clancol") {
    const taken: any = {};
    friendsList().forEach((f: any) => {
      if (f.color) taken[String(f.color).toUpperCase()] = f.name;
    });
    return (
      <>
        <SheetHead title="Your colour" />
        <Txt size={14} color={theme.muted}>Your slice of the clan ring, your avatar and your name in the clan show in this colour.</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {CLAN_COLS.map((c: string) => {
            const t = taken[c.toUpperCase()];
            return (
              <Btn key={c} a={t ? undefined : "cc-pick"} v={c} disabled={!!t} accessibilityLabel={t ? `Taken by ${t}` : `Colour ${c}`} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c, alignItems: "center", justifyContent: "center", opacity: t ? 0.7 : 1, borderWidth: k.c === c ? 3 : 0, borderColor: theme.ink }}>
                {k.c === c ? <Icon name="check" size={14} color="#fff" /> : t ? <Txt w={800} color="#fff">{t[0]}</Txt> : null}
              </Btn>
            );
          })}
        </View>
        <Txt size={12} color={theme.muted}>Colours with a letter are taken by someone in your clan.</Txt>
        <SheetActions right={<PrimaryBtn a="cc-save" label="Save" />} />
      </>
    );
  }

  /* ---- gymrings ---- */
  if (k.type === "gymrings") {
    const v = k.v,
      SL = ["Inner ring", "Middle ring", "Outer ring"],
      SC = [mix(theme.gc, 45, "#FFD9B8"), theme.gc, mix(theme.gc, 62, "#2a0d02")];
    return (
      <>
        <SheetHead title="Your rings" />
        <Txt size={14} color={theme.muted}>Pick what each ring tracks, and whether they race last week or last month.</Txt>
        <Seg options={[["w", "Weekly"], ["m", "Monthly"]]} value={k.per || gymPeriod()} a="gr-per" />
        {SL.map((l, i) => (
          <View key={l} style={{ gap: 8, marginBottom: 8 }}>
            <Row gap={8}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SC[i] }} />
              <Txt w={700}>{l}</Txt>
            </Row>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {Object.entries(RING_OPTS).map(([key, o]: any) => {
                const j = v.indexOf(key),
                  taken = j > -1 && j !== i;
                if (taken) {
                  return (
                    <View key={key} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: theme.cell, opacity: 0.55 }}>
                      <Txt size={13}>{o.n}</Txt>
                      <Txt size={11} color={theme.muted}>{["Inner", "Middle", "Outer"][j]}</Txt>
                    </View>
                  );
                }
                return (
                  <Btn key={key} a="gr-pick" v={`${i}:${key}`} accessibilityState={{ selected: v[i] === key }} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: v[i] === key ? theme.ink : theme.line, backgroundColor: v[i] === key ? theme.ink : theme.surface }}>
                    <Txt size={13} color={v[i] === key ? theme.bg : theme.ink}>{o.n}</Txt>
                  </Btn>
                );
              })}
            </View>
            <Txt size={12} color={theme.muted}>{RING_OPTS[v[i]]?.d}</Txt>
          </View>
        ))}
        <Txt size={12} color={theme.muted}>Greyed-out stats are on another ring. Change that ring first to free them up.</Txt>
        <SheetActions
          right={
            <>
              <GhostBtn a="gr-reset" label="Reset" />
              <PrimaryBtn a="gr-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- chnew ---- */
  if (k.type === "chnew") {
    const T = CH_TYPES[k.ct];
    return (
      <>
        <SheetHead title="New challenge" />
        <Field label="Quick start">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {CH_TPL.map((t: any, i: number) => (
              <Btn key={i} a="chn-tpl" v={i} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface2 }}>
                <Icon name={t[1]} size={16} color={theme.ink} />
                <Txt size={13}>{t[0]}</Txt>
              </Btn>
            ))}
          </View>
        </Field>
        <Field label="Name">
          <DraftInput value={k.name || ""} onChange={(t: string) => setDraft("name", t)} maxLength={40} placeholder="e.g. Guitar every day" />
        </Field>
        <Field label="Icon">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {CH_ICONS.map((n: string) => (
              <Btn key={n} a="chn-icon" v={n} accessibilityState={{ selected: k.icon === n }} style={{ width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: k.icon === n ? theme.accent : "transparent", backgroundColor: k.icon === n ? theme.accentSoft : theme.surface2 }}>
                <Icon name={n} size={18} color={k.icon === n ? theme.accent : theme.ink} />
              </Btn>
            ))}
          </View>
        </Field>
        <Field label="What counts each day">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {Object.entries(CH_TYPES).map(([t, [l]]: any) => (
              <Btn key={t} a="chn-type" v={t} accessibilityState={{ selected: k.ct === t }} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: k.ct === t ? theme.ink : theme.surface, borderWidth: 1, borderColor: k.ct === t ? theme.ink : theme.line }}>
                <Txt size={13} color={k.ct === t ? theme.bg : theme.ink}>{l}</Txt>
              </Btn>
            ))}
          </View>
          {k.ct === "tick" ? (
            <Txt size={12} color={theme.muted}>Just tick it off each day.</Txt>
          ) : (
            <>
              <Row gap={8}>
                <DraftInput value={k.target != null ? String(k.target) : ""} onChange={(t: string) => setDraft("target", t)} keyboardType="decimal-pad" placeholder="Target" style={{ flex: 1 }} />
                <DraftInput value={k.unit || T[1]} onChange={(t: string) => setDraft("unit", t)} maxLength={10} placeholder={T[1]} style={{ flex: 1 }} />
              </Row>
              <Txt size={12} color={theme.muted}>Daily target, e.g. 5 km, 60 sec, 100 reps.</Txt>
            </>
          )}
        </Field>
        <Field label="Length">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {[7, 14, 21, 30, 60].map((d) => (
              <Btn key={d} a="chn-days" v={d} accessibilityState={{ selected: k.days === d }} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: k.days === d ? theme.ink : theme.surface, borderWidth: 1, borderColor: k.days === d ? theme.ink : theme.line }}>
                <Txt size={13} color={k.days === d ? theme.bg : theme.ink}>{d} days</Txt>
              </Btn>
            ))}
          </View>
          <Txt size={12} color={theme.muted}>Starts today. Miss one day a week and it's held for you. Finish at 90%+ to win.</Txt>
        </Field>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="ch-create" label="Start challenge" />
            </>
          }
        />
      </>
    );
  }

  /* ---- chlog ---- */
  if (k.type === "chlog") {
    const c = S.challenges[k.id];
    return (
      <>
        <SheetHead title={esc(c.name)} />
        <Txt size={14} color={theme.muted}>Today's {c.type === "time" ? "time" : c.type === "dist" ? "distance" : "total"}. Target {chFmt(c, c.target)}.</Txt>
        <Row gap={8} style={{ alignItems: "center" }}>
          <DraftInput value={k.val != null ? String(k.val) : ""} onChange={(t: string) => setDraft("val", t)} keyboardType="decimal-pad" placeholder="0" style={{ flex: 1, minHeight: 56, fontSize: 28 }} />
          <Txt w={700} size={16}>{esc(c.unit || "")}</Txt>
        </Row>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="chl-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- chmenu ---- */
  if (k.type === "chmenu") {
    const A = chActive(),
      P = chList().filter((c: any) => c.archived);
    return (
      <>
        <SheetHead title="Challenges" />
        {A.length ? (
          <>
            <Txt w={700} size={13} color={theme.muted}>Running</Txt>
            {A.map((c: any) => {
              const s = chState(c);
              return (
                <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.line }}>
                  <Icon name={c.icon || "target"} size={18} color={theme.ink} />
                  <View style={{ flex: 1 }}>
                    <Txt>{esc(c.name)}</Txt>
                    <Txt size={12} color={theme.muted}>Day {s.day} of {c.days} · {Math.round(s.pct * 100)}%</Txt>
                  </View>
                  <Btn a="chm-del" id={c.id} accessibilityLabel="Delete challenge" style={{ minWidth: 34, height: 30, borderRadius: 9, borderWidth: 1, borderColor: k.arm === c.id ? "#D64545" : theme.line, backgroundColor: k.arm === c.id ? "#D64545" : "transparent", paddingHorizontal: 8, alignItems: "center", justifyContent: "center" }}>
                    {k.arm === c.id ? <Txt w={800} size={12} color="#fff">Delete?</Txt> : <Icon name="trash-2" size={15} color={theme.muted} />}
                  </Btn>
                </View>
              );
            })}
          </>
        ) : null}
        <PrimaryBtn a="ch-new" disabled={A.length >= CH_MAX} icon="plus" label={`New challenge${A.length >= CH_MAX ? " (max 3 at once)" : ""}`} style={{ alignSelf: "stretch" }} />
        <Row gap={6} style={{ marginTop: 8 }}>
          <Icon name="trophy" size={16} color={theme.goldB} />
          <Txt w={700}>Trophy case</Txt>
        </Row>
        {P.length ? (
          P.map((c: any) => {
            const s = chState(c);
            return (
              <View key={c.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.line }}>
                <Icon name={s.win ? "trophy" : c.icon || "target"} size={18} color={s.win ? theme.goldB : theme.ink} />
                <View style={{ flex: 1 }}>
                  <Txt>{esc(c.name)}</Txt>
                  <Txt size={12} color={theme.muted}>{c.days} days · {Math.round(s.pct * 100)}%{s.win ? " · Won" : ""}</Txt>
                </View>
              </View>
            );
          })
        ) : (
          <Txt size={14} color={theme.muted}>Finished challenges land here.</Txt>
        )}
        <SheetActions right={<PrimaryBtn a="close" label="Done" />} />
      </>
    );
  }

  /* ---- widgets ---- */
  if (k.type === "widgets") {
    const L = k.list,
      av = Object.keys(WIDGETS).filter((w) => !L.includes(w));
    return (
      <>
        <SheetHead title="Home widgets" />
        <Txt size={14} color={theme.muted}>Shown under the Habits and Gym buttons, top to bottom.</Txt>
        <View style={{ gap: 6 }}>
          {L.length ? (
            L.map((w: string, i: number) => (
              <View key={w} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 8, borderRadius: 12, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface2 }}>
                <Icon name={WIDGETS[w][1]} size={18} color={theme.ink} />
                <View style={{ flex: 1 }}>
                  <Txt w={700} size={14}>{WIDGETS[w][0]}</Txt>
                  <Txt size={11.5} color={theme.muted}>{WIDGETS[w][2]}</Txt>
                </View>
                <IconBtn icon="chevron-up" a="wds-up" v={i} disabled={!i} label="Move up" size={32} />
                <IconBtn icon="chevron-down" a="wds-down" v={i} disabled={i >= L.length - 1} label="Move down" size={32} />
                <IconBtn icon="minus" a="wds-rm" v={w} label="Remove" size={32} style={{ borderColor: "#E5534B" }} />
              </View>
            ))
          ) : (
            <Txt size={14} color={theme.muted}>No widgets yet. Add some below.</Txt>
          )}
        </View>
        {av.length ? (
          <>
            <Txt w={700} size={13} color={theme.muted} style={{ marginTop: 8 }}>Add a widget</Txt>
            <View style={{ gap: 6 }}>
              {av.map((w) => (
                <Btn key={w} a="wds-add" v={w} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 8, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: theme.line }}>
                  <Icon name={WIDGETS[w][1]} size={18} color={theme.ink} />
                  <View style={{ flex: 1 }}>
                    <Txt w={700} size={14}>{WIDGETS[w][0]}</Txt>
                    <Txt size={11.5} color={theme.muted}>{WIDGETS[w][2]}</Txt>
                  </View>
                  <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: theme.accent, alignItems: "center", justifyContent: "center" }}>
                    <Icon name="plus" size={16} color={theme.onAccent} />
                  </View>
                </Btn>
              ))}
            </View>
          </>
        ) : null}
        <SheetActions
          right={
            <>
              <GhostBtn a="wds-reset" label="Reset" />
              <PrimaryBtn a="wds-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- cdsteps ---- */
  if (k.type === "cdsteps") {
    return (
      <>
        <SheetHead title="Steps" />
        <Field label="Day">
          <DraftInput value={k.date} onChange={(t: string) => setDraft("date", t)} placeholder="YYYY-MM-DD" />
        </Field>
        <Field label="Steps">
          <DraftInput value={k.steps != null ? String(k.steps) : ""} onChange={(t: string) => setDraft("steps", t)} keyboardType="number-pad" placeholder="0" style={{ minHeight: 56, fontSize: 28 }} />
        </Field>
        <Field label="Daily step goal">
          <DraftInput value={k.goal != null ? String(k.goal) : String(stepGoal())} onChange={(t: string) => setDraft("goal", t)} keyboardType="number-pad" />
          <Txt size={12} color={theme.muted}>Each 1,000 steps is a segment on the inner blue ring.</Txt>
        </Field>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="cds-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- cdrun ---- */
  if (k.type === "cdrun") {
    return (
      <>
        <SheetHead title={k.id ? "Edit session" : "Log a run"} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {Object.entries(CD_TYPES).map(([t, [l, i]]: any) => (
            <Btn key={t} a="cdr-type" v={t} accessibilityState={{ selected: k.ct === t }} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: k.ct === t ? theme.ink : theme.surface, borderWidth: 1, borderColor: k.ct === t ? theme.ink : theme.line }}>
              <Icon name={i} size={16} color={k.ct === t ? theme.bg : theme.ink} />
              <Txt size={13} color={k.ct === t ? theme.bg : theme.ink}>{l}</Txt>
            </Btn>
          ))}
        </View>
        <Field label="Date"><DraftInput value={k.rd || keyOf(today())} onChange={(t: string) => setDraft("rd", t)} /></Field>
        <Field label="Distance (km)"><DraftInput value={k.km != null ? String(k.km) : ""} onChange={(t: string) => setDraft("km", t)} keyboardType="decimal-pad" placeholder="5.0" /></Field>
        <Field label="Time">
          <Row gap={8}>
            <DraftInput value={k.h != null ? String(k.h) : ""} onChange={(t: string) => setDraft("h", t)} keyboardType="number-pad" placeholder="h" style={{ flex: 1 }} />
            <DraftInput value={k.m != null ? String(k.m) : ""} onChange={(t: string) => setDraft("m", t)} keyboardType="number-pad" placeholder="min" style={{ flex: 1 }} />
            <DraftInput value={k.s != null ? String(k.s) : ""} onChange={(t: string) => setDraft("s", t)} keyboardType="number-pad" placeholder="sec" style={{ flex: 1 }} />
          </Row>
        </Field>
        <SheetActions
          left={k.id ? <GhostBtn a="cdr-del" danger armed={!!k.arm} label={k.arm ? "Tap again to delete" : "Delete"} /> : null}
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="cdr-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- rings ---- */
  if (k.type === "rings") {
    const L = k.tracks;
    const step = (f: string, lbl: string, val: any, sub: string) => (
      <View key={f} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
        <View style={{ flex: 1 }}>
          <Txt w={700}>{lbl}</Txt>
          <Txt size={12} color={theme.muted}>{sub}</Txt>
        </View>
        <Row gap={6}>
          <IconBtn icon="minus" a="rg-step" v={`${f}:-1`} label="Less" size={32} />
          <Txt w={800} size={16} style={{ minWidth: 36, textAlign: "center" }}>{val}</Txt>
          <IconBtn icon="plus" a="rg-step" v={`${f}:1`} label="More" size={32} />
        </Row>
      </View>
    );
    return (
      <>
        <SheetHead title="Ring goals" />
        <Txt size={14} color={theme.muted}>Light rings = today, dark rings = this week. Set what fills the weekly rings.</Txt>
        <Txt w={700} size={13} color={theme.muted}>Weekly goals</Txt>
        {L.includes("gym") ? step("gym", "Gym", k.gym, "sessions a week") : null}
        {L.includes("habits") ? step("habDays", "Habits", k.habDays, "days won (60% of habits)") : null}
        {L.includes("steps") ? step("stepDays", "Steps", k.stepDays, `days hitting ${stepGoal().toLocaleString("en-GB")} steps`) : null}
        {L.includes("focus") ? step("focusH", "Focus", k.focusH + "h", `hours a week · ${fmtMin(Math.max(15, Math.round((k.focusH * 60) / 7 / 15) * 15))} a day`) : null}
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="rg-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- fcnew / fcrun / fcdone ---- */
  if (k.type === "fcnew") {
    return (
      <>
        <SheetHead title="Focus" />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Btn a="fc-mode" v="timer" accessibilityState={{ selected: k.mode === "timer" }} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", height: 44, borderRadius: 12, backgroundColor: k.mode === "timer" ? theme.ink : theme.surface, borderWidth: 1, borderColor: theme.line }}>
            <Icon name="timer" size={18} color={k.mode === "timer" ? theme.bg : theme.ink} />
            <Txt color={k.mode === "timer" ? theme.bg : theme.ink}>Timer</Txt>
          </Btn>
          <Btn a="fc-mode" v="watch" accessibilityState={{ selected: k.mode === "watch" }} style={{ flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", height: 44, borderRadius: 12, backgroundColor: k.mode === "watch" ? theme.ink : theme.surface, borderWidth: 1, borderColor: theme.line }}>
            <Icon name="play" size={18} color={k.mode === "watch" ? theme.bg : theme.ink} />
            <Txt color={k.mode === "watch" ? theme.bg : theme.ink}>Stopwatch</Txt>
          </Btn>
        </View>
        {k.mode === "timer" ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {[15, 25, 30, 45, 60, 90].map((m) => (
              <Btn key={m} a="fc-dur" v={m} accessibilityState={{ selected: k.dur === m }} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: k.dur === m ? theme.ink : theme.surface, borderWidth: 1, borderColor: theme.line }}>
                <Txt color={k.dur === m ? theme.bg : theme.ink}>{m} min</Txt>
              </Btn>
            ))}
          </View>
        ) : (
          <Txt size={12} color={theme.muted}>Counts up until you stop it.</Txt>
        )}
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="fc-start" icon="play" label="Start" />
            </>
          }
        />
      </>
    );
  }
  if (k.type === "fcrun") {
    const r = focusRun();
    return (
      <>
        <SheetHead title="Focusing" />
        <View style={{ alignItems: "center", gap: 6, paddingVertical: 24 }}>
          <Txt d w={900} size={48}>{r ? fcClock(r) : "0:00"}</Txt>
          <Txt size={13} color={theme.muted}>{r && r.mode === "timer" ? "left" : "elapsed"}{r && r.paused ? " · paused" : ""}</Txt>
        </View>
        <SheetActions
          left={<GhostBtn a="fc-cancel" danger armed={!!k.arm} label={k.arm ? "Tap again to discard" : "Discard"} />}
          right={
            <>
              <GhostBtn a="fc-pause" icon={r && r.paused ? "play" : "pause"} label={r && r.paused ? "Resume" : "Pause"} />
              <PrimaryBtn a="fc-stop" label="Finish" />
            </>
          }
        />
      </>
    );
  }
  if (k.type === "fcdone") {
    const x = FC().sessions[k.id];
    return (
      <>
        <SheetHead title={`Nice — ${fmtMin(((x && x.sec) || 0) / 60)} of focus`} closeA="fc-note-save" />
        <Field label="What did you focus on?">
          <DraftInput value={k.note || (x && x.note) || ""} onChange={(t: string) => setDraft("note", t)} maxLength={80} placeholder="e.g. Guitar scales, app specs…" />
        </Field>
        <SheetActions right={<PrimaryBtn a="fc-note-save" label="Save" />} />
      </>
    );
  }

  /* ---- tdhist ---- */
  if (k.type === "tdhist") {
    const L = [...(S.todoHist || [])].sort((a: any, b: any) => (b.doneAt || "").localeCompare(a.doneAt || ""));
    let last = "";
    return (
      <>
        <SheetHead title="Completed" />
        {L.length ? (
          <View style={{ maxHeight: 400 }}>
            {L.map((h: any) => {
              const d = h.doneAt ? parse(h.doneAt) : null,
                lab = d ? `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MON[d.getMonth()]}` : "Earlier",
                hd = lab !== last;
              last = lab;
              return (
                <View key={h.id}>
                  {hd ? <Txt w={900} size={11} caps ls={1.2} color={theme.muted} style={{ marginTop: 12, marginBottom: 4 }}>{lab}</Txt> : null}
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: theme.line }}>
                    <View style={{ width: 20, height: 20, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: mix(theme.hc, 25, "transparent") }}>
                      <Icon name="check" size={13} color={theme.hc} />
                    </View>
                    <Txt size={14.5} color={theme.muted} style={{ flex: 1, textDecorationLine: "line-through" }}>{esc(h.text)}</Txt>
                    <Btn a="tdh-del" id={h.id} accessibilityLabel="Delete for good" style={{ minWidth: 34, height: 30, borderRadius: 9, borderWidth: 1, borderColor: k.arm === h.id ? "#D64545" : theme.line, backgroundColor: k.arm === h.id ? "#D64545" : "transparent", paddingHorizontal: 8, alignItems: "center", justifyContent: "center" }}>
                      {k.arm === h.id ? <Txt w={800} size={12} color="#fff">Delete?</Txt> : <Icon name="trash-2" size={15} color={theme.muted} />}
                    </Btn>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Txt size={14} color={theme.muted}>Nothing completed yet. Ticked to-dos show up here.</Txt>
        )}
        <SheetActions right={<PrimaryBtn a="close" label="Done" />} />
      </>
    );
  }

  /* ---- gymview ---- */
  if (k.type === "gymview") {
    const v = k.v;
    return (
      <>
        <SheetHead title="Calendar view" />
        <View style={{ gap: 8 }}>
          <Btn a="gv-pick" v="month" accessibilityState={{ selected: v !== "grid" }} style={{ padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: v !== "grid" ? theme.ink : theme.line, gap: 4 }}>
            <Row gap={8}><Icon name="calendar-days" size={18} color={theme.ink} /><Txt w={800}>Month</Txt></Row>
            <Txt size={13} color={theme.muted}>A calendar month. Plan workouts on future days.</Txt>
          </Btn>
          <Btn a="gv-pick" v="grid" accessibilityState={{ selected: v === "grid" }} style={{ padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: v === "grid" ? theme.ink : theme.line, gap: 4 }}>
            <Row gap={8}><Icon name="shapes" size={18} color={theme.ink} /><Txt w={800}>Grid</Txt></Row>
            <Txt size={13} color={theme.muted}>The last 30 days as a grid, like your habits. See how often you've trained.</Txt>
          </Btn>
        </View>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="gv-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- home (with hm drag) ---- */
  if (k.type === "home") {
    const av = homeSort(homeAvail(), k.order),
      on = av.filter((x: string) => !k.hide[x]).length;
    return (
      <>
        <SheetHead title="Edit home screen" />
        <Txt size={14} color={theme.muted}>Choose which sections show as tiles on your home screen. Hidden sections keep all their data.</Txt>
        <View style={{ gap: 4 }}>
          {av.map((x: string, i: number) => (
            <HmRow key={x} x={x} i={i} total={av.length} shown={!k.hide[x]} on={on} draggingId={draggingId} setDraggingId={setDraggingId} />
          ))}
        </View>
        <Hint>Drag the handle or use the arrows to set the order. In the 2×2 grid the first two are the top row.</Hint>
        {on <= 1 ? <Hint>Keep at least one tile on your home screen.</Hint> : null}
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="hm-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- week ---- */
  if (k.type === "week") {
    const nH = active().length,
      full = nH * 7,
      need = Math.max(1, Math.ceil((full * k.habitPct) / 100));
    const off = k.off || {};
    const rk: any = { gym: "g", focusH: "s", habitPct: "h", food: "n" };
    const row = (f: string, lbl: string, val: any, sub: string) => (
      <View key={f} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, opacity: off[rk[f]] ? 0.55 : 1 }}>
        <Btn a="wk-tog" v={rk[f]} accessibilityLabel={`${off[rk[f]] ? "Add" : "Remove"} ${lbl} ${off[rk[f]] ? "to" : "from"} the ring`} style={{ width: 36, height: 22, borderRadius: 11, backgroundColor: off[rk[f]] ? theme.cell : theme.accent, justifyContent: "center", paddingHorizontal: 2 }}>
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: "#fff", alignSelf: off[rk[f]] ? "flex-start" : "flex-end" }} />
        </Btn>
        <View style={{ flex: 1 }}>
          <Txt w={700}>{lbl}</Txt>
          <Txt size={12} color={theme.muted}>{off[rk[f]] ? "Not in your ring" : sub}</Txt>
        </View>
        <Row gap={6}>
          <IconBtn icon="minus" a="wk-step" v={`${f}:-1`} label="Less" size={32} />
          <Txt w={800} style={{ minWidth: 40, textAlign: "center" }}>{val}</Txt>
          <IconBtn icon="plus" a="wk-step" v={`${f}:1`} label="More" size={32} />
        </Row>
      </View>
    );
    return (
      <>
        <SheetHead title="Weekly goals" />
        <Txt size={14} color={theme.muted}>What fills each ring on your This week card. Switch one off to take it out of the ring.</Txt>
        <View>
          {homeHide().gym ? null : row("gym", "Gym sessions", k.gym, "Workouts a week")}
          {homeHide().skills ? null : row("focusH", "Skill focus", k.focusH + "h", "Hours of focus sessions a week")}
          {homeHide().habits ? null : row("habitPct", "Habit ticks", k.habitPct + "%", nH ? `${need} habit tick${need === 1 ? "" : "s"} a week` : "of all ticks this week")}
          {homeHide().food ? null : row("food", "Food on target", k.food, "Days a week your calories hit your target")}
        </View>
        <SheetActions
          left={<GhostBtn a="wk-reset" label="Reset" />}
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="wk-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  /* ---- identity ---- */
  if (k.type === "identity") {
    return (
      <>
        <SheetHead title="Who I'm becoming" />
        <Txt size={14} color={theme.muted}>Picture the person you want to be. What do they do, and how do they live? Your skills are the votes that build this person.</Txt>
        <Field label="Your picture">
          <DraftInput value={k.text} onChange={(t: string) => setDraft("text", t)} multiline maxLength={400} placeholder="e.g. A creative, self-sufficient person who works for themselves and has time for what matters" style={{ minHeight: 120 }} autoFocus={!!k.focus} />
        </Field>
        <SheetActions
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              <PrimaryBtn a="sk-identity-save" label="Save" />
            </>
          }
        />
      </>
    );
  }

  return null;
}

export function SkillSheet() {
  useApp();
  const k = S.skillSheet;
  if (!k) return null;
  return (
    <Sheet c={k.color}>
      <Body />
    </Sheet>
  );
}
