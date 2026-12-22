/* LIFT button + beat-last-month rings (prototype liftBlock / liftBars). */
import React from "react";
import { View, useWindowDimensions } from "react-native";
import { SvgXml } from "react-native-svg";
import { today } from "../../core/dates";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { TourSpot } from "../../ui/tourSpot";
import {
  gymMonthCmp,
  RING_OPTS,
  LAP_GOLD,
  ringVal,
} from "../../logic/gymStats";

function LiftBtn() {
  const t = useT();
  const size = Math.min(210, useWindowDimensions().width * 0.56);
  return (
    <Btn
      a="g-screen"
      v="start"
      accessibilityLabel="Start a workout"
      scale={0.97}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        padding: 8,
        backgroundImage: "conic-gradient(from 200deg, #D85A30, #F29B76, #993C1D, #D85A30)",
        boxShadow: "0px 12px 36px rgba(216,90,48,.35)",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: "100%",
          height: "100%",
          borderRadius: 999,
          backgroundColor: "#2C2C2A",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
        }}
      >
        <Icon name="dumbbell" size={34} color="#F29B76" />
        <Txt d w={900} size={44} color="#fff" ls={1.5}>
          LIFT
        </Txt>
        <Txt size={12} w={600} color="rgba(255,255,255,.7)">
          Start a workout
        </Txt>
      </View>
    </Btn>
  );
}

function ringsSvg(C: any) {
  const R = [96, 110, 124],
    SW = 11,
    cx = 132;
  const FIRST = C.first;
  const ring = (r: any, i: number) => {
    const unit = RING_OPTS[r.k].u;
    const seg = FIRST ? Math.max(1, Math.min(40, Math.ceil(r.cur / unit))) : Math.max(1, Math.ceil(r.last / unit));
    const full = seg * unit;
    const done = Math.floor(r.cur / unit) * unit;
    const q = FIRST ? 1 : r.last > 0 && r.cur >= r.last ? Math.max(1, done / full) : done / full;
    const rad = R[i],
      L = 2 * Math.PI * rad,
      laps = Math.floor(q),
      fr = q - laps,
      m = Math.min(1, (Math.floor(r.then / unit) * unit) / full),
      a = 2 * Math.PI * m;
    const arc = (f: number, col: string, cls?: string) =>
      f > 0
        ? `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="${col}" stroke-width="${SW}" stroke-dasharray="${(L * Math.min(f, 1)).toFixed(2)} ${L.toFixed(2)}" stroke-linecap="butt"/>`
        : "";
    const gc = FIRST ? r.c : LAP_GOLD[i];
    const fill =
      laps >= 1 && fr === 0
        ? arc(1, gc)
        : laps >= 1
          ? arc(1, gc) + arc(fr, mix(gc, 50, "#fff"))
          : arc(fr, r.c);
    let tk = "";
    for (let k = 0; k < seg; k++) {
      const ang = (2 * Math.PI * k) / seg;
      tk += `<line x1="${(cx + (rad - SW / 2) * Math.cos(ang)).toFixed(2)}" y1="${(cx + (rad - SW / 2) * Math.sin(ang)).toFixed(2)}" x2="${(cx + (rad + SW / 2) * Math.cos(ang)).toFixed(2)}" y2="${(cx + (rad + SW / 2) * Math.sin(ang)).toFixed(2)}"/>`;
    }
    const mk =
      r.last && !FIRST
        ? `<line x1="${(cx + (rad - SW / 2) * Math.cos(a)).toFixed(1)}" y1="${(cx + (rad - SW / 2) * Math.sin(a)).toFixed(1)}" x2="${(cx + (rad + SW / 2 + 2) * Math.cos(a)).toFixed(1)}" y2="${(cx + (rad + SW / 2 + 2) * Math.sin(a)).toFixed(1)}" stroke="#fff" stroke-width="2"/>`
        : "";
    const tickCol = mix(laps >= 1 && !FIRST ? LAP_GOLD[i] : r.c, 55, "#000");
    return `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="${r.c}" stroke-opacity=".22" stroke-width="${SW}"/>${fill}<circle cx="${cx}" cy="${cx}" r="${rad + SW / 2}" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="1"/><circle cx="${cx}" cy="${cx}" r="${rad - SW / 2}" fill="none" stroke="rgba(0,0,0,.08)" stroke-width="1"/><g stroke="${tickCol}" stroke-width="${seg > 24 ? 1.4 : 2.4}">${tk}</g>${mk}`;
  };
  return `<svg viewBox="0 0 264 264" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(-90 ${cx} ${cx})">${C.rows.map(ring).join("")}</g></svg>`;
}

