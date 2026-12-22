/* Habit card / grid UI — ported from prototype 4460–4604. */
import React, { useEffect, useRef } from "react";
import { View, ScrollView, useWindowDimensions, type ViewStyle, type StyleProp } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { S, useApp } from "../../core/state";
import { today, keyOf, parse, addDays, MON, MONTHS } from "../../core/dates";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Card, Chip, IconBtn, GhostBtn } from "../../ui/kit";
import { NoSwipe } from "../../app/Page";
import {
  canTick,
  weekStart,
  monthStart,
  fitCols,
  isoWeek,
  monOf,
  daysLeft,
  momentum,
} from "../../logic/habits";
import { registerGridScroll } from "./fx";
import { TourSpot } from "../../ui/tourSpot";

const CELL = 15;
const GAP = 3;

export function HabitTile({ icon, color, size = 42 }: { icon: string; color: string; size?: number }) {
  const t = useT();
  return (
    <View style={{ width: size, height: size, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: mix(color, 15, t.surface) }}>
      <Icon name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function CheckBtn({ h, s, tk, size = 46 }: { h: any; s: any; tk: string; size?: number }) {
  const t = useT();
  const gold = s.mastered;
  const on = s.doneToday;
  const border = gold && on
    ? t.goldC
    : gold
      ? t.goldB
      : mix(h.color, 55, t.line);
  const bg = on
    ? gold
      ? undefined
      : h.color
    : "transparent";
  return (
    <Btn
      a="toggle"
      id={h.id}
      d={{ day: tk }}
      accessibilityLabel={`${on ? "Undo" : "Complete"} ${h.name} today`}
      accessibilityState={{ selected: on }}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2.5,
        borderColor: border,
        backgroundColor: bg || "transparent",
        backgroundImage: gold && on ? "linear-gradient(140deg, #F9E08B, #E0AE2E 55%, #A87908)" : undefined,
      }}
    >
      <Icon name="check" size={on ? 22 : 18} color={on ? "#fff" : "transparent"} />
    </Btn>
  );
}

function SegBar({ s, color }: { s: any; color: string }) {
  const t = useT();
  const { width } = useWindowDimensions();
  const T = s.T;
  const lost = Math.min(s.lost, T - s.P);
  if (T > 120) {
    return (
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
        <View style={{ flex: 1, height: 24, borderRadius: 6, backgroundColor: t.cell, overflow: "hidden" }}>
          <View style={{ width: `${(s.P / T) * 100}%`, height: "100%", backgroundColor: color }} />
        </View>
        <Txt size={12} w={600} color={t.muted}>
          <Txt size={12} w={800} color={t.ink}>{s.P}</Txt>/{T}
        </Txt>
      </View>
    );
  }
  const labW = 40;
  const avail = Math.max(80, width - 32 - 28 - labW);
  const g = avail / T >= 6 ? 2 : 1;
  const sw = Math.max(1, Math.floor((avail - g * (T - 1)) / T));
  const segs: React.ReactNode[] = [];
  for (let i = 0; i < T; i++) {
    const c = i < s.P ? (i === s.P - 1 && s.doneToday ? "on" : "on") : i < s.P + lost ? "ls" : "";
    const bg =
      c === "on"
        ? s.mastered
          ? undefined
          : color
        : c === "ls"
          ? t.bad
          : t.cell;
    segs.push(
      <View
        key={i}
        style={{
          width: sw,
          height: 24,
          borderRadius: 1.5,
          backgroundColor: bg || t.cell,
          backgroundImage: c === "on" ? (s.mastered ? "linear-gradient(180deg, #F9E08B, #E0AE2E 60%, #A87908)" : `linear-gradient(180deg, rgba(255,255,255,.28), rgba(255,255,255,0) 55%)`) : undefined,
          opacity: c === "ls" ? 0.45 : 1,
        }}
      />,
    );
  }
  return (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 }}>
      <View style={{ flexDirection: "row", gap: g, height: 24, overflow: "hidden" }}>{segs}</View>
      <Txt size={12} w={600} color={t.muted} style={{ flexShrink: 0 }}>
        <Txt size={12} w={800} color={t.ink}>{s.P}</Txt>/{T}
      </Txt>
    </View>
  );
}

