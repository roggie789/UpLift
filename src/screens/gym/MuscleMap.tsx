/* Muscle map card + figure (prototype musFig / muscleCard / musSheet body). */
import React from "react";
import { View, useWindowDimensions } from "react-native";
import { SvgXml } from "react-native-svg";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import {
  MUS,
  MUS_FRONT,
  MUS_BACK,
  MUS_TARGET,
  PPL,
  musWeek,
  musLvl,
  fmtSetsN,
  musSuggest,
} from "../../logic/gymStats";
import { G } from "../../core/state";

function musFigXml(map: Record<string, string>, W: any, ink: string, cell: string) {
  const mir = (s: string) => `<g transform="matrix(-1 0 0 1 120 0)">${s}</g>`;
  const base = `<ellipse fill="${cell}" cx="60" cy="17" rx="10" ry="12"/><rect fill="${cell}" x="54.5" y="27" width="11" height="8" rx="3"/>
    <path fill="${cell}" d="M51 104 Q60 109 69 104 L69 112 Q60 115 51 112 Z"/><ellipse fill="${cell}" cx="29.5" cy="111" rx="4" ry="4.5"/><ellipse fill="${cell}" cx="90.5" cy="111" rx="4" ry="4.5"/>
    <ellipse fill="${cell}" cx="48.5" cy="158.5" rx="5" ry="3.5"/><ellipse fill="${cell}" cx="71.5" cy="158.5" rx="5" ry="3.5"/><path fill="${cell}" d="M45 199 h7 l1.5 6 h-10 Z M68 199 h7 l1.5 6 h-10 Z"/>`;
  const opac = [0.12, 0.35, 0.65, 1];
  const parts = Object.entries(map)
    .map(([k, d]) => {
      const v = W[k].sets,
        l = musLvl(v),
        c = PPL[MUS[k][1]].c;
      const fill = mix(c, opac[l] * 100, cell);
      const p = `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-opacity=".12" stroke-width=".6"/>`;
      return `<g>${p}${mir(p)}</g>`;
    })
    .join("");
  return `<svg viewBox="22 2 76 206" xmlns="http://www.w3.org/2000/svg">${base}${parts}</svg>`;
}

function MusFig({ map, W, label }: { map: Record<string, string>; W: any; label: string }) {
  const t = useT();
  const { width } = useWindowDimensions();
  const w = Math.min(140, (width - 48) / 2 - 8);
  const xml = musFigXml(map, W, t.ink, t.cell);
  return (
    <View style={{ alignItems: "center", gap: 6, flex: 1 }}>
      <SvgXml xml={xml} width={w} height={w * (206 / 76)} />
      <Txt size={12} w={650} color={t.muted}>
        {label}
      </Txt>
      {/* hit targets for each muscle */}
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 24, flexDirection: "row", flexWrap: "wrap", opacity: 0 }}>
        {Object.keys(map).map((k) => (
          <Btn key={k} a="g-mm-open" v={k} style={{ width: "50%", height: "25%" }} accessibilityLabel={`${MUS[k][0]}: ${fmtSetsN(W[k].sets)} sets in the last 7 days`} />
        ))}
      </View>
    </View>
  );
}

export function MuscleCard() {
  const t = useT();
  const W = musWeek();
  const keys = Object.keys(MUS);
  const hit = keys.filter((k) => W[k].sets > 0).length;
  const need = keys.filter((k) => W[k].sets < 5).sort((a, b) => W[a].sets - W[b].sets);
  const keyLbl = ["0", "1–4", "5–9", "10+"];
  return (
    <View
      accessibilityLabel="Muscle map"
      style={{ backgroundColor: t.surface, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 14, gap: 12, boxShadow: t.shadow }}
    >
      <View>
        <Txt d w={800} size={18}>
          Muscle map
        </Txt>
        <Txt size={12} color={t.muted}>
          Last 7 days · {hit}/{keys.length} muscles hit
        </Txt>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Txt size={11} w={700} caps ls={0.6} color={t.faint}>
          Sets
        </Txt>
        {keyLbl.map((lab, i) => (
          <View key={lab} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: mix(t.accent, [12, 35, 65, 100][i], t.cell) }} />
            <Txt size={11} color={t.muted}>
              {lab}
            </Txt>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <MusFig map={MUS_FRONT} W={W} label="Front" />
        <MusFig map={MUS_BACK} W={W} label="Back" />
      </View>
      {need.length ? (
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="target" size={16} color={t.ink} />
            <Txt w={700}>Needs work</Txt>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {need.map((k) => {
              const c = PPL[MUS[k][1]].c;
              return (
                <Btn
                  key={k}
                  a="g-mm-open"
                  v={k}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingVertical: 6,
                    paddingHorizontal: 10,
                    borderRadius: 99,
                    backgroundColor: mix(c, 14, t.surface),
                    borderWidth: 1,
                    borderColor: mix(c, 40, "transparent"),
                  }}
                >
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
                  <Txt size={13} w={650}>
                    {MUS[k][0]}
                  </Txt>
                  <Txt size={12} color={t.muted}>
                    {fmtSetsN(W[k].sets)}
                  </Txt>
                </Btn>
              );
            })}
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Icon name="trophy" size={16} color={t.goldB} />
          <Txt size={13} color={t.muted}>
            Every muscle has 5+ sets this week. Nice balance.
          </Txt>
        </View>
      )}
    </View>
  );
}

