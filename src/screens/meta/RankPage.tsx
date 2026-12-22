import React from "react";
import { View, useWindowDimensions } from "react-native";
import { Page } from "../../app/Page";
import { useApp, S } from "../../core";
import { today, MON, keyOf } from "../../core/dates";
import { SubHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { SecHead, Bar } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { SvgXml } from "react-native-svg";
import { rankNow, rankMonth, rankBadge, MRANKS, histFirst } from "../../logic/meta";

export function RankPage() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const td = today(),
    first = typeof histFirst === "function" ? histFirst() : keyOf(td);
  const M = rankNow(),
    cur = M.r || { name: "Bronze I", c1: "#CD7F32", c2: "#8B5A2B", min: 0 },
    nx = M.next,
    pct = nx ? Math.round((100 * (M.rp - cur.min)) / (nx.min - cur.min)) : 100;
  const L: any[] = [];
  for (let i = 0; i < 24; i++) {
    const d = new Date(td.getFullYear(), td.getMonth() - i, 1);
    if (i > 0 && keyOf(new Date(d.getFullYear(), d.getMonth() + 1, 0)) < first) break;
    L.push({ d, ...rankMonth(d.getFullYear(), d.getMonth()) });
  }
  const lad = S.rkLadder;
  const tileW = (width - 32 - 20) / 3;
  const badge96 = rankBadge(cur, 96);
  const ranks = Array.isArray(MRANKS) && (MRANKS as any).length ? [...(MRANKS as any[])].reverse() : [];

  return (
    <Page>
      <SubHead title="Rank" back="section" backV="home" />
      <View
        style={{
          alignItems: "center",
          gap: 4,
          paddingTop: 18,
          paddingBottom: 16,
          paddingHorizontal: 16,
          borderRadius: 22,
          backgroundColor: t.surface,
          backgroundImage: `radial-gradient(90% 80% at 50% 20%, ${mix(cur.c1, 22, "transparent")}, transparent 70%)`,
          borderWidth: 1.5,
          borderColor: mix(cur.c1, 40, t.line),
        }}
      >
        {badge96 ? <SvgXml xml={badge96} width={96} height={106} /> : null}
        <Txt d w={900} size={30} caps style={{ marginTop: 6 }}>{cur.name}</Txt>
        <Txt w={850} size={14} color={t.muted}>{`${M.rp ?? 0} RP`}</Txt>
        {nx ? (
          <>
            <Bar pct={pct} color={cur.c1} h={10} style={{ width: "100%", marginTop: 8 }} />
            <Txt w={800} size={12} color={t.muted}>{`${nx.min - M.rp} RP to ${nx.name}`}</Txt>
          </>
        ) : (
          <Txt w={800} size={12} color={t.muted}>Top rank</Txt>
        )}
      </View>
      {L.length ? (
        <>
          <SecHead title="Rank history" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
            {L.map((x, i) => {
              const b = rankBadge(x.fin.r, 64);
              return (
                <View
                  key={i}
                  style={{
                    width: tileW,
                    alignItems: "center",
                    gap: 3,
                    paddingTop: 12,
                    paddingBottom: 10,
                    paddingHorizontal: 6,
                    borderRadius: 16,
                    backgroundColor: t.surface,
                    borderWidth: 1,
                    borderColor: x.cur ? t.gc : t.line,
                  }}
                >
                  <View style={{ height: 72, alignItems: "center", justifyContent: "center" }}>{b ? <SvgXml xml={b} width={64} height={70} /> : null}</View>
                  <Txt d w={900} size={13.5} caps center numberOfLines={1}>{x.fin.r.name}</Txt>
                  <Txt w={800} size={11.5} color={t.muted}>
                    {`${MON[x.d.getMonth()]}${x.d.getFullYear() !== td.getFullYear() ? " " + x.d.getFullYear() : ""}${x.cur ? " · so far" : ""}`}
                  </Txt>
                  <Txt w={850} size={10.5} color={t.muted} center>{`Peaked ${x.peak.r.name}`}</Txt>
                </View>
              );
            })}
          </View>
        </>
      ) : null}
      <View style={{ marginTop: 10, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, overflow: "hidden" }}>
        <Btn a="rk-ladder" accessibilityState={{ expanded: !!lad }} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 }}>
          <View style={{ width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: mix(t.gc, 16, "transparent") }}>
            <Icon name="trophy" size={19} color={t.gc} />
          </View>
          <Txt w={900} size={16} style={{ flex: 1 }}>Rank ladder</Txt>
          <Icon name={lad ? "chevron-up" : "chevron-down"} size={18} color={t.muted} />
        </Btn>
        {lad ? (
          <View style={{ paddingHorizontal: 10, paddingBottom: 10, gap: 2 }}>
            {ranks.map((r: any) => {
              const on = r.name === cur.name;
              const b = rankBadge(r, 34);
              return (
                <View
                  key={r.name}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingVertical: 5,
                    paddingHorizontal: 8,
                    borderRadius: 12,
                    backgroundColor: on ? mix(r.c1, 18, "transparent") : "transparent",
                  }}
                >
                  {b ? <SvgXml xml={b} width={34} height={37} /> : null}
                  <Txt w={900} size={14.5} style={{ flex: 1 }}>{r.name}</Txt>
                  <Txt w={800} size={12.5} color={t.muted}>{`${r.min} RP`}</Txt>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    </Page>
  );
}
