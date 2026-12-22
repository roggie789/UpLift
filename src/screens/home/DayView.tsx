/* Daily view sheet body (prototype dayView + dayNotesCard, 8806–8850). */
import React, { useState } from "react";
import { View, Platform, TextInput } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { S, useApp, keyOf, parse, addDays, today, DAYS, MONTHS, KU } from "../../core";
import {
  homeHide, dayRec, dayRemSort, fmtRemTime, persistDays, dayDone,
} from "../../logic/home";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { IconBtn, Input } from "../../ui/kit";
import { display } from "../../theme/fonts";
import { revealFocusedInput } from "../../ui/keyboard";

let active: any = () => [];
let wList: any = () => [];
let wXP: any = (_w?: any) => 0;
let wVol: any = (_w?: any) => 0;
let fmtKg: any = (v: number) => (Math.round(v * 10) / 10).toLocaleString("en-GB");
let fmtDur: any = (ms: number) => {
  const m = Math.max(0, Math.round(ms / 60000));
  return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
};
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const H = require("../../logic/habits");
  if (H.active) active = H.active;
} catch (_) {}
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const GYM = require("../../logic/gym");
  if (GYM.wList) wList = GYM.wList;
  if (GYM.wXP) wXP = GYM.wXP;
  if (GYM.wVol) wVol = GYM.wVol;
  if (GYM.fmtKg) fmtKg = GYM.fmtKg;
  if (GYM.fmtDur) fmtDur = GYM.fmtDur;
} catch (_) {}

/* FOOD_ON / CRAFT_ON stubs */
const nSucc = (_k?: any): boolean => false;
const nDay = (_k?: any): any[] => [];
const nTot = (_r?: any): any => ({ kcal: 0, p: 0, c: 0, f: 0 });
const F = (): any => ({ goals: { kcal: 0 } });
const nWTot = (_k?: any): number => 0;
const nWGoal = (): number => 0;
const CR = (): any => ({ sessions: {}, skills: {}, run: null });
const crDur = (sec: number): string => {
  const m = Math.round((sec || 0) / 60);
  return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
};

function MealCard({
  color, icon, name, pill, nogo, goV, children,
}: {
  color: string; icon: string; name: string; pill?: string; nogo?: boolean; goV?: string; children?: React.ReactNode;
}) {
  const t = useT();
  const headBg = { backgroundImage: `linear-gradient(90deg, ${mix(color, 16, t.surface)}, ${mix(color, 5, t.surface)})` } as any;
  const head = (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 9, minHeight: 40, paddingVertical: 10, paddingHorizontal: 12, marginHorizontal: -6, marginLeft: -12, borderBottomWidth: 1.5, borderBottomColor: mix(color, 30, t.line) }, headBg]}>
      <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: color, alignItems: "center", justifyContent: "center", boxShadow: `0px 2px 0px ${mix(color, 55, "#000")}` }}>
        <Icon name={icon} size={20} color="#fff" />
      </View>
      <Txt d w={900} size={18} caps numberOfLines={1} style={{ flex: 1, ...display(900) }}>{name}</Txt>
      {pill ? (
        <View style={{ paddingVertical: 4, paddingHorizontal: 9, borderRadius: 99, backgroundColor: mix(color, 14, t.surface) }}>
          <Txt w={800} size={12.5} color={color}>{pill}</Txt>
        </View>
      ) : null}
      {!nogo ? <Icon name="chevron-right" size={18} color={t.muted} /> : null}
    </View>
  );
  return (
    <View style={{ backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, borderRadius: 14, paddingLeft: 12, paddingRight: 6, paddingBottom: 6, marginTop: 10, overflow: "hidden" }}>
      {nogo ? head : (
        <Btn a="day-go" v={goV} style={{ padding: 0 }} accessibilityLabel={`Open ${name}`}>
          {head}
        </Btn>
      )}
      {children}
    </View>
  );
}

