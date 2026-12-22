/* Player card on Home (prototype renderHome PLAYER block). */
import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import { S, useApp, reduceFX } from "../../core";
import { playerXP, playerLvl, rankFor, rankNow, rankBadge, gritBalance } from "../../logic/home";
import { useT } from "../../theme/theme";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { TourSpot } from "../../ui/tourSpot";

export function PlayerCard() {
  useApp();
  const t = useT();
  const anim = !!S.homeAnim;
  const x = playerXP();
  const L = playerLvl(x.total);
  const lt = rankFor(L.L);
  const MR = rankNow();
  const rk = { ...MR.r, title: lt.title };
  const nextRk = MR.next;
  const bal = gritBalance();
  const name = S.profile?.name && S.profile.name !== "You" ? S.profile.name : "";
  const bar = useSharedValue(anim ? 0 : L.pct);
  const count = useSharedValue(anim ? 0 : bal);

  useEffect(() => {
    if (!anim) return;
    S.homeAnim = false;
    if (reduceFX()) { bar.value = L.pct; count.value = bal; return; }
    bar.value = withTiming(L.pct, { duration: 900, easing: Easing.out(Easing.cubic) });
    count.value = withTiming(bal, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, []);

  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value}%` as any }));

  return (
    <TourSpot sel=".pcard">
    <View
      style={{
        backgroundColor: t.surface,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: t.line,
        padding: 14,
        gap: 10,
        boxShadow: t.shadow,
        borderTopWidth: 3,
        borderTopColor: rk.c1,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Btn a="h-mrank" accessibilityLabel={`${rk.name}, ${MR.rp} rank points. See rank`} style={{ paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, backgroundColor: t.surface2 }}>
          <Txt w={700} size={12}>
            {rk.name}
            <Txt w={500} size={12} color={t.muted}>
              {" "}
              · {MR.rp} RP
            </Txt>
          </Txt>
        </Btn>
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
          <Btn a="section" v="friends" accessibilityLabel="Friends" style={{ width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
            <Icon name="users" size={16} color={t.ink} />
          </Btn>
          <Btn a="section" v="shop" accessibilityLabel={`${bal} coins. Open the shop`} style={{ flexDirection: "row", alignItems: "center", gap: 4, height: 36, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface2 }}>
            <Icon name="coins" size={14} color={t.goldInk} />
            <Txt w={800} size={13}>
              {bal.toLocaleString("en-GB")}
            </Txt>
            <View style={{ width: 1, height: 14, backgroundColor: t.line, marginHorizontal: 2 }} />
            <Icon name="shopping-bag" size={14} color={t.ink} />
          </Btn>
          <Btn a="sk-profile" accessibilityLabel="Edit player card: name and colour" style={{ width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" }}>
            <Icon name="ellipsis" size={16} color={t.muted} />
          </Btn>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Btn a="h-mrank" accessibilityLabel="Monthly rank">
          <SvgXml xml={rankBadge(rk, 74).replace(/style="filter:[^"]*"/, "")} width={74} height={81} />
        </Btn>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt d w={800} size={22} numberOfLines={1} adjustsFontSizeToFit>
            {name || "Player"}
          </Txt>
          <Txt w={600} size={13} color={t.muted}>
            Level <Txt w={800} size={13}>{L.L}</Txt> · {rk.title}
          </Txt>
        </View>
      </View>
      <View style={{ height: 8, borderRadius: 99, backgroundColor: t.cell, overflow: "hidden" }}>
        <Animated.View style={[{ height: "100%", borderRadius: 99, backgroundColor: rk.c1 }, barStyle]} />
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <Txt w={600} size={12.5} color={t.muted} style={{ flex: 1 }} numberOfLines={1}>
          <Txt w={800} size={12.5} color={t.ink}>
            {x.total.toLocaleString("en-GB")} XP
          </Txt>
          {" · "}
          {Math.round(L.need - L.into).toLocaleString("en-GB")} to Level {L.L + 1}
        </Txt>
        {nextRk ? (
          <Txt w={600} size={12.5} color={t.muted} numberOfLines={1}>
            {nextRk.min - MR.rp} RP to {nextRk.name}
          </Txt>
        ) : null}
      </View>
    </View>
    </TourSpot>
  );
}
