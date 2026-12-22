import React from "react";
import { View, TextInput, useWindowDimensions } from "react-native";
import { Page } from "../../app/Page";
import { useApp, S } from "../../core";
import { today, MONTHS, keyOf } from "../../core/dates";
import { weekKey } from "../../core/util";
import { SubHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { PrimaryBtn, GhostBtn, SecHead, Hint, Menu, Empty, Seg } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { SvgXml } from "react-native-svg";
import {
  myClan,
  clanMembers,
  clanRingSVG,
  clanMonthBars,
  clanHistData,
  clanLevel,
  clanStreak,
  FRIENDS,
  FR_RANK,
  CLAN_COLS,
  CLAN_MAX,
  CLAN,
  fmtKgShort,
  KU,
  unitTxt,
  PPL,
  esc,
  wList,
  statsFor,
} from "../../logic/meta";

/** gHead equivalent: SubHead with g-screen / section back. */
function ClanHead({ title, back = "home", right }: { title: string; back?: string; right?: React.ReactNode }) {
  const isHome = back === "home" || back === "HOME";
  return <SubHead title={title} back={isHome ? "section" : "g-screen"} backV={isHome ? "home" : back} right={right} />;
}

export function ClanSetupPage() {
  useApp();
  const t = useT();
  const P = S.profile || {},
    inv = !P.clanInvNo;
  const demo = clanRingSVG([
    { color: "#E8572A", goal: 3, done: 2 },
    { color: "#3B7BD8", goal: 3, done: 3 },
    { color: "#2F9E6B", goal: 4, done: 2 },
    { color: "#D99A2B", goal: 3, done: 1 },
  ]);

  return (
    <Page>
      <ClanHead title="Clan" back="home" />
      <View style={{ alignItems: "center", gap: 8, padding: 18, borderRadius: 22, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line }}>
        <View style={{ width: 150 }}>{demo ? <SvgXml xml={demo} width={150} height={150} /> : null}</View>
        <Txt d w={900} size={24} caps>Train together</Txt>
        <Txt size={14} w={650} color={t.muted} center style={{ lineHeight: 20 }}>
          Make a clan with your friends. Everyone owns a slice of the ring: their own weekly gym goal. The ring only closes when everyone hits theirs.
        </Txt>
        <PrimaryBtn a="g-clannew" icon="plus" label="Create a clan" style={{ width: "100%", height: 48, justifyContent: "center" } as any} />
        <GhostBtn a="g-clanjoin" label="Join with a code" style={{ width: "100%", height: 48, justifyContent: "center" } as any} />
      </View>
      {inv ? (
        <>
          <SecHead title="Clan invites" />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 11, padding: 10, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, borderLeftWidth: 5, borderLeftColor: "#3B7BD8" }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#3B7BD8", alignItems: "center", justifyContent: "center" }}>
              <Txt w={900} size={18} color="#fff">J</Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt w={900} size={15.5}>Iron Pact</Txt>
              <Txt w={750} size={12} color={t.muted}>Jack invited you · 4 members</Txt>
            </View>
            <Btn a="g-clandec" accessibilityLabel="Decline" style={{ width: 38, height: 38, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
              <Icon name="x" size={19} color={t.muted} />
            </Btn>
            <Btn a="g-clanacc" accessibilityLabel="Join" style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: "#2F9E6B", alignItems: "center", justifyContent: "center" }}>
              <Icon name="check" size={19} color="#fff" />
            </Btn>
          </View>
        </>
      ) : null}
      <Hint>Invites and friends are demo data.</Hint>
    </Page>
  );
}