export function HabitHead({ h, s, extra, hideSeg, tourFirst }: { h: any; s: any; extra?: React.ReactNode; hideSeg?: boolean; tourFirst?: boolean }) {
  const t = useT();
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <HabitTile icon={h.icon} color={h.color} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Txt w={650} size={16} numberOfLines={1}>{h.name}</Txt>
          {h.desc ? <Txt size={13} color={t.muted}>{h.desc}</Txt> : null}
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", marginTop: 5 }}>
            <Chip
              icon="flame"
              label={`${s.cur} day${s.cur === 1 ? "" : "s"}${s.holding ? " · held" : ""}`}
              hot={!!s.cur && !s.holding}
              color={s.holding ? t.warn : undefined}
              style={s.holding ? { backgroundColor: mix(t.warn, 14, t.surface), borderColor: mix(t.warn, 40, "transparent") } : undefined}
            />
            {h.example ? <Chip label="Example" style={{ borderStyle: "dashed" }} /> : null}
          </View>
        </View>
        {tourFirst ? (
          <TourSpot sel=".list .card .hb-more">
            <Btn a="edit" id={h.id} accessibilityLabel={`Options for ${h.name}`} style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", alignSelf: "flex-start", marginLeft: "auto" }}>
              <Icon name="ellipsis" size={20} color={t.muted} />
            </Btn>
          </TourSpot>
        ) : (
          <Btn a="edit" id={h.id} accessibilityLabel={`Options for ${h.name}`} style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", alignSelf: "flex-start", marginLeft: "auto" }}>
            <Icon name="ellipsis" size={20} color={t.muted} />
          </Btn>
        )}
        {tourFirst ? <TourSpot sel=".list .card .check" radius={20}>{extra}</TourSpot> : extra}
      </View>
      {!hideSeg && !s.mastered ? (
        <View style={{ flexDirection: "row", width: "100%", marginTop: 2 }}>
          <SegBar s={s} color={h.color} />
        </View>
      ) : null}
    </View>
  );
}

function cellStyle(opts: { on?: boolean; held?: boolean; today?: boolean; future?: boolean; blank?: boolean; color: string; gold?: boolean; risk?: boolean; dw?: boolean; noTodayRing?: boolean }, t: any): ViewStyle {
  const { on, held, today, future, blank, color, gold, risk, dw, noTodayRing } = opts;
  if (blank) return { backgroundColor: "transparent" };
  if (future) {
    return {
      backgroundColor: "transparent",
      boxShadow: dw ? `inset 0px 0px 0px 1.5px ${mix(t.goldB, 20, "transparent")}` : `inset 0px 0px 0px 1.5px ${t.cell}`,
    };
  }
  if (on) {
    return {
      backgroundColor: gold ? (risk ? t.goldB : undefined) : color,
      backgroundImage: gold && !risk ? "linear-gradient(140deg, #F9E08B, #E0AE2E 60%, #A87908)" : undefined,
      opacity: gold && risk ? 0.7 : 1,
    };
  }
  if (held) {
    return {
      backgroundColor: t.cell,
      backgroundImage: gold
        ? `repeating-linear-gradient(-45deg, ${t.goldB} 0px 1.5px, transparent 1.5px 4px)`
        : `repeating-linear-gradient(-45deg, ${mix(color, 60, "transparent")} 0px 1.5px, transparent 1.5px 4px)`,
    };
  }
  if (dw) {
    return {
      backgroundColor: mix(t.goldB, 12, t.surface2),
      boxShadow: `inset 0px 0px 0px 1.5px ${mix(t.goldB, 40, "transparent")}`,
    };
  }
  // Prototype `.cell.today` ring — skipped on Total (`.total .cell.today{box-shadow:none}`).
  return {
    backgroundColor: t.cell,
    boxShadow: today && !noTodayRing ? `0px 0px 0px 2px ${t.surface}, 0px 0px 0px 3.5px ${t.ink}` : undefined,
  };
}

