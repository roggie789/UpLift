/* Gym calendar + today plan card (prototype gymGrid / gymCal / todayPlanCard). */
import React from "react";
import { View } from "react-native";
import { S, G } from "../../core/state";
import { today, keyOf, addDays, MON, MONTHS } from "../../core/dates";
import { esc } from "../../core/util";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { IconBtn, Card } from "../../ui/kit";
import { wList } from "../../logic/gym";
import { PPL, dayColor, tplColor, planFor, k0 } from "../../logic/gymStats";

export function TodayPlanCard() {
  const t = useT();
  const tk = keyOf(today());
  if (wList().some((w: any) => keyOf(new Date(w.end)) === tk)) return null;
  const pid = planFor(tk);
  const tpl = pid && G().templates[pid];
  if (!tpl) return null;
  const c = tplColor(tpl);
  return (
    <Btn
      a="g-from-tpl"
      id={tpl.id}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor: mix(c, 14, t.surface),
        borderWidth: 2,
        borderColor: c,
      }}
    >
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
      <View style={{ flex: 1 }}>
        <Txt size={12} color={t.muted}>
          Planned for today
        </Txt>
        <Txt w={700}>{esc(tpl.name)}</Txt>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
        <Txt w={700} color={c}>
          Start
        </Txt>
        <Icon name="chevron-right" size={16} color={c} />
      </View>
    </Btn>
  );
}