export function ClanCreatePage() {
  useApp();
  const t = useT();
  const C = S.cc || (S.cc = { name: "", color: (S.profile && S.profile.clanColor) || "#E8572A", inv: [] });

  return (
    <Page>
      <ClanHead title="New clan" back="clan" />
      <View style={{ gap: 8 }}>
        <Txt w={900} size={12} caps ls={1} color={t.muted} style={{ marginTop: 8 }}>Clan name</Txt>
        <TextInput
          value={C.name}
          onChangeText={(v) => {
            C.name = v.slice(0, 20);
          }}
          placeholder="e.g. Iron Pact"
          placeholderTextColor={t.faint}
          maxLength={20}
          style={{ height: 46, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, backgroundColor: t.surface, color: t.ink, fontSize: 16, fontWeight: "700" }}
        />
        <Txt w={900} size={12} caps ls={1} color={t.muted} style={{ marginTop: 8 }}>Your colour</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {CLAN_COLS.map((c) => (
            <Btn key={c} a="g-cccol" v={c} accessibilityLabel={`Colour ${c}`} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c, alignItems: "center", justifyContent: "center", borderWidth: C.color === c ? 2 : 0, borderColor: t.ink }}>
              {C.color === c ? <Icon name="check" size={18} color="#fff" /> : null}
            </Btn>
          ))}
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 8 }}>
          <Txt w={900} size={12} caps ls={1} color={t.muted}>Invite friends</Txt>
          <Txt w={900} size={12} color={t.ink}>{`${C.inv.length + 1}/${CLAN_MAX}`}</Txt>
        </View>
        <View style={{ gap: 8 }}>
          {FRIENDS.map((f) => {
            const on = C.inv.includes(f.id);
            return (
              <Btn key={f.id} a="g-ccinv" v={f.id} style={{ flexDirection: "row", alignItems: "center", gap: 11, padding: 10, borderRadius: 16, backgroundColor: on ? mix(f.color, 12, t.surface) : t.surface, borderWidth: 1.5, borderColor: on ? mix(f.color, 50, t.line) : t.line, borderLeftWidth: 5, borderLeftColor: f.color }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: f.color, alignItems: "center", justifyContent: "center" }}>
                  <Txt w={900} size={18} color="#fff">{f.name[0]}</Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <Txt w={900} size={15.5}>{f.name}</Txt>
                  <Txt w={750} size={12} color={t.muted}>{`Level ${f.level} · ${FR_RANK[f.id]}`}</Txt>
                </View>
                <View style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: on ? "transparent" : t.line, backgroundColor: on ? f.color : "transparent" }}>
                  <Icon name={on ? "check" : "plus"} size={17} color={on ? "#fff" : t.muted} />
                </View>
              </Btn>
            );
          })}
        </View>
        <Hint>Friends join when they accept. Only members who've joined count towards the ring. You can invite more later, or share the clan code.</Hint>
        <PrimaryBtn a="g-cccreate" label="Create clan" style={{ height: 52, justifyContent: "center", marginTop: 6 } as any} />
      </View>
    </Page>
  );
}