export function DayCell({
  on,
  held,
  todayMark,
  future,
  blank,
  color,
  gold,
  risk,
  dw,
  label,
  a,
  id,
  day,
  locked,
  style,
  size = CELL,
  noTodayRing,
}: {
  on?: boolean;
  held?: boolean;
  todayMark?: boolean;
  future?: boolean;
  blank?: boolean;
  color: string;
  gold?: boolean;
  risk?: boolean;
  dw?: boolean;
  label?: string | number;
  a?: string;
  id?: string;
  day?: string;
  locked?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: number;
  /** Total grid: prototype drops the today outline so cells aren't clipped. */
  noTodayRing?: boolean;
}) {
  const t = useT();
  const showRing = !!todayMark && !noTodayRing && !on && !held && !future && !blank;
  const base: ViewStyle = {
    width: size || undefined,
    height: size || undefined,
    borderRadius: size > 20 || !size ? 8 : 4,
    alignItems: "center",
    justifyContent: "center",
    ...cellStyle({ on, held, today: todayMark, future, blank, color, gold, risk, dw, noTodayRing }, t),
  };
  const inner =
    blank || future || !a ? (
      <View style={[base, style]}>
        {label != null && label !== "" ? (
          <Txt size={size > 20 ? 12 : 11.5} w={600} color={on ? "#fff" : future && dw ? mix(t.goldB, 35, t.muted) : t.muted}>
            {label}
          </Txt>
        ) : null}
      </View>
    ) : (
      <Btn a={a} id={id} d={{ day }} disabled={locked} scale={1} style={[base, style]} accessibilityLabel={String(label ?? day)}>
        {label != null && label !== "" ? (
          <Txt size={size > 20 ? 12 : 11.5} w={650} color={on ? "#fff" : t.muted}>
            {label}
          </Txt>
        ) : null}
      </Btn>
    );
  // Give the today outline (~3.5px) room so parents / Animated.View don't clip it.
  if (showRing) {
    return <View style={{ padding: 4, margin: -4, zIndex: 2 }}>{inner}</View>;
  }
  return inner;
}

/** Shared week grid: one column per week, Mon top → Sun bottom. */
export function WeekGrid({
  start,
  color,
  gold,
  risk,
  dw,
  cell,
  extraCls,
}: {
  start: Date;
  color: string;
  gold?: boolean;
  risk?: boolean;
  dw?: boolean;
  cell: (d: Date, k: string) => React.ReactNode;
  extraCls?: string;
}) {
  const t = useT();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<any>(null);
  useEffect(() => registerGridScroll(scrollRef.current as any), []);

  const now = today();
  const thisMon = monOf(now);
  const firstMon = monOf(start);
  const sk = keyOf(start);
  const weeks = Math.round((+thisMon - +firstMon) / (7 * 864e5)) + 1;
  const cols = Math.max(fitCols(width), weeks);

  const headers: React.ReactNode[] = [];
  const rows: React.ReactNode[][] = [[], [], [], [], [], [], []];

  for (let c = cols - 1; c >= 0; c--) {
    const mon = addDays(thisMon, -7 * c);
    const wk = isoWeek(mon);
    headers.push(
      <Txt key={`w${c}`} size={8.5} w={800} center color={c === 0 ? color : t.faint} style={{ width: CELL, lineHeight: 12, letterSpacing: -0.2 }}>
        {wk}
      </Txt>,
    );
    for (let r = 0; r < 7; r++) {
      const d = addDays(mon, r);
      const k = keyOf(d);
      let node: React.ReactNode;
      if (d > now) node = <DayCell key={k} future color={color} dw={dw} size={CELL} />;
      else if (k < sk) node = <DayCell key={k} future color={color} dw={dw} size={CELL} />;
      else node = cell(d, k);
      rows[r].push(<View key={k}>{node}</View>);
    }
  }

  return (
    <View style={{ flexDirection: "row", gap: 4, alignItems: "flex-start" }}>
      <View style={{ gap: GAP, paddingVertical: 4 }}>
        <View style={{ height: 12 }} />
        {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
          <Txt key={i} size={9} w={800} color={t.faint} center style={{ width: 9, lineHeight: CELL }}>
            {x}
          </Txt>
        ))}
      </View>
      <NoSwipe style={{ flex: 1, minWidth: 0 }}>
        <ScrollView
          ref={scrollRef}
          horizontal
          scrollEnabled={!S.tour}
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          <View style={{ gap: GAP, paddingVertical: 4, paddingHorizontal: 4 }}>
            <View style={{ flexDirection: "row", gap: GAP }}>{headers}</View>
            {rows.map((row, ri) => (
              <View key={ri} style={{ flexDirection: "row", gap: GAP }}>
                {row}
              </View>
            ))}
          </View>
        </ScrollView>
      </NoSwipe>
    </View>
  );
}

