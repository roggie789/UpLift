/* Training grid — prototype gymTrainGrid / gtPast7 / gtMonth (6902–6931). */
import React from "react";
import { View } from "react-native";
import { S, useApp } from "../../core/state";
import { today, keyOf, parse, addDays, DAYS, MON, MONTHS } from "../../core/dates";
import { localStorage } from "../../core";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Btn } from "../../ui/Btn";
import { Card, Seg } from "../../ui/kit";
import { wList, trainColor, tplColor, planFor, recentTrainTemplates } from "../../logic/workout";
const monOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

function GtDayCell({ byDay, d, tk, lbl, theme: t }: { byDay: any; d: Date; tk: string; lbl: any; theme: any }) {
  const k = keyOf(d),
    L = byDay[k] || [],
    pid = planFor(k),
    pt = pid && (require("../../core/state").G().templates[pid]),
    fut = k > tk,
    isT = k === tk;
  const cellStyle = {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  };
  if (L.length) {
    const c = trainColor(L);
    return (
      <Btn a="g-cal-day" v={L[0].id} accessibilityLabel={`${d.getDate()} ${MON[d.getMonth()]}: ${L.map((x: any) => x.name).join(", ")}`} style={{ ...cellStyle, backgroundColor: c, borderWidth: isT ? 2 : 0, borderColor: t.ink }}>
        <Txt w={700} size={12} color="#fff">
          {lbl}
        </Txt>
      </Btn>
    );
  }
  if (fut || isT) {
    return (
      <Btn
        a="g-plan"
        v={k}
        accessibilityLabel={`${d.getDate()} ${MON[d.getMonth()]}: ${pt ? pt.name + " planned" : "plan a workout"}`}
        style={{ ...cellStyle, borderWidth: 1.5, borderStyle: "dashed", borderColor: pt ? tplColor(pt) : t.line, backgroundColor: pt ? mix(tplColor(pt), 15, t.surface) : t.surface, ...(isT ? { borderColor: t.accent } : null) }}
      >
        <Txt size={12} color={t.muted}>
          {lbl}
        </Txt>
      </Btn>
    );
  }
  return (
    <View style={{ ...cellStyle, backgroundColor: pt ? mix(tplColor(pt), 20, t.cell) : "transparent" }}>
      <Txt size={12} color={t.faint}>
        {lbl}
      </Txt>
    </View>
  );
}

function GtPast7({ byDay, tk }: { byDay: any; tk: string }) {
  const t = useT();
  const td = today();
  let n = 0;
  const cells = [...Array(7)].map((_, i) => {
    const d = addDays(td, i - 6);
    if ((byDay[keyOf(d)] || []).length) n++;
    return (
      <View key={i} style={{ alignItems: "center", gap: 4, flex: 1 }}>
        <Txt size={11} caps color={t.muted}>
          {"SMTWTFS"[d.getDay()]}
        </Txt>
        <GtDayCell byDay={byDay} d={d} tk={tk} lbl={d.getDate()} theme={t} />
      </View>
    );
  });
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row" }}>{cells}</View>
      <Txt size={12} color={t.muted}>
        <Txt w={700} size={12}>
          {n}
        </Txt>{" "}
        of 7 days trained
      </Txt>
    </View>
  );
}

function GtMonth({ byDay, tk }: { byDay: any; tk: string }) {
  const t = useT();
  const td = today(),
    off = S.gMonth || 0,
    m = new Date(td.getFullYear(), td.getMonth() + off, 1),
    lead = (m.getDay() + 6) % 7,
    dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  let n = 0,
    planned = 0;
  const cells: React.ReactNode[] = ["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
    <Txt key={"d" + i} size={11} caps color={t.faint} style={{ width: "14.28%", textAlign: "center" }}>
      {x}
    </Txt>
  ));
  for (let i = 0; i < lead; i++) cells.push(<View key={"b" + i} style={{ width: "14.28%", height: 36 }} />);
  for (let i = 1; i <= dim; i++) {
    const d = new Date(m.getFullYear(), m.getMonth(), i),
      k = keyOf(d);
    if ((byDay[k] || []).length) n++;
    else if (k >= tk && planFor(k)) planned++;
    cells.push(
      <View key={k} style={{ width: "14.28%", alignItems: "center", marginBottom: 4 }}>
        <GtDayCell byDay={byDay} d={d} tk={tk} lbl={i} theme={t} />
      </View>
    );
  }
  const past = off < 0 ? dim : off > 0 ? 0 : td.getDate();
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Btn a="g-cal-m" v={-1} accessibilityLabel="Previous month" style={{ padding: 8 }}>
          <Icon name="chevron-left" size={18} color={t.ink} />
        </Btn>
        <Txt w={700}>
          {MONTHS[m.getMonth()]}
          {m.getFullYear() !== td.getFullYear() ? " " + m.getFullYear() : ""}
        </Txt>
        <Btn a="g-cal-m" v={1} accessibilityLabel="Next month" disabled={off >= 3} style={{ padding: 8, opacity: off >= 3 ? 0.35 : 1 }}>
          <Icon name="chevron-right" size={18} color={t.ink} />
        </Btn>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{cells}</View>
      <Txt size={12} color={t.muted}>
        {off > 0 ? (
          <>
            <Txt w={700} size={12}>
              {planned}
            </Txt>{" "}
            planned
          </>
        ) : (
          <>
            <Txt w={700} size={12}>
              {n}
            </Txt>{" "}
            of {past} days trained
            {planned ? (
              <>
                {" · "}
                <Txt w={700} size={12}>
                  {planned}
                </Txt>{" "}
                planned
              </>
            ) : null}
          </>
        )}
      </Txt>
    </View>
  );
}

