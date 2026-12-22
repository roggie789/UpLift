/* Day & week rings widget (prototype dayRingsWidget) — JSX + SvgXml. */
import React from "react";
import { View, useWindowDimensions } from "react-native";
import { SvgXml } from "react-native-svg";
import { useApp, weekKey, parse } from "../../core";
import { ringCfg, trackData, weekScore2, RTRACKS, tok } from "../../logic/home";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { TourSpot } from "../../ui/tourSpot";
function ringsSvg(tracks: string[], t: any) {
  const cx = 132, SW = 10, gap = 3;
  const dk = (c: string) => (c === "var(--g-c)" ? mix(tok(c, t), 80, "#5a5a5a") : mix(tok(c, t), 94, "#000"));
  const lt = (c: string) => mix(tok(c, t), 72, "#fff");
  let rad = 124, rings = "";
  const ring = (rad: number, c: string, seg: number, on: number) => {
    const L = 2 * Math.PI * rad, n = Math.max(1, seg);
    let arcs = "";
    for (let j = 0; j < Math.min(on, n); j++)
      arcs += `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="${c}" stroke-width="${SW}" stroke-dasharray="${(L / n).toFixed(2)} ${L.toFixed(2)}" stroke-dashoffset="${(-L * j / n).toFixed(2)}"/>`;
    let tk2 = "";
    if (n > 1) for (let k = 0; k < n; k++) {
      const a = 2 * Math.PI * k / n;
      tk2 += `<line x1="${(cx + (rad - SW / 2) * Math.cos(a)).toFixed(2)}" y1="${(cx + (rad - SW / 2) * Math.sin(a)).toFixed(2)}" x2="${(cx + (rad + SW / 2) * Math.cos(a)).toFixed(2)}" y2="${(cx + (rad + SW / 2) * Math.sin(a)).toFixed(2)}" stroke="${mix(c, 45, "#000")}" stroke-width="2"/>`;
    }
    return `<circle cx="${cx}" cy="${cx}" r="${rad}" fill="none" stroke="${c}" stroke-opacity=".28" stroke-width="${SW}"/>${arcs}<g>${tk2}</g>`;
  };
  const D = tracks.map((tr) => ({ t: tr, ...trackData(tr) }));
  D.forEach((d) => {
    const c = RTRACKS[d.t][2];
    rings += ring(rad, dk(c), d.week.seg, d.week.on);
    if (d.day) { rad -= SW + gap + (tracks.length < 3 ? 3 : 0); rings += ring(rad, lt(c), d.day.seg, d.day.on); }
    rad -= SW + gap + (tracks.length < 3 ? 3 : 0);
  });
  return { xml: `<svg viewBox="0 0 264 264"><g transform="rotate(-90 ${cx} ${cx})">${rings}</g></svg>`, D, lt, dk, coreR: rad + SW / 2 - 1 };
}

export function DayRingsCard() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const cfg = ringCfg();
  const { xml, D, lt, dk, coreR } = ringsSvg(cfg.tracks, t);
  const wkScore = weekScore2(parse(weekKey()), undefined as any);
  const ringW = Math.min(200, Math.max(120, width * 0.42));
  const corePct = (coreR * 2 / 264) * ringW;

  return (
    <TourSpot sel=".dr-card">
    <View style={{ backgroundColor: t.surface, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 14, gap: 12, boxShadow: t.shadow }}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <View style={{ width: ringW, height: ringW, alignItems: "center", justifyContent: "center" }}>
          <SvgXml xml={xml} width={ringW} height={ringW} />
          <Btn a="rg-edit" accessibilityLabel={`Week score ${wkScore} out of 100. Ring goals`} style={{ position: "absolute", width: corePct, height: corePct, borderRadius: 999, alignItems: "center", justifyContent: "center" }}>
            <Txt d w={900} size={Math.max(22, corePct * 0.38)} color={wkScore >= 100 ? t.goldInk : t.ink}>
              {wkScore}
            </Txt>
          </Btn>
        </View>
        <View style={{ flex: 1, gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt d w={800} size={15} caps ls={0.6}>
              This week
            </Txt>
            <Btn a="rg-edit" accessibilityLabel="Choose rings and goals" style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" }}>
              <Icon name="settings-2" size={16} color={t.faint} />
            </Btn>
          </View>
          {D.map((d) => {
            const c = RTRACKS[d.t][2];
            const col = tok(c, t);
            return (
              <View key={d.t} style={{ gap: 3 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Icon name={RTRACKS[d.t][1]} size={15} color={col} />
                  <Txt w={800} size={13} caps color={col}>
                    {RTRACKS[d.t][0]}
                  </Txt>
                </View>
                {d.day ? (
                  <Txt w={600} size={12.5} color={t.muted}>
                    Today {d.day.txt}
                  </Txt>
                ) : null}
                <Txt w={600} size={12.5} color={t.muted}>
                  Week {d.week.txt}
                  {d.t === "habits" ? " days" : ""}
                </Txt>
              </View>
            );
          })}
        </View>
      </View>
      <Btn a="section" v="rhist" style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: t.line }}>
        <Icon name="calendar-days" size={16} color={t.accent} />
        <Txt w={700} size={13} caps ls={0.8} color={t.accent} style={{ flex: 1 }}>
          History
        </Txt>
        <Icon name="chevron-right" size={16} color={t.accent} />
      </Btn>
    </View>
    </TourSpot>
  );
}
