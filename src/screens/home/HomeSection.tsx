/* Home landing (prototype renderHome). */
import React, { useCallback } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { Page, usePage } from "../../app/Page";
import { S, useApp, today, DAYS, MONTHS, buzz, render } from "../../core";
import {
  homeTiles, homeAvail, HOME_TILES, homeEditStart, homeHide, homeSort,
} from "../../logic/home";
import { useT } from "../../theme/theme";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { IconBtn } from "../../ui/kit";
import { PlayerCard } from "./PlayerCard";
import { DayRingsCard } from "./DayRings";
import { TodoList } from "./TodoList";
import { JournalCard } from "../meta/JournalCard";
import { TourSpot } from "../../ui/tourSpot";

export function HomeSection() {
  useApp();
  const t = useT();
  const { ghost } = usePage();
  const d = today();
  const editing = !!S.homeEdit;
  const order = editing
    ? homeSort(homeAvail(), undefined as any).filter((k: string) => !S.homeEdit.hide[k])
    : homeTiles(homeAvail());
  const hide = homeHide();
  const startHomeEdit = useCallback(() => {
    if (ghost || S.homeEdit || S.skillSheet || S.previewSkin) return;
    S.homeEdit = homeEditStart();
    S.homeAnim = false;
    buzz([12, 30, 12]);
    render();
  }, [ghost]);
  const tileLongPress = Gesture.LongPress()
    .minDuration(560)
    .maxDistance(12)
    .onStart(() => {
      runOnJS(startHomeEdit)();
    });

  return (
    <Page>
      <View style={{ gap: 4, marginBottom: 2 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
          <Txt d w={900} size={36} caps ls={-0.5} accessibilityLabel="Uplift XP">
            UPLIFT
            <Txt d w={900} size={36} color={t.accent}>
              XP
            </Txt>
          </Txt>
          {editing ? (
            <IconBtn icon="check" a="hm-done" label="Save home screen" pressed />
          ) : (
            <TourSpot sel=".hm-edit" radius={12}>
              <IconBtn icon="settings" a="h-settings" label="Settings" />
            </TourSpot>
          )}
        </View>
        <Txt w={700} size={11} caps ls={2.4} color={t.muted}>
          {DAYS[d.getDay()]} {d.getDate()} {MONTHS[d.getMonth()]}
        </Txt>
      </View>

      <PlayerCard />

      {editing ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 }}>
          <Icon name="grip-vertical" size={16} color={t.muted} />
          <Txt w={600} size={13} color={t.muted} style={{ flex: 1 }}>Tap − to remove a section</Txt>
          <Btn a="hm-done" style={{ height: 34, paddingHorizontal: 14, borderRadius: 10, backgroundColor: t.accent, justifyContent: "center" }}>
            <Txt w={700} size={13} color={t.onAccent}>Done</Txt>
          </Btn>
        </View>
      ) : null}

      {/* Long-press only on the tile row — don't wrap the whole page (blocks scroll). */}
      <GestureDetector gesture={tileLongPress}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {order.map((k: string) => {
            const meta = HOME_TILES[k];
            if (!meta) return null;
            const w = order.length === 1 ? "100%" : order.length === 3 ? "31%" : "48%";
            const color = meta[2] === "var(--h-c)" ? t.hc : meta[2] === "var(--g-c)" ? t.gc : meta[2] === "var(--n-c)" ? t.nc : meta[2] === "var(--k-c)" ? t.kc : t.accent;
            /* Outer ring → page-bg gap → inner ring + dark face (matches home mock) */
            const ring = {
              borderWidth: 2,
              borderColor: color,
              borderRadius: 18,
              padding: 3,
              backgroundColor: t.bg,
            };
            const face = {
              height: 52,
              borderRadius: 14,
              paddingHorizontal: 16,
              flexDirection: "row" as const,
              alignItems: "center" as const,
              justifyContent: "center" as const,
              gap: 10,
              backgroundColor: t.surface,
              borderWidth: 2,
              borderColor: color,
            };
            const inner = (
              <>
                <Icon name={meta[1]} size={22} color={color} />
                <Txt d w={800} size={16} caps color="#fff" numberOfLines={1} adjustsFontSizeToFit>
                  {meta[0]}
                </Txt>
              </>
            );
            if (editing) {
              return (
                <View key={k} style={[{ width: w as any }, ring, { position: "relative" }]}>
                  <View style={face}>{inner}</View>
                  {order.length > 1 ? (
                    <Btn a="hm-hide" v={k} accessibilityLabel={`Remove ${meta[0]} from home`} style={{ position: "absolute", top: -6, right: -6, width: 26, height: 26, borderRadius: 13, backgroundColor: "rgba(0,0,0,.45)", alignItems: "center", justifyContent: "center", zIndex: 2 }}>
                      <Icon name="minus" size={14} color="#fff" />
                    </Btn>
                  ) : null}
                </View>
              );
            }
            const go = k === "skills" ? "craft" : k;
            const tile = (
              <View style={[{ width: "100%" }, ring]}>
                <Btn a="section" v={go} accessibilityLabel={meta[0]} style={face}>
                  {inner}
                </Btn>
              </View>
            );
            const sel = k === "habits" ? ".tri-btn.t1" : k === "gym" ? ".tri-btn.t3" : "";
            return sel ? (
              <TourSpot key={k} sel={sel} style={{ width: w as any }}>
                {tile}
              </TourSpot>
            ) : (
              <View key={k} style={{ width: w as any }}>
                {tile}
              </View>
            );
          })}
        </View>
      </GestureDetector>

      {editing ? (
        <HomeTray />
      ) : null}

      {!hide.gym || !hide.habits ? <DayRingsCard /> : null}

      {/* jr-card is the card itself — don't wrap in a second surface box */}
      <JournalCard>
        <TodoList compact />
      </JournalCard>
    </Page>
  );
}

function HomeTray() {
  const t = useT();
  const E = S.homeEdit;
  if (!E) return null;
  const hidT = homeSort(homeAvail(), E.order).filter((k: string) => E.hide[k]);
  if (!hidT.length) return null;
  return (
    <View style={{ gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: t.line }}>
      <Txt w={650} size={12} color={t.muted}>Removed · tap to add back</Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {hidT.map((k: string) => {
          const meta = HOME_TILES[k];
          const color = meta[2] === "var(--h-c)" ? t.hc : meta[2] === "var(--g-c)" ? t.gc : t.accent;
          return (
            <Btn key={k} a="hm-show" v={k} style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: color }}>
              <Icon name="plus" size={14} color={color} />
              <Icon name={meta[1]} size={14} color={color} />
              <Txt w={700} size={13} color={color}>{meta[0]}</Txt>
            </Btn>
          );
        })}
      </View>
    </View>
  );
}