export function LiftBars({ C }: { C: any }) {
  const t = useT();
  const val = (r: any, v: number) => ringVal(r.k, v);
  return (
    <TourSpot sel=".lb-card" style={{ width: "100%" }}>
    <View style={{ width: "100%", backgroundColor: t.surface, borderRadius: 14, borderWidth: 1, borderColor: t.line, padding: 12, gap: 10 }}>
      {C.rows.map((r: any) => {
        const top = Math.max(r.last, r.cur, 1);
        const pc = (v: number) => ((100 * v) / top).toFixed(1);
        const over = r.cur > r.last;
        if (C.first) {
          return (
            <View key={r.k} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Txt size={12} w={650} style={{ width: 56 }}>
                {r.n}
              </Txt>
              <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: t.cell, overflow: "hidden" }}>
                <View style={{ width: "100%", height: "100%", backgroundColor: r.c }} />
              </View>
              <Txt size={12}>
                <Txt w={700}>{val(r, r.cur)}</Txt>
                <Txt color={t.muted}> this {C.P === "w" ? "week" : "month"}</Txt>
              </Txt>
            </View>
          );
        }
        return (
          <View key={r.k} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Txt size={12} w={650} style={{ width: 56 }}>
              {r.n}
            </Txt>
            <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: t.cell, position: "relative", overflow: "hidden" }}>
              {over ? (
                <>
                  <View style={{ position: "absolute", left: 0, width: `${pc(r.last)}%` as any, height: "100%", backgroundColor: r.c }} />
                  <View
                    style={{
                      position: "absolute",
                      left: `${pc(r.last)}%` as any,
                      width: `${(+pc(r.cur) - +pc(r.last)).toFixed(1)}%` as any,
                      height: "100%",
                      backgroundColor: mix(r.c, 50, "#fff"),
                    }}
                  />
                </>
              ) : (
                <View style={{ width: `${pc(r.cur)}%` as any, height: "100%", backgroundColor: r.c, opacity: r.ahead ? 1 : 0.85 }} />
              )}
              <View style={{ position: "absolute", left: `${pc(r.last)}%` as any, top: -2, width: 2, height: 14, backgroundColor: t.ink }} />
              {r.last ? (
                <View style={{ position: "absolute", left: `${pc(r.then)}%` as any, top: -1, width: 2, height: 12, backgroundColor: "#fff", borderWidth: 1, borderColor: t.ink }} />
              ) : null}
            </View>
            <Txt size={12}>
              <Txt w={700}>{val(r, r.cur)}</Txt>
              <Txt color={t.muted}> / {val(r, r.then)}</Txt>
            </Txt>
          </View>
        );
      })}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Txt size={12} color={t.muted}>
          {C.first ? `Next ${C.P === "w" ? "week" : "month"}, beat these numbers` : `= This time last ${C.P === "w" ? "week" : "month"}`}
        </Txt>
        <Btn a="g-rings" accessibilityLabel="Edit rings" style={{ padding: 6 }}>
          <Txt w={800} color={t.muted}>
            •••
          </Txt>
        </Btn>
      </View>
    </View>
    </TourSpot>
  );
}

export function LiftBlock() {
  const t = useT();
  const { width } = useWindowDimensions();
  const C = gymMonthCmp();
  if (!C) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 8 }}>
        <TourSpot sel=".lift-wrap" radius={999}>
          <LiftBtn />
        </TourSpot>
      </View>
    );
  }
  const FIRST = C.first;
  const _t = today();
  const _dl = C.P === "w" ? 6 - ((_t.getDay() + 6) % 7) : new Date(_t.getFullYear(), _t.getMonth() + 1, 0).getDate() - _t.getDate();
  const box = Math.min(280, width - 32);
  return (
    <View style={{ alignItems: "center", gap: 10, width: "100%" }}>
      <TourSpot sel=".lr-box">
        <View style={{ width: box, height: box, alignItems: "center", justifyContent: "center" }}>
          <SvgXml xml={ringsSvg(C)} width={box} height={box} style={{ position: "absolute" }} />
          <TourSpot sel=".lift-wrap" radius={999}>
            <LiftBtn />
          </TourSpot>
        </View>
      </TourSpot>
      {!FIRST ? (
        <TourSpot sel=".lr-stars2" radius={8}>
          <View style={{ flexDirection: "row", gap: 6 }} accessibilityLabel={`${C.stars} of 3 ahead of last month`}>
            {[1, 2, 3].map((i) => (
              <Txt key={i} size={18} color={C.stars >= i ? t.goldB : t.cell}>
                ★
              </Txt>
            ))}
          </View>
        </TourSpot>
      ) : null}
      <Txt size={12} color={t.muted} center>
        {FIRST ? "Sets the standard · " : ""}
        {C.P === "w" ? "Week" : "Month"} · {_dl === 0 ? "Last day" : `${_dl} day${_dl === 1 ? "" : "s"} left`}
      </Txt>
      <LiftBars C={C} />
    </View>
  );
}

/** Prototype beatCard — currently short-circuits to "" when gymMonthCmp returns (rings own the UI). */
export function BeatCard() {
  return null;
}

/** Prototype formStrip — hidden while Tom rethinks the meter. */
export function FormStrip() {
  return null;
}
