import React, { useState } from "react";
import { View, TextInput } from "react-native";
import { Page } from "../../app/Page";
import { useApp, S } from "../../core";
import { SubHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { GhostBtn, PrimaryBtn, SecHead, Hint } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { SvgXml } from "react-native-svg";
import { friendsList, frCode, SAM, rankByName, rankBadge, esc } from "../../logic/meta";

export function FriendsPage() {
  useApp();
  const t = useT();
  const P = S.profile || {},
    L = friendsList(),
    req = !P.samOk && !P.samNo;
  const fav: string[] = P.frFav || [];
  const [code, setCode] = useState("");
  S.frDraft = code;

  const row = (f: any) => {
    const on = fav.includes(f.id);
    const badge = rankBadge(rankByName(f.rank), 34);
    return (
      <View key={f.id} style={{ flexDirection: "row", alignItems: "stretch", borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, borderLeftWidth: 5, borderLeftColor: f.color, overflow: "hidden" }}>
        <Btn a="fr-open" v={f.id} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10, paddingLeft: 12, paddingRight: 4 }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: f.color, alignItems: "center", justifyContent: "center" }}>
            <Txt w={900} size={18} color="#fff">{esc(f.name[0])}</Txt>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt w={900} size={15.5}>{esc(f.name)}</Txt>
            <Txt w={750} size={12} color={t.muted}>{`Level ${f.level} · ${f.title}`}</Txt>
          </View>
          <View style={{ alignItems: "center", gap: 1 }}>
            {badge ? <SvgXml xml={badge} width={34} height={37} /> : null}
            <Txt w={850} size={10} color={t.muted}>{f.rank}</Txt>
          </View>
        </Btn>
        <Btn a="fr-fav" v={f.id} accessibilityLabel={`${on ? "Remove from" : "Add to"} favourites: ${f.name}`} style={{ width: 42, alignItems: "center", justifyContent: "center" }}>
          <Icon name="star" size={19} color={on ? "#F5C542" : t.faint} />
        </Btn>
      </View>
    );
  };

  const favL = fav.map((id) => L.find((f: any) => f.id === id)).filter(Boolean);
  const rest = L.filter((f: any) => !fav.includes(f.id)).sort((a: any, b: any) => b.level - a.level);

  return (
    <Page>
      <SubHead
        title="Friends"
        back="section"
        backV="home"
        right={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
            <Icon name="users" size={16} color={t.ink} />
            <Txt w={800} size={14}>{L.length}</Txt>
          </View>
        }
      />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 14, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line }}>
        <View style={{ flex: 1 }}>
          <Txt w={900} size={12} caps ls={0.8} color={t.muted}>Your friend code</Txt>
          <Txt d w={900} size={24} ls={1}>{frCode()}</Txt>
          <Txt w={700} size={12} color={t.muted}>Share it so friends can add you.</Txt>
        </View>
        <GhostBtn a="fr-copy" icon="copy" label="Copy" />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder="Add a friend by code, e.g. JACK#1234"
          placeholderTextColor={t.faint}
          autoCapitalize="characters"
          autoCorrect={false}
          style={{ flex: 1, height: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, backgroundColor: t.surface, color: t.ink, fontSize: 16, fontWeight: "700" }}
        />
        <PrimaryBtn a="fr-add" label="Add" value={code} />
      </View>
      {req ? (
        <>
          <SecHead title="Requests" />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 11, padding: 10, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, borderLeftWidth: 5, borderLeftColor: SAM.color }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: SAM.color, alignItems: "center", justifyContent: "center" }}>
              <Txt w={900} size={18} color="#fff">S</Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt w={900} size={15.5}>Sam</Txt>
              <Txt w={750} size={12} color={t.muted}>{`Level ${SAM.level} · wants to be friends`}</Txt>
            </View>
            <Btn a="fr-no" accessibilityLabel="Decline" style={{ width: 38, height: 38, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
              <Icon name="x" size={19} color={t.muted} />
            </Btn>
            <Btn a="fr-yes" accessibilityLabel="Accept" style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: "#2F9E6B", alignItems: "center", justifyContent: "center" }}>
              <Icon name="check" size={19} color="#fff" />
            </Btn>
          </View>
        </>
      ) : null}
      {favL.length ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon name="star" size={16} color="#F5C542" />
            <Txt d w={800} size={19} color="#F5C542">Favourites</Txt>
          </View>
          <View style={{ gap: 8 }}>{favL.map(row)}</View>
        </>
      ) : null}
      {rest.length ? (
        <>
          <SecHead title="Friends" right={<Txt w={800} size={12} color={t.muted}>sorted by level</Txt>} />
          <View style={{ gap: 8 }}>{rest.map(row)}</View>
        </>
      ) : null}
      <Hint>Friends are demo data for testing the layout.</Hint>
    </Page>
  );
}
