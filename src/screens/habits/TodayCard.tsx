/* Today day-win card — prototype todayCard / dwView 4420–4452. */
import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { S, useApp } from "../../core/state";
import { today, keyOf, parse, addDays, MON, MONTHS } from "../../core/dates";
import { localStorage } from "../../core/kv";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Seg, IconBtn } from "../../ui/kit";
import { winNeed } from "../../logic/habits";
import * as Home from "../../logic/home";
import { DayCell, WeekGrid } from "./cards";
import { playDayWin } from "./fx";

const dayWinHist: () => any =
  (Home as any).dayWinHist || (() => ({ cur: 0, best: 0, st: {}, holding: false }));

function ensureDwView() {
  if (!S.dwView) {
    try {
      S.dwView = localStorage.getItem("upliftxp-dwview");
    } catch {}
    S.dwView = S.dwView || "week";
  }
}

function DwView({ H, t, tk }: { H: any; t: Date; tk: string }) {
  const theme = useT();
  const dwC = mix(theme.goldB, 80, theme.surface);
  const V = S.dwView || "week";

  if (V === "total") {
    const keys = Object.keys(H.st).sort();
    const start = keys.length ? parse(keys[0]) : t;
    const n = Math.round((+t - +start) / 864e5) + 1;
    const won = keys.filter((k: string) => H.st[k] === "won").length;
    return (
      <View style={{ gap: 6 }}>
        <WeekGrid
          start={start}
          color={dwC}
          dw
          cell={(d, k) => {
            const x = H.st[k] || "none";
            return <DayCell key={k} on={x === "won"} held={x === "held"} todayMark={k === tk} color={dwC} dw size={15} />;
          }}
        />
        <Txt size={12} color={theme.muted}>
          {won} day win{won === 1 ? "" : "s"} in {n} day{n === 1 ? "" : "s"} since {start.getDate()} {MON[start.getMonth()]}
        </Txt>
      </View>
    );
  }

  if (V === "month") {
    const off = S.dwMonOff || 0;
    const m = new Date(t.getFullYear(), t.getMonth() + off, 1);
    const lead = (m.getDay() + 6) % 7;
    const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let c = 0,
      elig = 0;
    const cells: React.ReactNode[] = ["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
      <Txt key={`d${i}`} size={10} w={600} center color={theme.faint}>
        {x}
      </Txt>
    ));
    for (let i = 0; i < lead; i++) cells.push(<View key={`b${i}`} style={{ aspectRatio: 1 }} />);
    for (let i = 1; i <= dim; i++) {
      const d = new Date(m.getFullYear(), m.getMonth(), i),
        k = keyOf(d),
        fut = d > t;
      if (!fut) elig++;
      const x = H.st[k] || "none";
      if (x === "won") c++;
      cells.push(
        fut ? (
          <DayCell key={k} future label={i} color={dwC} dw size={0} style={{ aspectRatio: 1, width: "100%", height: undefined, borderRadius: 8 }} />
        ) : (
          <DayCell
            key={k}
            on={x === "won"}
            held={x === "held"}
            todayMark={k === tk}
            label={i}
            color={dwC}
            dw
            size={0}
            style={{ aspectRatio: 1, width: "100%", height: undefined, borderRadius: 8 }}
          />
        ),
      );
    }
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, justifyContent: "center" }}>
          <IconBtn icon="chevron-left" a="dw-prev" size={30} label="Previous month" />
          <Txt w={600} size={14} style={{ minWidth: 112, textAlign: "center" }}>
            {MONTHS[m.getMonth()]}
            {m.getFullYear() !== t.getFullYear() ? ` ${m.getFullYear()}` : ""}
          </Txt>
          <IconBtn icon="chevron-right" a="dw-next" size={30} disabled={off >= 0} label="Next month" />
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {cells.map((cell, i) => (
            <View key={i} style={{ width: `${100 / 7}%`, padding: 2.5 }}>
              {cell}
            </View>
          ))}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Txt size={12} color={theme.muted}>
            {c} of {elig} days won in {MONTHS[m.getMonth()]}
          </Txt>
          <Txt size={12} color={theme.muted}>
            {elig ? Math.round((c / elig) * 100) : 0}%
          </Txt>
        </View>
      </View>
    );
  }

  const cells = [...Array(7)].map((_, i) => {
    const d = addDays(t, i - 6);
    const k = keyOf(d);
    const x = H.st[k] || "none";
    return (
      <View key={k} style={{ flex: 1, alignItems: "center", gap: 4 }}>
        <Txt size={11} w={600} color={theme.muted}>
          {"SMTWTFS"[d.getDay()]}
        </Txt>
        <DayCell
          on={x === "won"}
          held={x === "held"}
          todayMark={k === tk}
          label={d.getDate()}
          color={dwC}
          dw
          size={34}
          style={{ width: "100%", maxWidth: 34, aspectRatio: 1, height: undefined, borderRadius: 9 }}
        />
      </View>
    );
  });
  return <View style={{ flexDirection: "row", gap: 6, marginTop: 2 }}>{cells}</View>;
}

