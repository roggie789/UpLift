import React from "react";
import { View, useWindowDimensions } from "react-native";
import { Page } from "../../app/Page";
import { useApp } from "../../core";
import { SubHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { SecHead, Hint } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { coinTxt, gritBalance, SKINS, SKIN_CATS, SHOP_ORDER, curSkin, skinOwned, skModeNow } from "../../logic/meta";

export function ShopPage() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const bal = gritBalance(),
    cur = curSkin();
  const isDef = cur === "default" || cur === "dark",
    mode = cur === "dark" ? "dark" : cur === "default" ? "light" : skModeNow(cur);
  const tileW = (width - 32 - 20) / 3;

  const tile = (id: string) => {
    const sk = SKINS.find((z) => z.id === id);
    if (!sk) return null;
    const def = id === "default",
      own = skinOwned(id),
      on = def ? isDef : cur === id;
    const sw = def ? (mode === "dark" ? SKINS.find((z) => z.id === "dark")!.sw : sk.sw) : sk.sw;
    const tl = def ? ["#2F9E6B", "#EE5423", "#E3A21A", "#5B9BD5"] : sk.tiles || [sk.sw[2], sk.sw[2], sk.sw[3], sk.sw[3]];
    const act = on ? undefined : own ? { a: "h-equip", v: def ? (mode === "dark" ? "dark" : "default") : id } : { a: "h-preview", v: id };
    return (
      <Btn
        key={id}
        a={act?.a}
        v={act?.v}
        accessibilityLabel={`${def ? "Default" : sk.name}${on ? ", equipped" : own ? ", tap to equip" : ", " + coinTxt(sk.price || 0) + ", tap to preview"}`}
        style={{
          width: tileW,
          flexDirection: "column",
          alignItems: "center",
          gap: 5,
          paddingVertical: 8,
          paddingHorizontal: 8,
          borderRadius: 16,
          backgroundColor: t.surface,
          borderWidth: 1.5,
          borderColor: on ? t.accent : t.line,
          boxShadow: on ? `0px 0px 0px 2px ${mix(t.accent, 35, "transparent")}` : undefined,
          opacity: own || on ? 1 : 1,
        }}
      >
        <View style={{ position: "relative", width: "100%", aspectRatio: 1, borderRadius: 12, backgroundColor: sw[0], overflow: "hidden", alignItems: "center", justifyContent: "center" }}>
          {def ? <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundImage: "linear-gradient(135deg, #F3F2EF 50%, #1A1A19 50%)" }} /> : null}
          <View style={{ width: "70%", height: "58%", borderRadius: 9, backgroundColor: sw[1], padding: 7, gap: 6, boxShadow: "0px 2px 6px rgba(0,0,0,.18)" }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: sw[2], width: "70%" }} />
            <View style={{ flex: 1, flexDirection: "row", gap: 4 }}>
              {tl.slice(0, 2).map((c, i) => (
                <View key={i} style={{ flex: 1, borderRadius: 4, backgroundColor: c }} />
              ))}
            </View>
          </View>
          {on ? (
            <View style={{ position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: t.accent, alignItems: "center", justifyContent: "center" }}>
              <Icon name="check" size={13} color="#fff" />
            </View>
          ) : !own ? (
            <View style={{ position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,.45)", alignItems: "center", justifyContent: "center" }}>
              <Icon name="lock" size={13} color="#fff" />
            </View>
          ) : null}
        </View>
        <Txt w={850} size={13} color={own || on ? t.ink : t.muted} numberOfLines={1}>
          {def ? "Default" : sk.name}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
          {!on && !own ? <Icon name="coins" size={12} color={t.goldB} /> : null}
          <Txt w={800} size={11.5} color={t.muted}>
            {on ? "Equipped" : own ? "Owned" : (sk.price || 0).toLocaleString("en-GB")}
          </Txt>
        </View>
      </Btn>
    );
  };

  const ALL = Object.values(SHOP_ORDER).flat();
  const legacy = SKINS.filter((z) => !z.rank && z.id !== "default" && z.id !== "dark" && !ALL.includes(z.id) && skinOwned(z.id)).map((z) => z.id);
  const owned = ["default", ...ALL.filter((id) => skinOwned(id)), ...legacy].sort((a, b) => {
    const o = (id: string) => (id === "default" ? (isDef ? 1 : 0) : cur === id ? 1 : 0);
    return o(b) - o(a);
  });
  const cats = SKIN_CATS.map(([k, n, pr]) => {
    const ids = SHOP_ORDER[k].filter((id) => !skinOwned(id));
    if (!ids.length) return null;
    return (
      <View key={k} style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          {n ? <Txt d w={800} size={19}>{n}</Txt> : <View />}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon name="coins" size={14} color={t.goldB} />
            <Txt w={850} size={13} color={t.goldInk || t.goldB}>{pr.toLocaleString("en-GB")}</Txt>
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{ids.map(tile)}</View>
      </View>
    );
  });
  const hasCats = cats.some(Boolean);

  return (
    <Page>
      <SubHead
        title="Shop"
        back="section"
        backV="home"
        right={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
            <Icon name="coins" size={16} color={t.goldB} />
            <Txt w={800} size={14}>{bal.toLocaleString("en-GB")}</Txt>
          </View>
        }
      />
      <View style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
        {(
          [
            ["light", "sun", "Light"],
            ["dark", "moon", "Dark"],
          ] as const
        ).map(([v, ic, lab]) => (
          <Btn key={v} a="h-shopmode" v={v} accessibilityState={{ selected: mode === v }} style={{ flex: 1, height: 44, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, backgroundColor: mode === v ? t.ink : "transparent" }}>
            <Icon name={ic} size={18} color={mode === v ? t.bg : t.muted} />
            <Txt w={850} size={15} color={mode === v ? t.bg : t.muted}>{lab}</Txt>
          </Btn>
        ))}
      </View>
      <SecHead title="Owned" />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{owned.map(tile)}</View>
      {cats}
      {hasCats ? <Hint>Tap a theme to preview it.</Hint> : null}
      <View style={{ flexDirection: "row", gap: 12, padding: 14, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, alignItems: "center" }}>
        <Icon name="timer" size={22} color={t.muted} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={800} size={15}>More to come</Txt>
          <Txt size={13} color={t.muted}>New themes are on the way. Keep earning coins.</Txt>
        </View>
      </View>
    </Page>
  );
}