function DvRow({ left, title, sub, right }: { left: React.ReactNode; title: string; sub?: string; right?: React.ReactNode }) {
  const t = useT();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, paddingRight: 8, borderTopWidth: 1, borderTopColor: t.line }}>
      {left}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt w={800} size={15} numberOfLines={2}>{title}</Txt>
        {sub ? <Txt size={12.5} color={t.muted}>{sub}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

/** Notes & reminders card (prototype dayNotesCard). */
export function dayNotesCard(k: string) {
  return <DayNotesCard k={k} />;
}

function DayNotesCard({ k }: { k: string }) {
  useApp();
  const t = useT();
  const r = dayRec(k);
  const R = dayRemSort(r.rem || []);
  const open = R.filter((x: any) => !x.done).length;
  const [note, setNote] = useState(() => (dayRec(k).note || ""));
  const [rin, setRin] = useState(() => S._dvRin || "");
  const [rtime, setRtime] = useState(() => S._dvRtime || "");
  const [showTime, setShowTime] = useState(false);
  const [dayKey, setDayKey] = useState(k);
  if (dayKey !== k) {
    setDayKey(k);
    setNote(dayRec(k).note || "");
    setRin(S._dvRin || "");
    setRtime(S._dvRtime || "");
  }

  return (
    <MealCard color={t.accent} icon="sticky-note" name="Notes & reminders" pill={R.length ? `${open} open` : undefined} nogo>
      <View style={{ padding: 10, paddingBottom: 12, gap: 8 }}>
        <TextInput
          value={note}
          onChangeText={(v) => {
            const next = v.slice(0, 600);
            setNote(next);
            const cur = { ...dayRec(k), note: next };
            S.days = { ...(S.days || {}), [k]: cur };
            persistDays();
          }}
          multiline
          maxLength={600}
          placeholder="Add a note for this day…"
          placeholderTextColor={t.faint}
          accessibilityLabel="Note for this day"
          onFocus={() => revealFocusedInput()}
          style={{
            minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: t.line,
            backgroundColor: t.surface2, color: t.ink, fontSize: 15, lineHeight: 21,
            paddingHorizontal: 12, paddingVertical: 10, textAlignVertical: "top",
          }}
        />
        {R.map((x: any) => (
          <View key={x.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, opacity: x.done ? 0.85 : 1 }}>
            <Btn
              a="dv-rtog" v={k} id={x.id}
              accessibilityLabel={`${x.done ? "Mark not done" : "Mark done"}: ${x.text}`}
              style={{
                width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center",
                backgroundColor: x.done ? t.hc : mix(t.accent, 18, "transparent"),
              }}
            >
              <Icon name={x.done ? "check" : "bell"} size={17} color={x.done ? "#fff" : t.accentInk} />
            </Btn>
            <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center" }}>
              {x.time ? <Txt w={900} size={15} color={t.accentInk}>{fmtRemTime(x.time)} </Txt> : null}
              <Txt
                w={700} size={15}
                color={x.done ? t.muted : t.ink}
                style={{ textDecorationLine: x.done ? "line-through" : "none" }}
              >{x.text}</Txt>
            </View>
            <Btn a="dv-rdel" v={k} id={x.id} accessibilityLabel={`Delete reminder ${x.text}`} style={{ width: 30, height: 30, alignItems: "center", justifyContent: "center" }}>
              <Icon name="x" size={16} color={t.faint} />
            </Btn>
          </View>
        ))}
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
          <Input
            value={rin}
            onChangeText={(v) => { S._dvRin = v; setRin(v); }}
            maxLength={80}
            placeholder="Add a reminder"
            accessibilityLabel="New reminder"
            returnKeyType="done"
            onSubmitEditing={() => dayDone()}
            style={{ flex: 1, height: 42, minHeight: 42 }}
          />
          <Btn
            onPress={() => setShowTime(true)}
            accessibilityLabel="Reminder time (optional)"
            style={{
              height: 42, minWidth: 72, paddingHorizontal: 10, borderRadius: 12,
              borderWidth: 1.5, borderColor: t.line, backgroundColor: t.surface2,
              alignItems: "center", justifyContent: "center",
            }}
          >
            <Txt size={14} color={rtime ? t.ink : t.faint}>{rtime || "Time"}</Txt>
          </Btn>
          <Btn a="dv-radd" v={k} accessibilityLabel="Add reminder" style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: t.accent, alignItems: "center", justifyContent: "center" }}>
            <Icon name="plus" size={22} color="#fff" />
          </Btn>
        </View>
        {showTime ? (
          <DateTimePicker
            value={(() => {
              const d = new Date();
              if (rtime && /^\d{1,2}:\d{2}$/.test(rtime)) {
                const [h, m] = rtime.split(":").map(Number);
                d.setHours(h, m, 0, 0);
              }
              return d;
            })()}
            mode="time"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(_, d) => {
              setShowTime(Platform.OS === "ios");
              if (d) {
                const tm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
                S._dvRtime = tm;
                setRtime(tm);
              }
            }}
          />
        ) : null}
      </View>
    </MealCard>
  );
}

/** Daily view body for skill-sheet type "day" (prototype dayView). */
export function dayView(k: string) {
  return <DayViewBody k={k} />;
}

