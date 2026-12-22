/* Gym sub-pages: stats, exercises, BW, start, ring history (prototype 6724–6758). */
import React from "react";
import { View } from "react-native";
import { Page } from "../../app/Page";
import { S, G, useApp } from "../../core/state";
import { today, keyOf, parse, DAYS, MON, MONTHS } from "../../core/dates";
import { esc } from "../../core/util";
import { KU, UF } from "../../core/settings";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { Seg, Empty, Menu, MRow, Field, Input, PrimaryBtn, Card, SecHead, Hint } from "../../ui/kit";
import { SvgXml } from "react-native-svg";
import { GymHead } from "./GymHead";
import { StrengthBtn } from "./StrengthUI";
import {
  allStats,
  exAgg,
  gymRings,
  RING_OPTS,
  ringStats,
  ringVal,
  gymRingMonthSVG,
  tplColor,
} from "../../logic/gymStats";
import { wList } from "../../logic/gym";

function gymFmt() {
  try {
    const g = require("../../logic/gym");
    return {
      fmtKg: g.fmtKg || ((v: number) => (Math.round(v * UF() * 10) / 10).toLocaleString("en-GB")),
      fmtDur: g.fmtDur || ((ms: number) => {
        const m = Math.max(0, Math.round(ms / 60000));
        return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
      }),
      fmtSet: g.fmtSet || ((name: string, kg: any, reps: any) => `${kg} × ${reps}`),
      wXP: g.wXP || (() => 0),
      achLevels: g.achLevels || (() => ({})),
      ACH: g.ACH || [],
      tList: g.tList || (() => Object.values(G().templates || {})),
    };
  } catch {
    return {
      fmtKg: (v: number) => (Math.round(v * UF() * 10) / 10).toLocaleString("en-GB"),
      fmtDur: (ms: number) => {
        const m = Math.max(0, Math.round(ms / 60000));
        return m < 60 ? m + " min" : Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
      },
      fmtSet: (_n: string, kg: any, reps: any) => `${kg} × ${reps}`,
      wXP: () => 0,
      achLevels: () => ({}),
      ACH: [] as any[],
      tList: () => Object.values(G().templates || {}) as any[],
    };
  }
}

function homeHabitStatsNode() {
  try {
    const h = require("../../logic/home");
    if (typeof h.homeHabitStats === "function") {
      const r = h.homeHabitStats();
      if (r && typeof r !== "string") return r;
    }
  } catch (_) {}
  return null;
}

function StatCell({ v, label, accent }: { v: React.ReactNode; label: string; accent?: boolean }) {
  const t = useT();
  return (
    <View style={{ width: "33.333%" as any, padding: 12, borderRightWidth: 1, borderBottomWidth: 1, borderColor: t.line, gap: 2 }}>
      <Txt d w={800} size={20} color={accent ? t.accent : t.ink} style={{ fontVariant: ["tabular-nums"] }}>
        {v}
      </Txt>
      <Txt size={12} color={t.muted}>
        {label}
      </Txt>
    </View>
  );
}

export function StatsPage() {
  useApp();
  const t = useT();
  const { fmtKg, fmtDur, wXP, achLevels, ACH } = gymFmt();
  const a = allStats();
  const ws = wList();
  const bw = (G().bw || []).slice().sort((x: any, y: any) => y.d.localeCompare(x.d))[0];
  const prCount = ws.reduce((n: number, w: any) => n + (w.prs || []).length, 0);
  const earned = Object.values(achLevels(ws)).filter(Boolean).length;
  const exN = new Set(ws.flatMap((w: any) => (w.exercises || []).map((x: any) => x.name))).size;
  const monthN = ws.filter((w: any) => (w.end || "").slice(0, 7) === keyOf(today()).slice(0, 7)).length;
  const nextBonus = (1 + 0.05 * (monthN + 1)).toFixed(2);

  return (
    <Page>
      <GymHead title="Stats" back="home" />
      <StrengthBtn />
      <SecHead title="Gym · all-time" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: "hidden" }}>
        <StatCell v={a.sessions} label="Sessions" />
        <StatCell v={a.sets.toLocaleString("en-GB")} label="Sets" />
        <StatCell v={a.reps.toLocaleString("en-GB")} label="Reps" />
        <StatCell v={fmtKg(Math.round(a.vol))} label={`${KU()} lifted`} />
        <StatCell v={fmtDur(a.time)} label="Time training" />
        <StatCell v={a.streak} label="Longest streak (days)" />
        <StatCell v={ws.reduce((n: number, w: any) => n + wXP(w), 0).toLocaleString("en-GB")} label="Gym XP" />
        <StatCell v={monthN} label="Workouts this month" />
        <StatCell v={`×${nextBonus}`} label="Next session bonus" accent />
      </View>
      {homeHabitStatsNode()}
      <Menu>
        <MRow a="g-screen" v="badges" icon="trophy" title="Achievements" sub={`${earned} / ${ACH.length} achieved`} />
        <MRow a="g-screen" v="prs" icon="zap" title="PRs" sub={`${prCount} set`} />
        <MRow a="g-screen" v="ringhist" icon="target" title="Gym ring history" sub="Every month vs the month before" />
        <MRow a="g-screen" v="history" icon="calendar-days" title="Workout history" sub={`${ws.length} workout${ws.length === 1 ? "" : "s"}`} />
        <MRow
          a="g-screen"
          v="bodyweight"
          icon="person-standing"
          title="Bodyweight history"
          sub={bw ? `${fmtKg(bw.kg)} ${KU()} on ${parse(bw.d).getDate()} ${MON[parse(bw.d).getMonth()]}` : "Not logged yet"}
        />
        <MRow a="g-screen" v="exercises" icon="list-checks" title="Exercise history" sub={`${exN} exercise${exN === 1 ? "" : "s"}`} />
      </Menu>
    </Page>
  );
}