function Legend() {
  const t = useT();
  return (
    <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
      {[PPL.push, PPL.pull, PPL.legs].map((x: any) => (
        <View key={x.name} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: x.c }} />
          <Txt size={12} color={t.muted}>
            {x.name}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export function GymGrid() {
  const t = useT();
  const td = today();
  const tk = keyOf(td);
  const byDay: any = {};
  wList().forEach((w: any) => {
    const k = keyOf(new Date(w.end));
    (byDay[k] = byDay[k] || []).push(w);
  });
  let n = 0;
  const cells: React.ReactNode[] = [];
  for (let i = 59; i >= 0; i--) {
    const d = addDays(td, -i);
    const k = keyOf(d);
    const ws = byDay[k] || [];
    const first = d.getDate() === 1;
    const isT = k === tk;
    if (ws.length) n++;
    const w = ws[0];
    const c = w ? dayColor(ws) : "";
    const label = `${d.getDate()} ${MON[d.getMonth()]}${ws.length ? ": " + esc(ws.map((x: any) => x.name).join(", ")) : ""}`;
    if (ws.length) {
      cells.push(
        <Btn
          key={k}
          a="g-cal-day"
          v={w.id}
          accessibilityLabel={label}
          style={{
            aspectRatio: 1,
            borderRadius: 6,
            backgroundColor: c,
            position: "relative",
            boxShadow: isT ? `inset 0px 0px 0px 2px ${t.ink}` : first ? `-3px 0px 0px -1px ${mix(t.ink, 55, "transparent")}` : undefined,
          }}
        >
          <Txt size={8.5} w={800} color="rgba(255,255,255,.85)" style={{ position: "absolute", top: 2, left: 3 }}>
            {first ? MON[d.getMonth()].toUpperCase() : d.getDate()}
          </Txt>
          {ws.length > 1 ? (
            <Txt size={9} color="#fff" style={{ position: "absolute", bottom: 2, right: 3 }}>
              {ws.length}
            </Txt>
          ) : null}
        </Btn>
      );
    } else {
      cells.push(
        <View
          key={k}
          accessibilityLabel={label}
          style={{
            aspectRatio: 1,
            borderRadius: 6,
            backgroundColor: t.cell,
            boxShadow: isT ? `inset 0px 0px 0px 2px ${t.ink}` : undefined,
          }}
        >
          <Txt size={8.5} w={800} color={t.faint} style={{ position: "absolute", top: 2, left: 3 }}>
            {first ? MON[d.getMonth()].toUpperCase() : d.getDate()}
          </Txt>
        </View>
      );
    }
  }
  return (
    <Card style={{ gap: 10, padding: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt w={700}>Last 60 days</Txt>
        <IconBtn icon="settings-2" size={32} a="g-calview" label="Change calendar view" />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, width: "100%" }}>
        {cells.map((cell, i) => (
          <View key={i} style={{ width: "9.2%" as any }}>
            {cell}
          </View>
        ))}
      </View>
      <Legend />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt size={13}>
          <Txt w={700}>{n}</Txt> of 60 days trained
        </Txt>
        <Btn a="g-screen" v="history" style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Txt size={13} color={t.accent} w={650}>
            History
          </Txt>
          <Icon name="chevron-right" size={14} color={t.accent} />
        </Btn>
      </View>
    </Card>
  );
}

export function GymCal() {
  const t = useT();
  if ((S.profile || {}).gymView === "grid") return <GymGrid />;
  const td = today();
  const tk = keyOf(td);
  const m = new Date(td.getFullYear(), td.getMonth() + (S.gMonth || 0), 1);
  const lead = (m.getDay() + 6) % 7;
  const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const byDay: any = {};
  wList().forEach((w: any) => {
    const k = keyOf(new Date(w.end));
    (byDay[k] = byDay[k] || []).push(w);
  });
  let n = 0,
    planned = 0;
  const cells: React.ReactNode[] = ["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
    <Txt key={`d${i}`} size={11} w={700} center color={t.faint} style={{ width: `${100 / 7}%` as any }}>
      {x}
    </Txt>
  ));
  for (let i = 0; i < lead; i++) cells.push(<View key={`b${i}`} style={{ width: `${100 / 7}%` as any, aspectRatio: 1 }} />);
  for (let i = 1; i <= dim; i++) {
    const d = new Date(m.getFullYear(), m.getMonth(), i);
    const k = keyOf(d);
    const ws = byDay[k] || [];
    const fut = k > tk;
    const isT = k === tk;
    const pid = planFor(k);
    const pt = pid && G().templates[pid];
    if (ws.length) n++;
    const lbl = `${i} ${MON[m.getMonth()]}`;
    const wrap = (child: React.ReactNode) => (
      <View key={k} style={{ width: `${100 / 7}%` as any, padding: 2 }}>
        {child}
      </View>
    );
    if (ws.length) {
      const w = ws[0];
      const c = dayColor(ws);
      cells.push(
        wrap(
          <Btn
            a={isT ? "g-plan" : "g-cal-day"}
            v={isT ? k : w.id}
            accessibilityLabel={`${lbl}: ${esc(ws.map((x: any) => x.name).join(", "))}`}
            style={{
              aspectRatio: 1,
              borderRadius: 8,
              backgroundColor: c,
              alignItems: "center",
              justifyContent: "center",
              boxShadow: isT ? `inset 0px 0px 0px 2px ${t.ink}` : undefined,
            }}
          >
            <Txt w={700} color="#fff">
              {i}
            </Txt>
          </Btn>
        )
      );
    } else if (pt && (fut || isT)) {
      planned++;
      cells.push(
        wrap(
          <Btn
            a="g-plan"
            v={k}
            accessibilityLabel={`${lbl}: ${esc(pt.name)} planned`}
            style={{
              aspectRatio: 1,
              borderRadius: 8,
              backgroundColor: mix(tplColor(pt), 18, t.surface),
              borderWidth: 1.5,
              borderColor: tplColor(pt),
              alignItems: "center",
              justifyContent: "center",
              boxShadow: isT ? `inset 0px 0px 0px 2px ${t.ink}` : undefined,
            }}
          >
            <Txt w={700}>{i}</Txt>
            <Txt size={10} w={800} color={tplColor(pt)}>
              {esc(pt.name.slice(0, 1).toUpperCase())}
            </Txt>
          </Btn>
        )
      );
    } else if (pt && !fut) {
      cells.push(
        wrap(
          <View
            style={{
              aspectRatio: 1,
              borderRadius: 8,
              backgroundColor: mix(tplColor(pt), 10, t.surface),
              alignItems: "center",
              justifyContent: "center",
              opacity: 0.55,
            }}
          >
            <Txt color={t.muted}>{i}</Txt>
          </View>
        )
      );
    } else if (fut || isT) {
      cells.push(
        wrap(
          <Btn
            a="g-plan"
            v={k}
            accessibilityLabel={`Plan a workout on ${lbl}`}
            style={{
              aspectRatio: 1,
              borderRadius: 8,
              backgroundColor: fut ? "transparent" : t.cell,
              borderWidth: fut ? 1 : 0,
              borderColor: t.line,
              borderStyle: fut ? "dashed" : "solid",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: isT ? `inset 0px 0px 0px 2px ${t.ink}` : undefined,
            }}
          >
            <Txt color={fut ? t.faint : t.ink}>{i}</Txt>
          </Btn>
        )
      );
    } else {
      cells.push(
        wrap(
          <View style={{ aspectRatio: 1, borderRadius: 8, backgroundColor: t.cell, alignItems: "center", justifyContent: "center" }}>
            <Txt color={t.muted}>{i}</Txt>
          </View>
        )
      );
    }
  }
  const past = S.gMonth < 0 ? dim : td.getDate();
  return (
    <Card style={{ gap: 10, padding: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <IconBtn icon="chevron-left" size={32} a="g-cal-m" v={-1} label="Previous month" />
        <Txt w={700}>
          {MONTHS[m.getMonth()]} {m.getFullYear()}
        </Txt>
        <View style={{ flexDirection: "row", gap: 4 }}>
          <IconBtn icon="chevron-right" size={32} a="g-cal-m" v={1} label="Next month" />
          <IconBtn icon="settings-2" size={32} a="g-calview" label="Change calendar view" />
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{cells}</View>
      <Legend />
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt size={13}>
          {k0(S.gMonth) > 0 ? (
            <>
              <Txt w={700}>{planned}</Txt> planned
            </>
          ) : (
            <>
              <Txt w={700}>{n}</Txt> of {past} days trained
              {planned ? (
                <>
                  {" "}
                  · <Txt w={700}>{planned}</Txt> planned
                </>
              ) : null}
            </>
          )}
        </Txt>
        <Btn a="g-screen" v="history" style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Txt size={13} color={t.accent} w={650}>
            History
          </Txt>
          <Icon name="chevron-right" size={14} color={t.accent} />
        </Btn>
      </View>
      <Txt size={12} color={t.faint}>
        Tap today or a future day to plan a workout.
      </Txt>
    </Card>
  );
}