function ClanMonthCard({ M }: { M: any[] }) {
  const t = useT();
  const { bars, won, dLeft, lm } = clanMonthBars(M);
  return (
    <View style={{ marginTop: 14, padding: 14, borderRadius: 18, backgroundColor: t.surface, borderWidth: 1.5, borderColor: won === 3 ? mix("#F5C542", 60, t.line) : t.line, gap: 8 }}>
      <View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Icon name="trophy" size={14} color={t.gc} />
          <Txt w={900} size={12} caps ls={0.8} color={t.gc}>Monthly challenge</Txt>
        </View>
        <Txt d w={900} size={22} caps>{`Beat ${MONTHS[lm.getMonth()]}`}</Txt>
        <Txt w={750} size={12} color={t.muted}>{`${won}/3 beaten · ${dLeft} day${dLeft === 1 ? "" : "s"} left`}</Txt>
      </View>
      {bars.map((b) => (
        <View key={b.key} style={{ gap: 5, marginTop: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
            <Txt w={900} size={12} caps ls={1}>{b.st.n}</Txt>
            <Txt w={750} size={12.5} color={t.muted}>
              <Txt d w={900} size={17} color={t.ink}>{`${b.fmt(b.cur)}${b.key === "vol" ? " " + KU() : ""}`}</Txt>
              {` / ${b.fmt(b.last)}`}
            </Txt>
          </View>
          <View style={{ position: "relative", height: 16, borderRadius: 8, backgroundColor: mix(t.ink, 8, "transparent"), overflow: "hidden" }}>
            {b.segs.map((s, i) => (
              <View key={i} style={{ position: "absolute", left: `${s.left}%`, width: `${s.width}%`, top: 0, bottom: 0, backgroundColor: s.color }} />
            ))}
            <View style={{ position: "absolute", left: `${b.markLast}%`, width: 2, marginLeft: -1, top: -3, bottom: -3, backgroundColor: mix(t.ink, 45, "transparent") }} />
            <View style={{ position: "absolute", left: `${b.markThen}%`, width: 3, marginLeft: -1.5, top: -5, bottom: -5, borderRadius: 2, backgroundColor: "#fff", boxShadow: "0px 0px 0px 1px rgba(0,0,0,.4)" }} />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon name={b.beat ? "trophy" : b.ahead ? "trending-up" : "trending-down"} size={13} color={b.beat ? "#F5C542" : b.ahead ? "#3FBF7F" : "#E3A21A"} />
            <Txt w={850} size={11.5} color={b.beat ? "#F5C542" : b.ahead ? "#3FBF7F" : "#E3A21A"}>
              {b.beat ? "Beaten" : b.ahead ? `${b.fmt(b.cur - b.then)} ahead` : `${b.fmt(b.then - b.cur)} behind`}
            </Txt>
          </View>
        </View>
      ))}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {M.map((m) => (
          <View key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: m.color }} />
            <Txt w={750} size={12} color={t.muted}>{esc(m.me ? "You" : m.name)}</Txt>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <View style={{ width: 3, height: 12, borderRadius: 2, backgroundColor: "#fff", boxShadow: "0px 0px 0px 1px rgba(0,0,0,.4)" }} />
        <Txt size={12} color={t.muted}>= This time last month</Txt>
      </View>
    </View>
  );
}

function ClanLevelCard() {
  const t = useT();
  const C = myClan();
  if (!C) return null;
  const Lv = clanLevel();
  return (
    <View style={{ padding: 14, borderRadius: 18, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, gap: 10 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Icon name="sparkles" size={14} color={t.gc} />
          <Txt w={900} size={12} caps ls={0.8} color={t.gc}>Clan level</Txt>
        </View>
        <Txt w={750} size={12} color={t.muted}>{`${Lv.closedWeeks} week${Lv.closedWeeks === 1 ? "" : "s"} closed`}</Txt>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: mix(C.color || "#7B5CE0", 18, t.surface), alignItems: "center", justifyContent: "center" }}>
          <Txt w={800} size={10} color={t.muted}>LV</Txt>
          <Txt d w={900} size={22}>{Lv.L}</Txt>
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ height: 10, borderRadius: 6, backgroundColor: mix(t.ink, 8, "transparent"), overflow: "hidden" }}>
            <View style={{ width: `${Math.round((100 * Lv.rem) / Lv.need)}%`, height: "100%", backgroundColor: C.color || "#7B5CE0", borderRadius: 6 }} />
          </View>
          <Txt w={750} size={12} color={t.muted}>{`${Lv.rem} / ${Lv.need} clan XP`}</Txt>
        </View>
      </View>
    </View>
  );
}

export function ClanPage() {
  useApp();
  const t = useT();
  if (!myClan()) return <ClanSetupPage />;
  const CL = myClan(),
    M = clanMembers(),
    tot = M.reduce((a, m) => a + m.goal, 0),
    got = M.reduce((a, m) => a + Math.min(m.done, m.goal), 0),
    closed = M.every((m) => m.done >= m.goal),
    dLeft = 7 - ((today().getDay() + 6) % 7),
    streak = clanStreak();
  const mvp = [...M].sort((x, y) => (y.gold || 0) - (x.gold || 0) || y.done / y.goal - x.done / x.goal || y.prs - x.prs)[0];
  const gNeed = M.length,
    gGot = M.reduce((a, m) => a + (m.gold || 0), 0);
  const ringXml = clanRingSVG(M);

  const row = (m: any) => {
    const ok = m.done >= m.goal;
    const W = m.me
      ? statsFor(wList().filter((w: any) => keyOf(new Date(w.end)) >= weekKey()))
      : { vol: m.done * CLAN.per[m.id].vol, reps: m.done * CLAN.per[m.id].reps };
    return (
      <View key={m.id} style={{ borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: ok ? mix("#2F9E6B", 40, t.line) : t.line, borderLeftWidth: 5, borderLeftColor: m.color, overflow: "hidden" }}>
        <Btn
          a={m.me ? "g-clancol" : "g-friend"}
          v={m.me ? undefined : m.id}
          accessibilityLabel={m.me ? "Change your colour" : undefined}
          style={{ flexDirection: "row", alignItems: "center", gap: 11, padding: 12 }}
        >
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: m.color, alignItems: "center", justifyContent: "center" }}>
            <Txt w={900} size={18} color="#fff">{esc(m.name[0])}</Txt>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Txt w={900} size={15.5}>
                {esc(m.name)}
                {m.me && m.name !== "You" ? " " : ""}
              </Txt>
              {m.me && m.name !== "You" ? <Txt size={12} color={t.muted}>you</Txt> : null}
              {mvp === m && m.done ? (
                <Txt w={900} size={10} color="#F5C542" style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: mix("#F5C542", 16, "transparent") }}>MVP</Txt>
              ) : null}
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
              {Array.from({ length: m.goal }, (_, i) => (
                <View key={i} style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: i < m.done ? m.color : mix(t.ink, 10, "transparent"), borderWidth: i < (m.gold || 0) ? 1.5 : 0, borderColor: "#F5C542" }} />
              ))}
              {m.done > m.goal ? <Txt size={11} color={t.muted}>{`+${m.done - m.goal}`}</Txt> : null}
            </View>
            <Txt w={750} size={11.5} color={t.muted}>{`${fmtKgShort(W.vol)} ${KU()} · ${Math.round(W.reps).toLocaleString("en-GB")} reps`}</Txt>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Txt w={900} size={16}>{`${m.done}/${m.goal}`}</Txt>
            <Txt w={750} size={11} color={t.muted}>{ok ? "done" : `${m.goal - m.done} to go`}</Txt>
          </View>
        </Btn>
      </View>
    );
  };

  return (
    <Page>
      <ClanHead title="Clan" back="home" right={<Btn a="g-clanset" accessibilityLabel="Clan settings" style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, alignItems: "center", justifyContent: "center" }}><Icon name="settings-2" size={18} color={t.ink} /></Btn>} />
      <View style={{ alignItems: "center", gap: 6, padding: 16, borderRadius: 22, backgroundColor: closed ? undefined : t.surface, backgroundImage: closed ? `radial-gradient(90% 70% at 50% 40%, ${mix("#F5C542", 12, "transparent")}, transparent 70%)` : undefined, borderWidth: 1.5, borderColor: closed ? mix("#F5C542", 60, t.line) : t.line }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", width: "100%", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Txt d w={900} size={22} caps>{esc(CL.name)}</Txt>
            <Txt w={750} size={12} color={t.muted}>{`${M.length} member${M.length === 1 ? "" : "s"}${(CL.invited || []).length ? ` · ${(CL.invited || []).length} invited` : ""} · ${dLeft} day${dLeft === 1 ? "" : "s"} left`}</Txt>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: mix("#FF8A3D", 14, "transparent") }}>
            <Icon name="flame" size={15} color="#FF8A3D" />
            <Txt w={900} size={13} color="#FF8A3D">{`${streak} wk${streak === 1 ? "" : "s"}`}</Txt>
          </View>
        </View>
        <View style={{ width: Math.min(270, 0.7 * 390), aspectRatio: 1, alignItems: "center", justifyContent: "center" }}>
          {ringXml ? <SvgXml xml={ringXml} width="100%" height="100%" /> : null}
          <View style={{ position: "absolute", alignItems: "center" }}>
            {closed ? (
              <>
                <Icon name="check" size={28} color="#F5C542" />
                <Txt w={800} size={13}>Ring closed</Txt>
              </>
            ) : (
              <>
                <Txt d w={900} size={28}>
                  {got}
                  <Txt d w={900} size={16} color={t.muted}>{`/${tot}`}</Txt>
                </Txt>
                <Txt w={750} size={12} color={t.muted}>sessions</Txt>
              </>
            )}
          </View>
        </View>
        <View style={{ alignItems: "center", gap: 4 }}>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {Array.from({ length: gNeed }, (_, i) => (
              <Txt key={i} size={18} color={i < gGot ? "#F5C542" : mix(t.ink, 18, "transparent")}>★</Txt>
            ))}
          </View>
          <Txt w={750} size={12} color={t.muted}>{`${Math.min(gGot, gNeed)}/${gNeed} gold sessions${gGot > gNeed ? ` · +${gGot - gNeed}` : ""}`}</Txt>
        </View>
        <Btn a="g-screen" v="clanhist" style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 40, width: "100%", marginTop: 2, borderTopWidth: 1, borderTopColor: t.line }}>
          <Icon name="calendar-days" size={16} color={t.accent} />
          <Txt d w={900} size={14} caps ls={1}>History</Txt>
          <Icon name="chevron-right" size={16} color={t.muted} />
        </Btn>
      </View>
      <ClanLevelCard />
      <SecHead title="This week" />
      <View style={{ gap: 8 }}>
        {M.map(row)}
        {(CL.invited || []).map((id: string) => {
          const f = FRIENDS.find((x) => x.id === id);
          if (!f) return null;
          return (
            <Btn key={id} a="g-pendacc" v={id} style={{ flexDirection: "row", alignItems: "center", gap: 11, padding: 12, borderRadius: 16, opacity: 0.6, backgroundColor: t.surface, borderWidth: 1.5, borderStyle: "dashed", borderColor: t.line, borderLeftWidth: 5, borderLeftColor: f.color }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: f.color, alignItems: "center", justifyContent: "center" }}>
                <Txt w={900} size={18} color="#fff">{f.name[0]}</Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt w={900} size={15.5}>{f.name}</Txt>
                <Txt w={750} size={11.5} color={t.muted}>Invited · waiting to accept (demo: tap to accept)</Txt>
              </View>
            </Btn>
          );
        })}
      </View>
      <ClanMonthCard M={M} />
      <Hint>Friends and their numbers are demo data for testing the layout.</Hint>
    </Page>
  );
}