export function ExercisesPage() {
  useApp();
  const t = useT();
  const { fmtKg } = gymFmt();
  const sort = S.gSort || "recent";
  const L = exAgg().sort((a: any, b: any) =>
    sort === "recent"
      ? b.last.localeCompare(a.last)
      : sort === "volume"
        ? b.vol - a.vol
        : sort === "sessions"
          ? b.sessions - a.sessions
          : a.name.localeCompare(b.name)
  );
  return (
    <Page>
      <GymHead title="Exercise history" back="stats" />
      <Seg
        sm
        a="g-sort"
        value={sort}
        options={[
          ["recent", "Recent"],
          ["volume", "Volume"],
          ["sessions", "Sessions"],
          ["name", "A–Z"],
        ]}
      />
      {L.length ? (
        <View style={{ gap: 8 }}>
          {L.map((o: any) => (
            <Btn
              key={o.name}
              a="g-exd"
              v={o.name}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: t.surface,
                borderWidth: 1,
                borderColor: t.line,
                borderRadius: 14,
                padding: 14,
                gap: 12,
                boxShadow: t.shadow,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Txt w={700}>{esc(o.name)}</Txt>
                <Txt size={13} color={t.muted}>
                  {o.sessions} session{o.sessions === 1 ? "" : "s"} · {o.sets} sets · {fmtKg(Math.round(o.vol))} {KU()}
                </Txt>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Txt d w={850} size={22} style={{ fontVariant: ["tabular-nums"] }}>
                  {o.bestE ? fmtKg(o.bestE) : "–"}
                </Txt>
                <Txt size={11} color={t.muted}>
                  E1RM {KU()}
                </Txt>
              </View>
            </Btn>
          ))}
        </View>
      ) : (
        <Empty>Exercises you've logged show up here.</Empty>
      )}
    </Page>
  );
}

export function ExDetailPage() {
  useApp();
  const t = useT();
  const { fmtKg, fmtSet } = gymFmt();
  const n = S.gEx;
  const o: any = (exAgg() as any[]).find((x: any) => x.name === n);
  const hist = wList().filter((w: any) => (w.exercises || []).some((x: any) => x.name === n));
  return (
    <Page>
      <GymHead title={esc(n || "Exercise")} back="exercises" />
      {o ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: "hidden" }}>
          <StatCell v={o.sessions} label="Sessions" />
          <StatCell v={o.bestE ? fmtKg(o.bestE) : "–"} label={`Best E1RM ${KU()}`} />
          <StatCell v={fmtKg(Math.round(o.vol))} label={`${KU()} lifted`} />
        </View>
      ) : null}
      <View style={{ gap: 8 }}>
        {hist.map((w: any) => {
          const d = new Date(w.end);
          const x = w.exercises.find((x: any) => x.name === n);
          return (
            <Card key={w.id || w.end} style={{ padding: 12, gap: 4 }}>
              <Txt w={700}>
                {DAYS[d.getDay()].slice(0, 3)} {d.getDate()} {MON[d.getMonth()]}
              </Txt>
              <Txt size={13} color={t.muted}>
                {(x.sets || [])
                  .filter((s: any) => s.done)
                  .map((s: any) => fmtSet(n, s.kg, s.reps))
                  .join(", ")}
              </Txt>
            </Card>
          );
        })}
      </View>
    </Page>
  );
}

