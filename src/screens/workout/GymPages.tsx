/* History / PRs / Badges / Templates — prototype renderHistory, renderPRs, renderBadges, renderTemplates. */
import React from "react";
import { View, useWindowDimensions } from "react-native";
import { SvgXml } from "react-native-svg";
import { Page } from "../../app/Page";
import { S, G, useApp, render } from "../../core/state";
import { today, keyOf, parse, addDays, DAYS, MONTHS, MON } from "../../core/dates";
import { KU, UF } from "../../core/settings";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Btn } from "../../ui/Btn";
import { SubHead } from "../../ui/chrome";
import { Card, GhostBtn, PrimaryBtn, Empty, Input, Hint } from "../../ui/kit";
import {
  wList, tList, tSets, wVol, wXP, fmtDur, fmtKg, fmtKgShort, e1, ld, isBW, exKind,
  GYM_COLOR, PPL, PPL_OF, EX_GROUP, pplType, tplColor,
  battleLogData, prRows, prRank, BWC, BTIER, badgeSVG,
  ACH, ACH_CATS, ACH_TIERS, achVal, achLevel, achFmt, achDesc,
} from "../../logic/workout";
const monOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

function GymHead({ title, back, right }: { title: string; back: string; right?: React.ReactNode }) {
  const a = back === "HOME" ? "section" : "g-screen";
  const v = back === "HOME" ? "home" : back;
  return <SubHead title={title} back={a} backV={v} right={right} />;
}