/** Sheet body for a muscle (prototype musSheet). GymSheet / gymAction opens it. */
export function MusSheetBody({ muscleKey }: { muscleKey: string }) {
  const t = useT();
  const k = muscleKey;
  const W = musWeek();
  const o = W[k];
  if (!o || !MUS[k]) return null;
  const [name, side] = MUS[k];
  const c = PPL[side].c;
  const pct = Math.min(100, (o.sets / MUS_TARGET) * 100);
  const days = o.last ? Math.floor((Date.now() - o.last) / 864e5) : null;
  const act = !!G().active && !G().active.editOf;
  const fed = Object.entries(o.ex).sort((a: any, b: any) => b[1] - a[1]);
  const sug = musSuggest(k);
  return (
    <View style={{ gap: 14 }}>
      <Txt size={12} w={700} caps ls={0.8} color={c}>
        {PPL[side].name} · last 7 days
      </Txt>
      <Txt d w={800} size={22}>
        {name}
      </Txt>
      <View style={{ alignItems: "center", gap: 4 }}>
        <Txt d w={900} size={40} color={c}>
          {fmtSetsN(o.sets)}
        </Txt>
        <Txt size={13} color={t.muted}>
          of ~{MUS_TARGET} sets
        </Txt>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: t.cell, overflow: "hidden" }}>
        <View style={{ width: `${pct}%` as any, height: "100%", backgroundColor: c }} />
      </View>
      <Txt size={13} color={t.muted}>
        {o.sets ? `Last hit ${days === 0 ? "today" : days === 1 ? "yesterday" : days + " days ago"}.` : "Not trained in the last 7 days."}{" "}
        {o.sets >= MUS_TARGET
          ? "Plenty this week."
          : o.sets
            ? `About ${fmtSetsN(Math.max(0, MUS_TARGET - o.sets))} more sets to reach ~${MUS_TARGET}.`
            : `Aim for about ${MUS_TARGET} sets a week.`}
      </Txt>
      {fed.length ? (
        <View style={{ gap: 6 }}>
          <Txt size={12} w={650} caps ls={0.6} color={t.muted}>
            This week
          </Txt>
          {fed.map(([n, v]) => (
            <View key={n} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}>
              <Txt style={{ flex: 1 }}>{n}</Txt>
              <Txt w={700}>{fmtSetsN(v as number)}</Txt>
            </View>
          ))}
          <Txt size={12} color={t.faint}>
            Helper muscles count as half a set.
          </Txt>
        </View>
      ) : null}
      <View style={{ gap: 6 }}>
        <Txt size={12} w={650} caps ls={0.6} color={t.muted}>
          {act ? "Tap to add to your workout" : "Exercises that hit it"}
        </Txt>
        {sug.map(([n, mine]) =>
          act ? (
            <Btn
              key={n}
              a="g-mm-add"
              v={n}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: t.line,
              }}
            >
              <Txt>
                {n}
                {mine ? " " : ""}
                {mine ? (
                  <Txt color={t.muted} size={12}>
                    you've done this
                  </Txt>
                ) : null}
              </Txt>
              <Icon name="plus" size={18} color={t.accent} />
            </Btn>
          ) : (
            <View key={n} style={{ flexDirection: "row", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: t.line }}>
              <Txt>
                {n}
                {mine ? (
                  <Txt color={t.muted} size={12}>
                    {" "}
                    you've done this
                  </Txt>
                ) : null}
              </Txt>
            </View>
          )
        )}
      </View>
    </View>
  );
}