export function BodyweightPage() {
  useApp();
  const t = useT();
  const { fmtKg } = gymFmt();
  const L = (G().bw || []).slice().sort((a: any, b: any) => b.d.localeCompare(a.d));
  const draft = (S as any)._bwDraft ?? "";
  return (
    <Page>
      <GymHead title="Bodyweight" back="stats" />
      <Card style={{ padding: 14, gap: 10 }}>
        <Field label={`Today's bodyweight (${KU()})`}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <Input
              style={{ flex: 1 }}
              keyboardType="decimal-pad"
              placeholder={L[0] ? fmtKg(L[0].kg) : KU() === "lb" ? "e.g. 175" : "e.g. 80"}
              defaultValue={draft}
              onChangeText={(v) => {
                (S as any)._bwDraft = v;
                (S as any).editing = { ...(S.editing || {}), bw: v };
              }}
            />
            <PrimaryBtn a="g-bw-add" label="Log" />
          </View>
        </Field>
        <Txt size={13} color={t.muted}>
          Lift-offs and friend rankings will use your bodyweight to level the playing field.
        </Txt>
      </Card>
      {L.length ? (
        <View style={{ gap: 8 }}>
          {L.map((e: any, i: number) => {
            const d = parse(e.d);
            const prev = L[i + 1];
            const diff = prev ? e.kg - prev.kg : 0;
            return (
              <Card key={e.d} style={{ flexDirection: "row", alignItems: "center", padding: 12, gap: 10 }}>
                <Txt style={{ flex: 1 }}>
                  {DAYS[d.getDay()].slice(0, 3)} {d.getDate()} {MON[d.getMonth()]} {d.getFullYear()}
                </Txt>
                <View style={{ alignItems: "flex-end" }}>
                  <Txt w={700}>
                    {fmtKg(e.kg)} {KU()}
                  </Txt>
                  {prev && diff ? (
                    <Txt size={12} color={diff > 0 ? t.warn : t.hc}>
                      {diff > 0 ? "+" : ""}
                      {fmtKg(diff)}
                    </Txt>
                  ) : null}
                </View>
                <Btn a="g-bw-del" v={e.d} accessibilityLabel="Delete entry" style={{ padding: 6 }}>
                  <Icon name="x" size={16} color={t.muted} />
                </Btn>
              </Card>
            );
          })}
        </View>
      ) : null}
    </Page>
  );
}

export function StartPage() {
  useApp();
  const t = useT();
  const { tList } = gymFmt();
  const ts = tList();
  return (
    <Page>
      <GymHead title="Start a workout" back="home" />
      <Btn
        a="g-freestyle"
        style={{
          width: "100%",
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: 22,
          paddingHorizontal: 16,
          borderRadius: 16,
          borderWidth: 2,
          borderColor: mix(t.accent, 70, "transparent"),
          backgroundColor: mix(t.accent, 16, t.surface),
          gap: 4,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Icon name="plus" size={24} color={t.accent} />
          <Txt d w={900} size={24} caps ls={1}>
            Freestyle
          </Txt>
        </View>
        <Txt size={13.5} color={t.muted}>
          Add exercises as you go
        </Txt>
      </Btn>
      <Btn
        a="g-past"
        style={{
          width: "100%",
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          backgroundColor: t.surface,
          borderWidth: 1,
          borderColor: t.line,
          borderRadius: 16,
          padding: 14,
          boxShadow: t.shadow,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Icon name="calendar-days" size={20} color={t.accent} />
            <Txt w={700}>Add past workout</Txt>
          </View>
          <Txt size={13} color={t.muted}>
            Log one you did without the app
          </Txt>
        </View>
        <Icon name="chevron-right" size={18} color={t.muted} />
      </Btn>
      <SecHead
        title="From a template"
        right={
          <Btn a="g-screen" v="templates" style={{ flexDirection: "row", alignItems: "center", gap: 4, padding: 6 }}>
            <Icon name="pencil" size={14} color={t.muted} />
            <Txt size={13} color={t.muted}>
              Manage
            </Txt>
          </Btn>
        }
      />
      {ts.length ? (
        <View style={{ gap: 8 }}>
          {ts.map((tpl: any) => (
            <Btn
              key={tpl.id}
              a="g-from-tpl"
              id={tpl.id}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                backgroundColor: t.surface,
                borderWidth: 1,
                borderColor: t.line,
                borderRadius: 16,
                padding: 14,
                boxShadow: t.shadow,
              }}
            >
              <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: tplColor(tpl) }} />
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Txt w={700}>{esc(tpl.name)}</Txt>
                <Txt size={13} color={t.muted} numberOfLines={1}>
                  {(tpl.exercises || []).map((x: any) => esc(x.name)).join(" · ") || "No exercises"}
                </Txt>
              </View>
              <Icon name="chevron-right" size={18} color={t.muted} />
            </Btn>
          ))}
        </View>
      ) : (
        <Empty>No templates yet. Finish a workout and save it as a template, or make one in Templates.</Empty>
      )}
    </Page>
  );
}