/** Total week-grid approximation (habits weekGrid not yet exported) — recent weeks as rows. */
function GtTotal({ byDay, tk, start }: { byDay: any; tk: string; start: Date }) {
  const t = useT();
  const td = today();
  const thisMon = monOf(td);
  const firstMon = monOf(start);
  const weeks: Date[] = [];
  for (let m = firstMon; m <= thisMon; m = addDays(m, 7)) weeks.push(m);
  const show = weeks.slice(-12);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", gap: 3, marginLeft: 28 }}>
        {show.map((mon, i) => (
          <Txt key={i} size={9} color={t.faint} style={{ width: 18, textAlign: "center" }}>
            {i === show.length - 1 || mon.getDate() <= 7 ? MON[mon.getMonth()].slice(0, 1) : ""}
          </Txt>
        ))}
      </View>
      {["M", "T", "W", "T", "F", "S", "S"].map((lab, di) => (
        <View key={lab + di} style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
          <Txt size={10} color={t.faint} style={{ width: 24 }}>
            {lab}
          </Txt>
          {show.map((mon) => {
            const d = addDays(mon, di),
              k = keyOf(d);
            if (k > keyOf(addDays(thisMon, 6))) return <View key={k} style={{ width: 18, height: 18 }} />;
            const L = byDay[k] || [];
            if (L.length) {
              return <View key={k} style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: trainColor(L) }} />;
            }
            const pid = planFor(k),
              pt = pid && (require("../../core/state").G().templates[pid]);
            if (k === tk || k > tk) {
              return (
                <Btn key={k} a="g-plan" v={k} style={{ width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderStyle: "dashed", borderColor: pt ? tplColor(pt) : t.line, backgroundColor: pt ? mix(tplColor(pt), 20, t.surface) : "transparent" }} />
              );
            }
            return <View key={k} style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: pt ? mix(tplColor(pt), 25, t.cell) : "transparent" }} />;
          })}
        </View>
      ))}
    </View>
  );
}

export function GymTrainGrid() {
  useApp();
  const t = useT();
  if (!S.gtView) {
    try {
      S.gtView = localStorage.getItem("upliftxp-gtview");
    } catch (e) {}
    S.gtView = S.gtView || "total";
  }
  const V = S.gtView;
  const td = today(),
    tk = keyOf(td),
    byDay: any = {},
    ws = wList();
  ws.forEach((w: any) => {
    const k = keyOf(new Date(w.end));
    (byDay[k] = byDay[k] || []).push(w);
  });
  const first = ws.length ? new Date(ws[ws.length - 1].end) : td;
  const start = parse(keyOf(first) < tk ? keyOf(first) : tk);
  let wks = 0;
  for (let i = 0; i < 520; i++) {
    const mon = addDays(monOf(td), -7 * i);
    const any = ws.some((w: any) => {
      const k = keyOf(new Date(w.end));
      return k >= keyOf(mon) && k <= keyOf(addDays(mon, 6));
    });
    if (any) wks++;
    else if (i === 0) continue;
    else break;
  }
  const days12 = new Set(ws.filter((w: any) => new Date(w.end) >= addDays(monOf(td), -77)).map((w: any) => keyOf(new Date(w.end)))).size;

  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View>
          <Txt d w={800} size={18}>
            Training grid
          </Txt>
          <Txt size={12} color={t.muted}>
            {days12} day{days12 === 1 ? "" : "s"} trained in 12 weeks
          </Txt>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: wks ? mix(t.accent, 15, t.surface) : t.surface2 }}>
          <Icon name="flame" size={16} color={wks ? t.accent : t.faint} />
          <Txt d w={900} size={20} color={wks ? t.accent : t.muted}>
            {wks}
          </Txt>
          <Txt size={10} color={t.muted}>
            week{wks === 1 ? "" : "s"}
            {"\n"}in a row
          </Txt>
        </View>
      </View>
      <Seg options={[["total", "Total"], ["week", "Past 7"], ["month", "Month"]]} value={V} a="g-gtview" sm />
      {V === "total" ? <GtTotal byDay={byDay} tk={tk} start={start} /> : V === "week" ? <GtPast7 byDay={byDay} tk={tk} /> : <GtMonth byDay={byDay} tk={tk} />}
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        {recentTrainTemplates(5).map((tpl: any) => (
          <View key={tpl.id} style={{ flexDirection: "row", alignItems: "center", gap: 5, maxWidth: "100%" }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: tplColor(tpl) }} />
            <Txt size={12} color={t.muted} numberOfLines={1}>
              {tpl.name}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
          <Icon name="calendar-days" size={14} color={t.muted} />
          <Txt size={12} color={t.muted}>
            {V === "month" ? "Tap today or a future day to plan" : V === "week" ? "Tap today to plan" : "Tap today or later this week to plan"}
          </Txt>
        </View>
        <Btn a="g-screen" v="history" style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Txt w={650} size={13} color={t.accent}>
            History
          </Txt>
          <Icon name="chevron-right" size={14} color={t.accent} />
        </Btn>
      </View>
    </Card>
  );
}