function HistCard({ w }: { w: any }) {
  const t = useT();
  useApp();
  const open = S.gOpen === w.id,
    d = new Date(w.end),
    T = w.tplId && G().templates[w.tplId];
  const pt = pplType(w.exercises, true),
    P = pt && PPL[pt],
    c = P ? P.c : GYM_COLOR,
    prs = w.prs || [];
  const src = T ? T.name : w.name && w.name !== "Freestyle" ? w.name : P ? P.name : "Workout";
  const prN = new Set(prs.map((p: any) => p.name));
  const exBlock = (x: any) => {
    const ds = (x.sets || []).filter((tt: any) => tt.done),
      kd = exKind(x.name);
    if (!ds.length) return null;
    const bestI =
      kd === "lift" || kd === "assist"
        ? ds.reduce((bi: number, tt: any, i: number) => (e1(ld(x.name, tt, w.end), +tt.reps || 0) > e1(ld(x.name, ds[bi], w.end), +ds[bi].reps || 0) ? i : bi), 0)
        : -1;
    return (
      <View key={x.name} style={{ flexDirection: "row", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: t.line, ...(prN.has(x.name) ? { backgroundColor: mix(t.goldB, 8, "transparent") } : null) }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={700} size={14}>
            {x.name}
          </Txt>
          <Txt size={12} color={t.muted}>
            {ds.length} set{ds.length === 1 ? "" : "s"}
            {prN.has(x.name) ? " · PR" : ""}
          </Txt>
        </View>
        <View style={{ flex: 1.2, gap: 4 }}>
          {ds.map((tt: any, i: number) => {
            const isBest = i === bestI && ds.length > 1;
            let line = "";
            if (kd === "cardio") line = `${+tt.min || 0} min${+tt.km ? ` · ${tt.km} km` : ""}`;
            else if (kd === "hold") line = `${+tt.sec || 0}s${+tt.kg ? ` +${fmtKg(tt.kg)} ${KU()}` : ""}`;
            else {
              const bw = isBW(x.name);
              line = kd === "assist" ? `BW−${fmtKg(tt.kg)} × ${tt.reps}` : bw ? (+tt.kg ? `BW+${fmtKg(tt.kg)} × ${tt.reps}` : `BW × ${tt.reps}`) : `${fmtKg(tt.kg)} ${KU()} × ${tt.reps}`;
            }
            return (
              <Txt key={i} size={12} color={isBest ? t.accent : t.ink} w={isBest ? 700 : 400}>
                {i + 1}. {line}
                {isBest ? " ★" : ""}
              </Txt>
            );
          })}
        </View>
      </View>
    );
  };
  return (
    <View style={{ borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, overflow: "hidden", borderLeftWidth: 4, borderLeftColor: c }}>
      <Btn a="g-hist" id={w.id} scale={1} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12 }}>
        <View style={{ width: 40, alignItems: "center" }}>
          <Txt d w={900} size={22}>
            {d.getDate()}
          </Txt>
          <Txt w={650} size={11} caps color={t.muted}>
            {DAYS[d.getDay()].slice(0, 3)}
          </Txt>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
            <Txt w={700} size={15} numberOfLines={1} style={{ flexShrink: 1 }}>
              {src}
            </Txt>
            {prs.length ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                <Icon name="trophy" size={13} color={t.goldB} />
                {prs.length > 1 ? <Txt size={11} color={t.goldB}>{prs.length}</Txt> : null}
              </View>
            ) : null}
          </View>
          <Txt size={12} color={t.muted}>
            {fmtDur(new Date(w.end).getTime() - new Date(w.start).getTime())} · {w.sets} sets · {fmtKg(Math.round(wVol(w)))} {KU()}
          </Txt>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Txt w={800} size={16} color={t.accent}>
            +{wXP(w).toLocaleString("en-GB")}
          </Txt>
          <Txt size={10} color={t.muted}>
            XP
          </Txt>
        </View>
        <Icon name="chevron-down" size={16} color={t.muted} />
      </Btn>
      {open ? (
        <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: t.line }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {[
              [fmtDur(new Date(w.end).getTime() - new Date(w.start).getTime()), "Time"],
              [String(w.sets), "Sets"],
              [String((w.exercises || []).reduce((a: number, x: any) => a + (x.sets || []).filter((tt: any) => tt.done).reduce((q: number, tt: any) => q + (+tt.reps || 0), 0), 0)), "Reps"],
              [fmtKgShort(wVol(w)), KU()],
            ].map(([b, s]) => (
              <View key={s} style={{ flex: 1, alignItems: "center", padding: 8, borderRadius: 10, backgroundColor: t.surface2 }}>
                <Txt w={800} size={14}>
                  {b}
                </Txt>
                <Txt size={11} color={t.muted}>
                  {s}
                </Txt>
              </View>
            ))}
          </View>
          {(w.exercises || []).map(exBlock)}
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            <GhostBtn a="g-save-tpl-from" id={w.id} icon="list-checks" label="Template" />
            <GhostBtn a="g-wedit" id={w.id} icon="pencil" label="Edit" />
            <GhostBtn a="g-wdel" id={w.id} danger armed={S.gArmed === "wdel" + w.id} icon="trash-2" label={S.gArmed === "wdel" + w.id ? "Tap again" : "Delete"} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function BattleLog({ workouts, ws }: { workouts?: any[]; ws?: any[] }) {
  useApp();
  const t = useT();
  const list = workouts || ws || wList();
  const { goal, M, mo, tm } = battleLogData(list);
  return (
    <View style={{ gap: 10 }}>
      {mo.map((mk) => {
        const m = M[mk],
          open = S.hMonth === mk,
          all = m.order.flatMap((k: string) => m.weeks[k]),
          vol = all.reduce((a: number, w: any) => a + wVol(w), 0);
        return (
          <View key={mk} style={{ borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, overflow: "hidden" }}>
            <Btn a="g-hmonth" v={mk} scale={1} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 14 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8 }}>
                  <Txt d w={800} size={18}>
                    {MONTHS[m.d.getMonth()]}
                  </Txt>
                  <Txt size={13} color={t.muted}>
                    {m.d.getFullYear()}
                  </Txt>
                  {mk === tm ? (
                    <Txt size={11} color={t.accent} w={650}>
                      This month
                    </Txt>
                  ) : null}
                </View>
                <Txt size={12} color={t.muted}>
                  {all.length} session{all.length === 1 ? "" : "s"} · {fmtKgShort(vol)} {KU()}
                </Txt>
              </View>
              <Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={t.muted} />
            </Btn>
            {open ? (
              <View style={{ paddingHorizontal: 10, paddingBottom: 10, gap: 8 }}>
                {m.order.map((wk: string) => {
                  const mon = parse(wk),
                    L = m.weeks[wk],
                    wo = S.hWeek === wk,
                    done = L.length >= goal,
                    end = addDays(mon, 6),
                    isNow = wk === keyOf(monOf(today()));
                  return (
                    <View key={wk} style={{ borderRadius: 10, borderWidth: 1, borderColor: t.line, overflow: "hidden" }}>
                      <Btn a="g-hweek" v={wk} scale={1} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12, backgroundColor: t.surface2 }}>
                        <View style={{ flex: 1 }}>
                          <Txt w={700} size={14}>
                            {MON[mon.getMonth()]} week {Math.ceil(mon.getDate() / 7)}
                          </Txt>
                          <Txt size={11} color={t.muted}>
                            {isNow ? "This week · " : ""}
                            {mon.getDate()} {MON[mon.getMonth()]} – {end.getDate()} {MON[end.getMonth()]}
                          </Txt>
                        </View>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, backgroundColor: done ? mix("#2F9E6B", 20, t.surface) : t.cell }}>
                          {done ? <Icon name="check" size={12} color="#2F9E6B" /> : null}
                          <Txt w={700} size={12} color={done ? "#2F9E6B" : t.muted}>
                            {L.length}/{goal}
                          </Txt>
                        </View>
                        <Icon name={wo ? "chevron-up" : "chevron-down"} size={16} color={t.muted} />
                      </Btn>
                      {wo ? (
                        <View style={{ gap: 8, padding: 8 }}>
                          {L.map((w: any) => (
                            <HistCard key={w.id} w={w} />
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export function HistoryPage() {
  useApp();
  const ws = wList();
  return (
    <Page>
      <GymHead title="Workout history" back={S.gHistBack || "home"} />
      {ws.length ? <BattleLog workouts={ws} /> : <Empty>Finished workouts show up here.</Empty>}
    </Page>
  );
}

export { GymTrainGrid } from "./TrainGrid";

export function PRsPage() {
  useApp();
  const t = useT();
  const { width } = useWindowDimensions();
  const rows = prRows();
  const favs = (S.profile && S.profile.prFav) || [],
    q = (S.prQ || "").trim().toLowerCase();
  const tileW = Math.floor((width - 32 - 16) / 3);
  const tileOf = (r: any, c: string) => {
    const d = r.bEd ? new Date(r.bEd) : null,
      fv = favs.includes(r.n);
    if (q && !r.n.toLowerCase().includes(q)) return null;
    return (
      <View key={r.n} style={{ width: tileW, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface, padding: 10, gap: 4, borderTopWidth: 3, borderTopColor: c }}>
        <Btn a="g-prfav" v={r.n} accessibilityLabel={`${fv ? "Remove from" : "Add to"} favourites: ${r.n}`} style={{ position: "absolute", top: 6, right: 6, zIndex: 1 }}>
          <Icon name="star" size={14} color={fv ? t.goldB : t.faint} />
        </Btn>
        {r.bwx ? (
          <>
            <Txt d w={900} size={28}>
              {r.bR}
            </Txt>
            <Txt size={11} color={t.muted}>
              Reps in a set
            </Txt>
          </>
        ) : (
          <>
            <Txt d w={900} size={22}>
              {r.bE ? fmtKg(r.bE) : "–"}
            </Txt>
            <Txt size={11} color={r.one ? t.goldB : t.muted}>
              {r.bE ? (r.one ? "1RM " : "E1RM ") + KU() : "no E1RM"}
            </Txt>
          </>
        )}
        <Txt w={700} size={12} numberOfLines={2}>
          {r.n}
        </Txt>
        <Txt size={11} color={t.faint}>
          {d ? `${d.getDate()} ${MON[d.getMonth()]}${d.getFullYear() !== today().getFullYear() ? " " + d.getFullYear() : ""}` : r.bWs || ""}
        </Txt>
      </View>
    );
  };
  const favRows = favs.map((n: string) => rows.find((r) => r.n === n)).filter(Boolean);
  const groups = (["push", "pull", "legs", "bw", "core", "cardio", null] as (string | null)[])
    .map((k) => ({
      k,
      L:
        k === "bw"
          ? rows.filter((r) => !favs.includes(r.n) && r.bwx).sort((a, b) => b.bR - a.bR)
          : rows
              .filter((r) => !favs.includes(r.n) && !r.bwx)
              .filter((r) => (PPL_OF[EX_GROUP[r.n]] || null) === k || (k === null && !PPL[PPL_OF[EX_GROUP[r.n]]]))
              .sort((a, b) => prRank(a.n) - prRank(b.n) || b.bE - a.bE),
    }))
    .filter((g) => g.L.length);
  const colOf = (r: any) => {
    if (r.bwx) return BWC;
    const P = PPL[PPL_OF[EX_GROUP[r.n]]];
    return P ? P.c : "#8A8A86";
  };
  const sec = (name: string, c: string, L: any[], col: (r: any) => string, ico?: string) => {
    const vis = L.filter((r) => !q || r.n.toLowerCase().includes(q)).length;
    if (q && !vis) return null;
    return (
      <View key={name} style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {ico ? <Icon name={ico} size={16} color={c} /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />}
          <Txt d w={800} size={18} style={{ flex: 1 }}>
            {name}
          </Txt>
          <Txt size={13} color={t.muted}>
            {L.length}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{L.map((r) => tileOf(r, col(r)))}</View>
      </View>
    );
  };
  return (
    <Page>
      <GymHead title="Personal records" back="stats" />
      {rows.length ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 12, backgroundColor: t.surface2 }}>
            <Icon name="search" size={16} color={t.muted} />
            <Input
              placeholder="Search exercises"
              defaultValue={S.prQ || ""}
              accessibilityLabel="Search personal records"
              style={{ flex: 1, borderWidth: 0, backgroundColor: "transparent", minHeight: 44 }}
              onChangeText={(v) => {
                S.prQ = v;
                render();
              }}
            />
          </View>
          {q && !rows.some((r) => r.n.toLowerCase().includes(q)) ? <Hint>No exercises match.</Hint> : null}
          {favRows.length ? sec("Favourites", t.goldB, favRows, colOf, "star") : null}
          {groups.map((g) => {
            const P = g.k && PPL[g.k],
              c = g.k === "bw" ? BWC : P ? P.c : "#8A8A86";
            return sec(g.k === "bw" ? "Bodyweight" : P ? P.name : "Other", c, g.L, () => c);
          })}
        </>
      ) : (
        <Empty>Your best lifts appear here once you've finished a workout.</Empty>
      )}
    </Page>
  );
}

export function BadgesPage() {
  useApp();
  const t = useT();
  const ws = wList();
  const { width } = useWindowDimensions();
  const colW = Math.floor((width - 32 - 24) / 3);
  let d = 0;
  const one = (a: any) => {
    const v = achVal(a, ws),
      L = achLevel(a, v),
      T = L ? BTIER[ACH_TIERS[L - 1]] : BTIER.bronze,
      max = L >= 6,
      next = a.lv[Math.min(L, 5)],
      prev = L ? a.lv[L - 1] : 0;
    const pc = max ? 1 : Math.max(0, Math.min(1, (v - prev) / (next - prev || 1)));
    const delay = d++;
    return (
      <View key={a.id} style={{ width: colW, alignItems: "center", gap: 5, opacity: L ? 1 : 0.85 }}>
        <View style={{ width: 72, height: 80, alignItems: "center", justifyContent: "center" }}>
          <SvgXml xml={badgeSVG({ id: a.id, shape: a.shape, tier: L ? ACH_TIERS[L - 1] : "bronze" }, !!L)} width={72} height={80} />
          <View style={{ position: "absolute", alignItems: "center", justifyContent: "center" }}>
            <Icon name={L ? a.icon : "lock"} size={22} color="#fff" />
          </View>
          {L ? (
            <View style={{ position: "absolute", right: 0, bottom: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: T.b, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 }}>
              <Txt w={800} size={10} color="#fff">
                {L}
              </Txt>
            </View>
          ) : null}
        </View>
        <View style={{ backgroundColor: L ? T.b : t.cell, paddingHorizontal: a.name.length > 9 ? 9 : 10, paddingVertical: 4, borderRadius: 6 }}>
          <Txt w={700} size={a.name.length > 9 ? 10 : 11} caps color={L ? "#fff" : t.muted} center>
            {a.name}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", gap: 3 }}>
          {[1, 2, 3, 4, 5, 6].map((k) => (
            <View key={k} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: k <= L ? BTIER[ACH_TIERS[k - 1]].b : t.line }} />
          ))}
        </View>
        <Txt size={11} color={t.muted} center numberOfLines={3}>
          {achDesc(a, max ? a.lv[5] : next)}
        </Txt>
        {max ? (
          <Txt size={11} color={T.b} w={650}>
            Max level
          </Txt>
        ) : (
          <>
            <View style={{ width: "100%", height: 4, borderRadius: 2, backgroundColor: t.cell, overflow: "hidden" }}>
              <View style={{ width: `${pc * 100}%`, height: 4, backgroundColor: T.b }} />
            </View>
            <Txt size={10} color={t.faint} center>
              {a.unit === "pl"
                ? `${v} / ${next} plates`
                : a.unit === "club"
                  ? `${Math.round(v).toLocaleString("en-GB")} / ${next.toLocaleString("en-GB")} lb`
                  : a.unit === "obj"
                    ? `${Math.round(v * UF()).toLocaleString("en-GB")} / ${Math.round(next * UF()).toLocaleString("en-GB")} ${KU()}`
                    : `${achFmt(a, a.unit === "x" ? Math.floor(v * 100) / 100 : Math.round(v))} / ${achFmt(a, next)}`}
            </Txt>
          </>
        )}
      </View>
    );
  };
  const got = ACH.filter((a: any) => achLevel(a, achVal(a, ws)) > 0).length;
  return (
    <Page>
      <GymHead title="Achievements" back="stats" />
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Txt d w={900} size={28}>
            {got}
          </Txt>
          <Txt color={t.muted}>/ {ACH.length} achieved</Txt>
        </View>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: t.cell, overflow: "hidden" }}>
          <View style={{ width: `${ACH.length ? (got / ACH.length) * 100 : 0}%`, height: 6, backgroundColor: t.accent }} />
        </View>
      </View>
      {ACH_CATS.map((c: string, ci: number) => {
        const L = ACH.filter((a: any) => a.cat === c);
        d = Math.min(ci, 3) * 2;
        const catGot = L.filter((a: any) => achLevel(a, achVal(a, ws)) > 0).length;
        return (
          <View key={c} style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Txt d w={800} size={18} style={{ flex: 1 }}>
                {c}
              </Txt>
              <Txt size={13} color={t.muted}>
                {catGot}/{L.length}
              </Txt>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>{L.map(one)}</View>
          </View>
        );
      })}
    </Page>
  );
}

export function TemplatesPage() {
  useApp();
  const t = useT();
  const ts = tList();
  return (
    <Page>
      <GymHead title="Templates" back="home" right={<PrimaryBtn a="g-tpl-new" icon="plus" label="New" />} />
      {ts.length ? (
        <View style={{ gap: 12 }}>
          {ts.map((tpl: any) => {
            const armed = S.gArmed === "tpl" + tpl.id;
            const c = tplColor(tpl);
            return (
              <Card key={tpl.id} style={{ borderLeftWidth: 5, borderLeftColor: c, gap: 10 }}>
                <Txt d w={850} size={22}>
                  {tpl.name}
                </Txt>
                {(tpl.exercises || []).length ? (
                  <View style={{ gap: 4 }}>
                    {tpl.exercises.map((x: any, i: number) => (
                      <View key={i} style={{ flexDirection: "row", justifyContent: "space-between" }}>
                        <Txt size={14}>{x.name}</Txt>
                        <Txt size={12} color={t.muted}>
                          {tSets(x).length} set{tSets(x).length === 1 ? "" : "s"}
                        </Txt>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Txt color={t.muted}>No exercises</Txt>
                )}
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <PrimaryBtn a="g-from-tpl" id={tpl.id} sm icon="dumbbell" label="Start" />
                  <GhostBtn a="g-tpl-edit" id={tpl.id} icon="pencil" label="Edit" />
                  <GhostBtn a="g-tpl-del" id={tpl.id} danger armed={armed} icon="trash-2" label={armed ? "Tap again" : undefined} />
                </View>
              </Card>
            );
          })}
        </View>
      ) : (
        <Empty>No templates yet. Make one here, or save a finished workout as a template.</Empty>
      )}
    </Page>
  );
}