export function GymRingHistPage() {
  useApp();
  const t = useT();
  const ws = wList();
  const td = today();
  const gc = t.v["gr1"] || t.gc;
  const SC = [t.v["gr0"] || mix(gc, 45, "#FFD9B8"), gc, t.v["gr2"] || mix(gc, 62, "#2a0d02")];
  const keys = gymRings();
  const items: React.ReactNode[] = [];
  const mk = (d: Date) => keyOf(d).slice(0, 7);
  const inM = (k: string) => ws.filter((w: any) => (w.end || "").slice(0, 7) === k);

  for (let i = 0; i <= 36; i++) {
    const m = new Date(td.getFullYear(), td.getMonth() - i, 1);
    const p = new Date(td.getFullYear(), td.getMonth() - i - 1, 1);
    const cw = inM(mk(m));
    const pw = inM(mk(p));
    if (!cw.length && !pw.length) {
      if (!ws.some((w: any) => (w.end || "").slice(0, 7) < mk(m))) break;
      continue;
    }
    const C = ringStats(cw);
    const Lm = ringStats(pw);
    let rows = keys.map((k: string, j: number) => ({ k, n: RING_OPTS[k].n, c: SC[j], cur: C[k] || 0, last: Lm[k] || 0 }));
    const beat = rows.filter((r) => r.last > 0 && r.cur >= r.last).length;
    const first = !pw.length;
    const svgRows = first
      ? rows.map((r) => {
          const u = RING_OPTS[r.k].u;
          const f = Math.max(1, Math.ceil(r.cur / u)) * u;
          return { ...r, last: f, cur: f };
        })
      : rows;
    items.push(
      <Card
        key={mk(m)}
        style={{
          padding: 12,
          gap: 10,
          borderColor: beat === 3 ? t.goldB : t.line,
          borderWidth: beat === 3 ? 1.5 : 1,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Txt w={700}>
            {MONTHS[m.getMonth()]}
            {m.getFullYear() !== td.getFullYear() ? ` ${m.getFullYear()}` : ""}
            {i === 0 ? (
              <Txt size={12} color={t.muted}>
                {" "}
                So far
              </Txt>
            ) : null}
          </Txt>
          {first ? (
            <Txt size={12} color={t.muted}>
              Sets the standard
            </Txt>
          ) : (
            <View style={{ flexDirection: "row", gap: 2 }}>
              {[1, 2, 3].map((x) => (
                <Txt key={x} size={14} color={x <= beat ? t.goldB : t.cell}>
                  ★
                </Txt>
              ))}
            </View>
          )}
        </View>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <SvgXml xml={gymRingMonthSVG(svgRows, first)} width={110} height={110} />
          <View style={{ flex: 1, gap: 6 }}>
            {[...rows].reverse().map((r) => (
              <View key={r.k} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: r.c }} />
                <Txt size={12} style={{ width: 52 }}>
                  {r.n}
                </Txt>
                <Txt w={700} size={13}>
                  {ringVal(r.k, r.cur)}
                </Txt>
                <Txt size={12} color={t.muted}>
                  / {r.last ? ringVal(r.k, r.last) : "–"}
                </Txt>
              </View>
            ))}
          </View>
        </View>
      </Card>
    );
  }

  return (
    <Page>
      <GymHead title="Gym ring history" back="stats" />
      <Hint style={{ marginTop: 0 }}>Each month against the month before. A full ring = the previous month's total. ★ = rings beaten.</Hint>
      {items.length ? <View style={{ gap: 12 }}>{items}</View> : <Empty>Your finished months will show up here.</Empty>}
    </Page>
  );
}