export function TodayCard({ act, done }: { act: any[]; done: number }) {
  useApp();
  const theme = useT();
  const barRef = useRef<any>(null);
  ensureDwView();

  const n = act.length,
    need = winNeed(Math.max(1, n)),
    won = n > 0 && done >= need,
    perfect = n > 0 && done === n;

  // Drive animation from a shared value — never read `S` inside a worklet
  // (Reanimated freezes objects passed into worklets and breaks later mutations).
  const winScale = useSharedValue(1);
  useEffect(() => {
    if (!S.dayWinAnim || !n) return;
    winScale.value = withSequence(withTiming(1.04, { duration: 200 }), withTiming(1, { duration: 1000 }));
    barRef.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      playDayWin({ left: x, top: y, width: w, height: h });
    });
  }, [S.dayWinAnim, done, n]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: winScale.value }],
  }));

  let H: any = { cur: 0, best: 0, st: {}, holding: false };
  try {
    H = dayWinHist();
  } catch {}
  const t = today(),
    tk = keyOf(t);

  if (!act.length) return null;

  return (
    <Animated.View
      style={[
        animStyle,
        {
          position: "relative",
          backgroundColor: won ? undefined : mix(theme.goldB, 10, theme.surface),
          backgroundImage: won ? `linear-gradient(120deg, ${theme.goldBg1}, ${theme.surface} 75%)` : undefined,
          borderWidth: 2.5,
          borderColor: theme.goldB,
          borderRadius: 12,
          paddingTop: 14,
          paddingHorizontal: 16,
          paddingBottom: 18,
          gap: 10,
          overflow: "hidden",
          boxShadow: perfect
            ? `0px 2px 0px ${mix(theme.goldC, 40, "transparent")}, 0px 0px 24px ${mix(theme.goldB, 35, "transparent")}`
            : `0px 2px 0px ${mix(theme.ink, 9, "transparent")}`,
        },
      ]}
      accessibilityLabel={`${done} of ${n} habits done today${won ? ", day won" : ""}`}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <Txt d w={850} size={16}>
          Today
        </Txt>
        <Seg
          sm
          a="dw-view"
          value={S.dwView || "week"}
          options={[
            ["total", "Total"],
            ["week", "Past 7"],
            ["month", "Month"],
          ]}
          style={{ backgroundColor: mix(theme.goldB, 8, theme.surface2) }}
        />
      </View>

      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <Txt d w={900} size={64} color={won ? theme.goldInk : theme.ink} style={{ letterSpacing: -1.2, lineHeight: 58 }}>
            {done}
          </Txt>
          <Txt d w={850} size={32} color={theme.faint}>
            /{n}
          </Txt>
        </View>
        <View ref={barRef} style={{ flex: 1, marginTop: 14, height: 18, justifyContent: "center" }}>
          <View style={{ flexDirection: "row", gap: 4, height: 18, position: "relative" }}>
            {[...Array(n)].map((_, i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  borderRadius: 3,
                  backgroundColor: i < done ? undefined : mix(theme.goldB, 14, theme.surface2),
                  backgroundImage: i < done ? `linear-gradient(180deg, ${theme.goldA}, ${theme.goldB} 60%, ${theme.goldC})` : undefined,
                  boxShadow: i < done ? undefined : `inset 0px 0px 0px 1.5px ${mix(theme.goldB, 45, "transparent")}`,
                }}
              />
            ))}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                left: `${((need - 0.5) / n) * 100}%`,
                top: -6,
                bottom: -6,
                width: 3,
                marginLeft: -1.5,
                borderRadius: 2,
                backgroundColor: won ? theme.goldC : theme.ink,
              }}
            />
            <View pointerEvents="none" style={{ position: "absolute", left: `${((need - 0.5) / n) * 100}%`, top: -24, marginLeft: -8 }}>
              <Icon name="trophy" size={15} color={won ? theme.goldInk : theme.goldB} />
            </View>
          </View>
        </View>
      </View>

      <DwView H={H} t={t} tk={tk} />

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, marginTop: -2 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Icon name="flame" size={14} color={H.holding ? theme.warn : H.cur ? theme.accentInk : theme.muted} />
          <Txt size={13} w={H.cur ? 650 : 400} color={H.holding ? theme.warn : H.cur ? theme.accentInk : theme.muted}>
            <Txt size={13} w={700} color={H.holding ? theme.warn : H.cur ? theme.accentInk : theme.muted}>
              {H.cur}
            </Txt>{" "}
            day win streak{H.holding ? " · held" : ""}
          </Txt>
        </View>
        <Txt size={13} color={theme.muted}>
          Best - {H.best}
        </Txt>
      </View>
    </Animated.View>
  );
}