export function TotalGrid({ h, s, tk }: { h: any; s: any; tk: string }) {
  const t = useT();
  const now = today();
  let start = parse(h.start || tk);
  const earliest = [...s.set].sort()[0];
  if (earliest && earliest < keyOf(start)) start = parse(earliest);
  const n = Math.round((+now - +start) / 864e5) + 1;
  return (
    <View style={{ gap: 8 }}>
      <WeekGrid
        start={start}
        color={h.color}
        gold={s.mastered}
        risk={s.mastered && s.P < s.T}
        cell={(d, k) => (
          <DayCell
            key={k}
            on={s.set.has(k)}
            held={s.held.has(k)}
            todayMark={k === tk}
            noTodayRing
            color={h.color}
            gold={s.mastered}
            risk={s.mastered && s.P < s.T}
            a="toggle"
            id={h.id}
            day={k}
            locked={!canTick(h, k)}
            size={CELL}
          />
        )}
      />
      <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <Txt size={12} color={t.muted}>
          {s.set.size} of {n} day{n === 1 ? "" : "s"} since {start.getDate()} {MON[start.getMonth()]}
        </Txt>
        <Txt size={12} color={t.muted}>
          Best streak - {s.best || 0}
        </Txt>
      </View>
    </View>
  );
}

export function bestFoot(s: any) {
  return `Best streak - ${s.best || 0}`;
}