export function ClanHistPage() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const mode = S.chMode === "m" ? "m" : "w",
    L = clanHistData(mode);
  const tileW = (width - 32 - 20) / 3;

  return (
    <Page>
      <ClanHead title="Clan history" back="clan" />
      <Seg options={[["w", "Weeks"], ["m", "Months"]]} value={mode} a="g-chmode" />
      {L.length ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {L.map((x: any, i: number) => {
            const xml = clanRingSVG(x.M.map((m: any) => ({ ...m, goal: Math.min(m.goal, 40) })));
            const got = x.M.reduce((a: number, m: any) => a + Math.min(m.done, m.goal), 0);
            const need = x.M.reduce((a: number, m: any) => a + m.goal, 0);
            return (
              <View key={i} style={{ width: tileW, alignItems: "center", gap: 4, padding: 10, borderRadius: 16, backgroundColor: t.surface, borderWidth: 1, borderColor: x.cur ? t.gc : x.closed ? mix("#F5C542", 55, t.line) : t.line }}>
                <View style={{ width: "100%", aspectRatio: 1, alignItems: "center", justifyContent: "center" }}>
                  {xml ? <SvgXml xml={xml} width="100%" height="100%" /> : null}
                  <View style={{ position: "absolute" }}>
                    {x.closed ? <Icon name="check" size={22} color="#F5C542" /> : (
                      <Txt d w={900} size={18} color={x.closed ? t.goldInk : t.ink}>
                        {got}<Txt d w={900} size={12} color={t.muted}>{`/${need}`}</Txt>
                      </Txt>
                    )}
                  </View>
                </View>
                <Txt w={800} size={11.5} center>{`${x.lab}${x.cur ? " · so far" : ""}`}</Txt>
                <Txt w={700} size={11} color={t.muted} center>
                  {mode === "m" ? `${x.weeksClosed}/${x.weeks} weeks closed` : `★ ${Math.min(x.gold, x.need)}/${x.need} gold`}
                </Txt>
                <View style={{ flexDirection: "row", gap: 3 }}>
                  {x.M.map((m: any) => (
                    <View key={m.id} style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: m.color }} />
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <Empty>Your clan's weeks will show up here.</Empty>
      )}
    </Page>
  );
}

export function FriendPage() {
  useApp();
  const t = useT();
  const f = FRIENDS.find((x) => x.id === S.gFriend) || FRIENDS[0];
  const head = S.frBack ? (
    <SubHead title={f.name} back="section" backV="friends" />
  ) : (
    <ClanHead title={f.name} back="clan" />
  );

  return (
    <Page>
      {head}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 20, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, borderLeftWidth: 5, borderLeftColor: f.color }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: f.color, alignItems: "center", justifyContent: "center" }}>
          <Txt w={900} size={24} color="#fff">{f.name[0]}</Txt>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={800} size={12} color={t.muted}>{`${f.tier} · ${f.title}`}</Txt>
          <Txt d w={900} size={22}>{f.name}</Txt>
          <Txt size={14}>Level <Txt w={900}>{f.level}</Txt></Txt>
        </View>
        <View style={{ alignItems: "center" }}>
          <Icon name="flame" size={18} color="#FF8A3D" />
          <Txt w={900} size={18}>{f.streak}</Txt>
          <Txt w={700} size={10} color={t.muted}>day streak</Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {[
          [f.total, "Workouts"],
          [f.sessions, "This week"],
          [f.prs, "PRs this month"],
          [fmtKgShort(f.dmg), `${KU()} this week`],
          [f.badges, "Badges"],
          [f.streak, "Day streak"],
        ].map(([v, lab], i) => (
          <View key={i} style={{ width: "31%", alignItems: "center", paddingVertical: 12, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line }}>
            <Txt d w={900} size={20}>{v}</Txt>
            <Txt w={700} size={11} color={t.muted}>{lab as string}</Txt>
          </View>
        ))}
      </View>
      <SecHead title="Best lifts" />
      <Menu>
        {f.best.map((b: any, i: number) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: t.surface2 }}>
              <Icon name="trophy" size={18} color={t.ink} />
            </View>
            <Txt w={650} size={15} style={{ flex: 1 }}>{b[0]}</Txt>
            <Txt w={800} size={15}>{unitTxt(b[1])}</Txt>
          </View>
        ))}
      </Menu>
      <SecHead title="Recent workouts" />
      <Menu>
        {f.recent.map((r: any, i: number) => {
          const c = (PPL[r[3]] || {}).c || t.accent;
          return (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14 }}>
              <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: c }}>
                <Icon name="dumbbell" size={18} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Txt w={650} size={15}>{`${r[0]} day`}</Txt>
                <Txt size={13} color={t.muted}>{r[1]}</Txt>
              </View>
              <Txt w={800} size={15} color={t.accent}>{`${r[2]} XP`}</Txt>
            </View>
          );
        })}
      </Menu>
    </Page>
  );
}
