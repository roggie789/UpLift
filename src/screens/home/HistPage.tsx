/* History pages: R2 weekly/monthly rings (HistPage) + mini rings history (RingHistPage). */
import React from "react";
import { View, useWindowDimensions } from "react-native";
import { SvgXml } from "react-native-svg";
import { Page } from "../../app/Page";
import { useApp } from "../../core";
import { histPageItems, ringHistItems, histRingsSVG, miniRingsSVG } from "../../logic/home";
import { useT } from "../../theme/theme";
import { BigHead } from "../../ui/chrome";
import { Seg } from "../../ui/kit";
import { Txt } from "../../ui/Txt";
import { Empty } from "../../ui/kit";

export function HistPage() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const { mode, items } = histPageItems();
  const col = Math.max(100, (width - 32 - 20) / 3);

  return (
    <Page>
      <BigHead title="History" back="section" backD={{ v: "home" }} />
      <Seg options={[["w", "Weeks"], ["m", "Months"]]} value={mode} a="hist-mode" />
      {items.length ? (
        <View style={{ backgroundColor: t.surface, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 12, flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {items.map((it: any, i: number) => (
            <View key={i} style={{ width: col, alignItems: "center", gap: 4 }}>
              <View style={{ width: col - 8, height: col - 8, alignItems: "center", justifyContent: "center" }}>
                <SvgXml xml={histRingsSVG(it.P.rings)} width={col - 8} height={col - 8} />
                <View style={{ position: "absolute", alignItems: "center" }}>
                  <Txt d w={900} size={18} color={it.P.score >= 100 ? t.goldInk : t.ink}>{it.P.score}</Txt>
                  <Txt w={600} size={9} color={t.faint}>100</Txt>
                </View>
              </View>
              <Txt w={700} size={12} center numberOfLines={1}>{it.label}</Txt>
              {it.sub ? <Txt w={500} size={11} color={t.faint} center>{it.sub}</Txt> : null}
            </View>
          ))}
        </View>
      ) : (
        <Empty>{mode === "w" ? "Your finished weeks will show up here." : "Your months will show up here."}</Empty>
      )}
    </Page>
  );
}

export function RingHistPage() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const { mode, items } = ringHistItems();
  const col = Math.max(100, (width - 32 - 20) / 3);

  return (
    <Page>
      <BigHead title="History" back="section" backD={{ v: "home" }} />
      <Seg options={[["w", "Weeks"], ["m", "Months"]]} value={mode} a="hist-mode" />
      {items.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {items.map((it: any, i: number) => (
            <View key={i} style={{ width: col, alignItems: "center", gap: 4, padding: 8, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1, borderColor: it.W.score >= 100 ? t.goldB : t.line }}>
              <View style={{ width: col - 20, height: col - 20, alignItems: "center", justifyContent: "center" }}>
                <SvgXml xml={miniRingsSVG(it.W)} width={col - 20} height={col - 20} />
                <Txt d w={900} size={20} style={{ position: "absolute" }} color={it.W.score >= 100 ? t.goldInk : t.ink}>{it.W.score}</Txt>
              </View>
              <Txt w={650} size={11} center numberOfLines={2}>{it.lab}</Txt>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.gc }} />
                <Txt w={600} size={11}>{it.W.gym.n}</Txt>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.hc }} />
                <Txt w={600} size={11}>{it.W.habits.n}d</Txt>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Empty>{mode === "m" ? "Your months will show up here." : "Your finished weeks will show up here."}</Empty>
      )}
    </Page>
  );
}