export function ViewBody({ h, s, tk }: { h: any; s: any; tk: string }) {
  useApp();
  const t = useT();
  const now = today();
  if (S.view === "total") return <TotalGrid h={h} s={s} tk={tk} />;
  if (S.view === "week") {
    const w = weekStart();
    let c = 0;
    const cells = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(w, i),
        k = keyOf(d),
        on = s.set.has(k),
        fut = d > now;
      if (on) c++;
      cells.push(
        <View key={k} style={{ flex: 1, alignItems: "center", gap: 4 }}>
          <Txt size={11} w={600} color={t.muted}>
            {"SMTWTFS"[d.getDay()]}
          </Txt>
          {fut ? (
            <DayCell future label={d.getDate()} color={h.color} size={34} style={{ width: "100%", maxWidth: 40, aspectRatio: 1, height: undefined, borderRadius: 10 }} />
          ) : (
            <DayCell
              on={on}
              held={s.held.has(k)}
              todayMark={k === tk}
              label={d.getDate()}
              color={h.color}
              gold={s.mastered}
              a="toggle"
              id={h.id}
              day={k}
              locked={!canTick(h, k)}
              size={34}
              style={{ width: "100%", maxWidth: 40, aspectRatio: 1, height: undefined, borderRadius: 10 }}
            />
          )}
        </View>,
      );
    }
    return (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", gap: 6, paddingVertical: 4, paddingHorizontal: 2 }}>{cells}</View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Txt size={12} color={t.muted}>{c} of 7 days</Txt>
          <Txt size={12} color={t.muted}>{bestFoot(s)}</Txt>
        </View>
      </View>
    );
  }
  const m = monthStart();
  const lead = (m.getDay() + 6) % 7;
  const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  let c = 0,
    elig = 0;
  const cells: React.ReactNode[] = ["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
    <Txt key={`d${i}`} size={10} w={600} center color={t.faint}>
      {x}
    </Txt>
  ));
  for (let i = 0; i < lead; i++) cells.push(<View key={`b${i}`} style={{ aspectRatio: 1 }} />);
  for (let i = 1; i <= dim; i++) {
    const d = new Date(m.getFullYear(), m.getMonth(), i),
      k = keyOf(d),
      on = s.set.has(k),
      fut = d > now;
    if (on) c++;
    if (!fut) elig++;
    cells.push(
      fut ? (
        <DayCell key={k} future label={i} color={h.color} size={0} style={{ aspectRatio: 1, width: "100%", height: undefined, borderRadius: 8 }} />
      ) : (
        <DayCell
          key={k}
          on={on}
          held={s.held.has(k)}
          todayMark={k === tk}
          label={i}
          color={h.color}
          gold={s.mastered}
          a="toggle"
          id={h.id}
          day={k}
          locked={!canTick(h, k)}
          size={0}
          style={{ aspectRatio: 1, width: "100%", height: undefined, borderRadius: 8 }}
        />
      ),
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingVertical: 2 }}>
        {cells.map((cell, i) => (
          <View key={i} style={{ width: `${100 / 7}%`, padding: 4 }}>
            {cell}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
        <Txt size={12} color={t.muted}>
          {c} of {elig} days in {MONTHS[m.getMonth()]} · {elig ? Math.round((c / elig) * 100) : 0}%
        </Txt>
        <Txt size={12} color={t.muted}>{bestFoot(s)}</Txt>
      </View>
    </View>
  );
}

export function HabitCard({ h, s, tk, tourFirst }: { h: any; s: any; tk: string; tourFirst?: boolean }) {
  const t = useT();
  const flash = S.flashAnim === h.id;
  const flashScale = useSharedValue(1);
  useEffect(() => {
    if (!flash) return;
    flashScale.value = withSequence(withTiming(1.02, { duration: 200 }), withTiming(1, { duration: 400 }));
  }, [flash]);
  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: flashScale.value }],
  }));
  return (
    <Animated.View style={[{ overflow: "visible" }, anim]}>
      <Card
        c={h.color}
        done={s.doneToday}
        style={{
          borderColor: s.doneToday ? mix(h.color, 40, t.line) : t.line,
          backgroundImage: s.mastered ? `linear-gradient(90deg, ${mix(h.color, 12, t.surface)}, ${t.surface} 70%)` : undefined,
          boxShadow: flash ? `0px 0px 0px 2px ${t.accent}` : t.shadow,
          overflow: "visible",
        }}
      >
        <HabitHead h={h} s={s} extra={<CheckBtn h={h} s={s} tk={tk} />} hideSeg={s.mastered} tourFirst={tourFirst} />
        {S.view === "total" && s.mastered ? <TotalGrid h={h} s={s} tk={tk} /> : <ViewBody h={h} s={s} tk={tk} />}
      </Card>
    </Animated.View>
  );
}

