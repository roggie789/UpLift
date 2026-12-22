/* Strength button + share card (prototype strengthBtn / strengthCard / areaBadge / scoreHex). */
import React from "react";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { S } from "../../core/state";
import { esc } from "../../core/util";
import { useT } from "../../theme/theme";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { STR, strengthScore, strTier, areaBadge, scoreHex } from "../../logic/gymStats";

export function StrengthBtn() {
  const t = useT();
  const Sc = strengthScore();
  const tier = strTier(Sc.total);
  const open = !!S.strOpen;
  const cell = (k: string, si: number) => {
    const r = STR.find((x: any) => x[0] === k)!;
    return (
      <View key={k} style={{ alignItems: "center", gap: 4, flex: 1 }} accessibilityLabel={`${r[1]} ${Sc.area[k] || 0} out of 100`}>
        <SvgXml xml={extractSvg(areaBadge(k, r[2], Sc.area[k], 92, si))} width={92} height={92 * 1.1} />
        <Txt size={12}>
          <Txt w={800}>{Sc.area[k] || 0}</Txt>/100
        </Txt>
        <Txt size={11} color={t.muted}>
          {r[1]}
        </Txt>
      </View>
    );
  };
  const hexXml = extractSvg(scoreHex(Sc.total, 104, 0));
  return (
    <View
      accessibilityLabel={`Strength ${Sc.total} out of 100: ${STR.map(([k, n]) => `${n} ${Sc.area[k] || 0}`).join(", ")}`}
      style={{
        backgroundColor: t.surface,
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: t.line,
        padding: 12,
        alignItems: "center",
        gap: 8,
        boxShadow: `0px 2px 0px ${t.ink}18`,
      }}
    >
      <Btn a="g-strength" accessibilityLabel="Open your strength card full screen to share" style={{ position: "absolute", top: 4, right: 4, width: 24, height: 24, alignItems: "center", justifyContent: "center", zIndex: 2 }}>
        <Icon name="maximize" size={15} color={t.muted} />
      </Btn>
      <Btn a="g-strtoggle" accessibilityLabel={`${open ? "Hide" : "Show"} your lift badges`} style={{ alignItems: "center", gap: 4 }}>
        <SvgXml xml={hexXml} width={104} height={104 * 1.1} />
        <Txt
          size={12}
          w={800}
          caps
          ls={1}
          style={{ color: tier.c1 }}
        >
          {tier.tier}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Txt size={12} color={t.muted}>
            {open ? "Hide lifts" : "Show lifts"}
          </Txt>
          <Icon name={open ? "chevron-up" : "chevron-down"} size={14} color={t.muted} />
        </View>
      </Btn>
      {open ? (
        <View style={{ flexDirection: "row", width: "100%", marginTop: 4 }}>
          {cell("push", 1)}
          {cell("pull", 2)}
          {cell("legs", 3)}
        </View>
      ) : null}
    </View>
  );
}

function extractSvg(html: string) {
  const m = html.match(/<svg[\s\S]*<\/svg>/);
  return m ? m[0] : html;
}

export function StrengthCard() {
  const t = useT();
  const Sc = strengthScore();
  const tier = strTier(Sc.total);
  const nm = S.profile && S.profile.name && S.profile.name !== "You" ? S.profile.name : "Player";
  return (
    <View
      style={{
        borderRadius: 20,
        padding: 3,
        backgroundImage: `linear-gradient(135deg, ${tier.c1}, ${tier.c2})`,
      }}
    >
      <View style={{ backgroundColor: t.surface, borderRadius: 17, padding: 18, alignItems: "center", gap: 14 }}>
        <Txt d w={900} size={28} center>
          {esc(nm)}
        </Txt>
        <View style={{ alignItems: "center", gap: 6 }}>
          <SvgXml xml={extractSvg(scoreHex(Sc.total, 112, 0))} width={112} height={112 * 1.1} />
          <Txt size={13} w={800} caps ls={1.2} color={Sc.trained ? tier.c1 : t.muted}>
            {Sc.trained ? tier.tier : "Unranked"}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", width: "100%" }}>
          {STR.map(([k, n, c]: any, i: number) => {
            const sc = Sc.area[k];
            return (
              <View key={k} style={{ flex: 1, alignItems: "center", gap: 4 }} accessibilityLabel={`${n} ${sc} out of 100`}>
                <SvgXml xml={extractSvg(areaBadge(k, c, sc, 66, 1 + i))} width={66} height={66 * 1.1} />
                <Txt size={13}>
                  <Txt w={800}>{sc || 0}</Txt>/100
                </Txt>
                <Txt size={12} color={t.muted}>
                  {n}
                </Txt>
              </View>
            );
          })}
        </View>
        {!Sc.hasBW ? (
          <Txt size={13} color={t.muted} center>
            Log your bodyweight to get rated
          </Txt>
        ) : null}
      </View>
    </View>
  );
}