function DayViewBody({ k }: { k: string }) {
  useApp();
  const t = useT();
  const HH = homeHide();
  const d = parse(k);
  const tk = keyOf(today());
  const fut = k > tk;
  const ws = wList().filter((w: any) => keyOf(new Date(w.end)) === k);
  const hd = active().filter((h: any) => (h.days || []).includes(k));
  const tot = nTot(nDay(k));
  const win = nSucc(k);
  const wat = nWTot(k);
  const wg = nWGoal();
  const ss = Object.values(CR().sessions).filter((x: any) => (x.end || x.start || "").slice(0, 10) === k) as any[];
  const sec = ss.reduce((a: number, x: any) => a + (+x.sec || 0), 0);
  const je = ((S.journal && S.journal.entries) || []).filter((e: any) => e.date === k && ((e.title || "").trim() || (e.text || "").trim()));
  const td = [
    ...(S.todos || []).filter((x: any) => x.done && x.doneAt === k),
    ...(S.todoHist || []).filter((x: any) => x.doneAt === k && !(S.todos || []).some((y: any) => y.id === x.id)),
  ];

  type Part = { key: string; name: string; c: string; icon: string; pill: string; nogo?: boolean; goV?: string; rows: React.ReactNode };
  const parts: Part[] = [];

  if (!HH.gym && ws.length) {
    parts.push({
      key: "gym", name: "Gym", c: t.gc, icon: "dumbbell",
      pill: `${ws.reduce((a: number, w: any) => a + wXP(w), 0).toLocaleString("en-GB")} XP`,
      goV: "gym",
      rows: ws.map((w: any) => {
        const reps = (w.exercises || []).reduce((n: number, x: any) => n + (x.sets || []).filter((s: any) => s.done).reduce((m: number, s: any) => m + (+s.reps || 0), 0), 0);
        const vol = Math.round(wVol(w));
        return (
          <DvRow
            key={w.id || w.end}
            left={<View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: mix(t.gc, 14, t.surface), alignItems: "center", justifyContent: "center" }}><Icon name="zap" size={16} color={t.gc} /></View>}
            title={w.name || "Workout"}
            sub={`${fmtDur(new Date(w.end).getTime() - new Date(w.start).getTime())} · ${w.sets} sets${reps ? ` · ${reps} reps` : ""}`}
            right={vol ? <Txt w={700} size={13}>{fmtKg(vol)} <Txt size={11} color={t.muted}>{KU()}</Txt></Txt> : null}
          />
        );
      }),
    });
  }
  if (!HH.habits && hd.length) {
    parts.push({
      key: "habits", name: "Habits", c: t.hc, icon: "habit-box",
      pill: `${hd.length} done`, goV: "habits",
      rows: hd.map((h: any) => {
        const hc = h.color || t.hc;
        return (
          <DvRow
            key={h.id}
            left={<View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: hc, borderWidth: 2, borderColor: hc, alignItems: "center", justifyContent: "center" }}><Icon name={h.icon || "check"} size={15} color="#fff" /></View>}
            title={h.name}
            right={<View style={{ width: 26, alignItems: "center" }}><Icon name="check" size={18} color={t.hc} /></View>}
          />
        );
      }),
    });
  }
  if (!HH.food && (tot.kcal || wat)) {
    parts.push({
      key: "food", name: "Food", c: t.nc, icon: "utensils",
      pill: tot.kcal ? `${tot.kcal.toLocaleString("en-GB")} kcal` : "Water", goV: "food",
      rows: (
        <>
          {tot.kcal ? (
            <DvRow
              left={<View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: mix(t.nc, 14, t.surface), alignItems: "center", justifyContent: "center" }}><Icon name={win ? "check" : "flame"} size={16} color={t.nc} /></View>}
              title={win ? "On target" : `${tot.kcal.toLocaleString("en-GB")} kcal logged`}
              sub={`P ${Math.round(tot.p || 0)}g · C ${Math.round(tot.c || 0)}g · F ${Math.round(tot.f || 0)}g`}
            />
          ) : null}
          {wat ? (
            <DvRow
              left={<View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: mix(t.nc, 14, t.surface), alignItems: "center", justifyContent: "center" }}><Icon name="glass-water" size={16} color={t.nc} /></View>}
              title={`${(wat / 1000).toFixed(1)} L water`}
              sub={wat >= wg && wg ? "Goal hit" : `of ${(wg / 1000).toFixed(1)} L`}
            />
          ) : null}
        </>
      ),
    });
  }
  if (!HH.skills && ss.length) {
    const bySkill: Record<string, number> = {};
    ss.forEach((x: any) => { bySkill[x.skill] = (bySkill[x.skill] || 0) + (+x.sec || 0); });
    parts.push({
      key: "craft", name: "Skills", c: t.kc, icon: "sparkles",
      pill: crDur(sec), goV: "craft",
      rows: Object.entries(bySkill).map(([id, v]) => {
        const sk = CR().skills[id];
        const col = (sk && sk.color) || t.kc;
        return (
          <DvRow
            key={id}
            left={<View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: mix(col, 14, t.surface), alignItems: "center", justifyContent: "center" }}><Icon name={(sk && sk.icon) || "sparkles"} size={16} color={col} /></View>}
            title={sk ? sk.name : "Skill"}
            right={<Txt w={700} size={13}>{crDur(v)}</Txt>}
          />
        );
      }),
    });
  }
  if (td.length) {
    parts.push({
      key: "todo", name: "To-dos done", c: t.accent, icon: "check",
      pill: String(td.length), nogo: true,
      rows: td.map((x: any) => (
        <DvRow
          key={x.id}
          left={<View style={{ width: 30, height: 30, borderRadius: 9, backgroundColor: t.hc, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={15} color="#fff" /></View>}
          title={x.text}
        />
      )),
    });
  }
  if (je.length) {
    parts.push({
      key: "note", name: "Notebook", c: t.accent, icon: "book-open",
      pill: je.length > 1 ? `${je.length} pages` : "", nogo: true,
      rows: je.map((e: any) => (
        <Btn key={e.id} a="jr-open" v={e.id} style={{ flexDirection: "column", alignItems: "flex-start", gap: 2, paddingVertical: 10, paddingRight: 8, borderTopWidth: 1, borderTopColor: t.line }}>
          {e.title ? <Txt w={800} size={15}>{e.title}</Txt> : null}
          <Txt size={14} color={t.muted} numberOfLines={3}>{(e.text || "").replace(/\n/g, " ")}</Txt>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 }}>
            <Icon name="book-open" size={14} color={t.accentInk} />
            <Txt w={800} size={12.5} color={t.accentInk}>Open page</Txt>
          </View>
        </Btn>
      )),
    });
  }

  const title = k === tk ? "Today" : k === keyOf(addDays(today(), -1)) ? "Yesterday" : `${DAYS[d.getDay()]}`;
  const sum = parts.length ? `${parts.length} thing${parts.length === 1 ? "" : "s"} done` : fut ? "Coming up" : "Nothing logged";
  const navDisabled = k >= keyOf(addDays(today(), 365));

  return (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <IconBtn icon="chevron-left" a="day-nav" v="-1" label="Previous day" />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Txt w={650} size={12} caps ls={0.7} color={t.muted}>{d.getDate()} {MONTHS[d.getMonth()]}</Txt>
          <Txt d w={800} size={22}>{title}</Txt>
        </View>
        <IconBtn icon="chevron-right" a="day-nav" v="1" label="Next day" disabled={navDisabled} style={navDisabled ? { opacity: 0.3 } : undefined} />
        <IconBtn icon="x" a="close" label="Close" />
      </View>

      <DayNotesCard k={k} />

      {!fut ? (
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, backgroundColor: t.surface2, borderWidth: 1.5, borderColor: t.line }}>
          <Txt d w={900} size={17} caps ls={0.3}>{sum}</Txt>
          {parts.length ? (
            <View style={{ flexDirection: "row", gap: 6 }}>
              {parts.map((x) => (
                <View key={x.key} style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: x.c, alignItems: "center", justifyContent: "center" }}>
                  <Icon name={x.icon} size={15} color="#fff" />
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {parts.length ? parts.map((x) => (
        <MealCard key={x.key} color={x.c} icon={x.icon} name={x.name} pill={x.pill} nogo={x.nogo} goV={x.goV}>
          {x.rows}
        </MealCard>
      )) : fut ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 2, marginHorizontal: 4 }}>
          <Icon name="calendar-days" size={17} color={t.muted} />
          <Txt size={13.5} w={650} color={t.muted} style={{ flex: 1 }}>Plan ahead: notes and reminders you add here show up on the day.</Txt>
        </View>
      ) : (
        <View style={{ alignItems: "center", gap: 8, paddingVertical: 30, paddingHorizontal: 16 }}>
          <Icon name="moon" size={34} color={t.faint} />
          <Txt w={700} size={16} color={t.ink}>Nothing logged this day</Txt>
          <Txt size={13.5} color={t.muted} center style={{ lineHeight: 19 }}>Workouts, habits, food, focus time, ticked to-dos and notebook pages show up here.</Txt>
        </View>
      )}
    </>
  );
}