export function MasteredCard({ h, s, tk, tourFirst }: { h: any; s: any; tk: string; tourFirst?: boolean }) {
  const t = useT();
  const risk = s.P < s.T;
  const m = momentum(s);
  return (
    <Card
      c={h.color}
      done={s.doneToday}
      style={{
        paddingVertical: 10,
        borderColor: s.doneToday ? mix(h.color, 40, t.line) : t.line,
        backgroundImage: `linear-gradient(90deg, ${mix(h.color, 12, t.surface)}, ${t.surface} 70%)`,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <HabitTile icon={h.icon} color={h.color} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
            <Txt w={650} size={16}>{h.name}</Txt>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              <Icon name="trophy" size={13} color={risk ? t.bad : h.color} />
              <Txt size={11} w={700} caps ls={0.7} color={risk ? t.bad : h.color}>
                {risk ? "At risk" : "Mastered"}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            <Chip
              icon="flame"
              label={`${s.cur} day${s.cur === 1 ? "" : "s"}${s.holding ? " · held" : ""}`}
              hot={!!s.cur && !s.holding}
              color={s.holding ? t.warn : undefined}
            />
          </View>
          {risk ? (
            <Txt size={13} color={t.muted}>
              {s.P - s.floor + 1} away from losing mastery. {m.text}
            </Txt>
          ) : s.miss ? (
            <Txt size={13} color={t.muted}>{m.text}</Txt>
          ) : null}
        </View>
        {tourFirst ? (
          <TourSpot sel=".list .card .hb-more">
            <Btn a="edit" id={h.id} accessibilityLabel={`Options for ${h.name}`} style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" }}>
              <Icon name="ellipsis" size={20} color={t.muted} />
            </Btn>
          </TourSpot>
        ) : (
          <Btn a="edit" id={h.id} accessibilityLabel={`Options for ${h.name}`} style={{ width: 32, height: 32, alignItems: "center", justifyContent: "center" }}>
            <Icon name="ellipsis" size={20} color={t.muted} />
          </Btn>
        )}
        {tourFirst ? (
          <TourSpot sel=".list .card .check" radius={20}>
            <CheckBtn h={h} s={s} tk={tk} size={40} />
          </TourSpot>
        ) : (
          <CheckBtn h={h} s={s} tk={tk} size={40} />
        )}
      </View>
      <TotalGrid h={h} s={s} tk={tk} />
    </Card>
  );
}

/** Reorder row with drag handle + up/down arrows (prototype compactCard). */
export function ReorderRow({ h, i, n, onHandleGrant }: { h: any; i: number; n: number; onHandleGrant?: (id: string) => void }) {
  const t = useT();
  return (
    <View
      style={{
        backgroundColor: t.surface,
        borderWidth: 1,
        borderColor: t.line,
        borderRadius: 16,
        paddingVertical: 10,
        paddingHorizontal: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        boxShadow: t.shadow,
      }}
    >
      <Btn
        scale={1}
        onPress={() => {}}
        onPressIn={() => onHandleGrant?.(h.id)}
        accessibilityLabel="Drag to reorder"
        style={{ width: 32, height: 40, alignItems: "center", justifyContent: "center" }}
      >
        <Icon name="grip-vertical" size={18} color={t.faint} />
      </Btn>
      <HabitTile icon={h.icon} color={h.color} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt w={650} size={16} numberOfLines={1}>{h.name}</Txt>
        {h.desc ? <Txt size={13} color={t.muted} numberOfLines={1}>{h.desc}</Txt> : null}
      </View>
      <View style={{ flexDirection: "row", gap: 2 }}>
        <IconBtn icon="chevron-up" a="up" id={h.id} size={32} disabled={i === 0} label={`Move ${h.name} up`} />
        <IconBtn icon="chevron-down" a="down" id={h.id} size={32} disabled={i === n - 1} label={`Move ${h.name} down`} />
      </View>
    </View>
  );
}

export function ArchCard({ h, s }: { h: any; s: any }) {
  return (
    <Card c={h.color}>
      <HabitHead h={h} s={s} />
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
        <GhostBtn a="restore" id={h.id} icon="archive-restore" label="Restore" />
        <GhostBtn a="soft-delete" id={h.id} icon="trash-2" label="Delete" danger />
      </View>
    </Card>
  );
}

export function DelCard({ h, s }: { h: any; s: any }) {
  useApp();
  const t = useT();
  const armed = S.armed === h.id;
  const n = daysLeft(h);
  return (
    <Card c={h.color} style={{ opacity: 0.92 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ opacity: 0.7 }}>
          <HabitTile icon={h.icon} color={h.color} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt w={650} size={16}>{h.name}</Txt>
          <Txt size={13} color={t.muted}>
            {s.P}/{s.T} progress · {s.set.size} check-ins · gone for good in {n} day{n === 1 ? "" : "s"}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
        <GhostBtn a="undelete" id={h.id} icon="archive-restore" label="Restore" />
        <GhostBtn a="delete" id={h.id} icon="trash-2" label={armed ? "Tap again to delete for good" : "Delete for good"} danger armed={armed} />
      </View>
    </Card>
  );
}
