/* Gym sheets — prototype renderGymSheet. Returns null when closed. */
import React from "react";
import { View } from "react-native";
import { S, G, useApp, render } from "../core/state";
import { today, keyOf, parse, DAYS, MONTHS } from "../core/dates";
import { COLORS, KU, inU, fromU } from "../core";
import { mix } from "../theme/color";
import { useT } from "../theme/theme";
import { Icon } from "../ui/Icon";
import { Txt } from "../ui/Txt";
import { Btn } from "../ui/Btn";
import { Sheet, SheetHead, SheetActions } from "../ui/chrome";
import { Card, Field, Input, PrimaryBtn, GhostBtn, Empty, Hint } from "../ui/kit";
import {
  wList, tList, EX_LIB, EX_MULT, EX_GROUP, exMatch, GYM_COLOR, workoutCalc,
  wLeftOpen, wLenSuggest, wLastSetAt, fmtDur, tplColor, planFor,
} from "../logic/workout";
import { musSheet, strengthCard } from "../logic/gymStats";

export function GymSheet() {
  useApp();
  const t = useT();
  const k = S.gymSheet;
  if (!k) return null;

  if (k.type === "picker") {
    const q = (k.q || "").trim().toLowerCase();
    const mine = [
      ...new Set(
        wList()
          .flatMap((w: any) => (w.exercises || []).map((x: any) => x.name))
          .concat(tList().flatMap((tpl: any) => (tpl.exercises || []).map((x: any) => x.name)))
      ),
    ].filter((n) => !(n in EX_MULT));
    const groups: [string, [string, number][]][] = [["Yours", mine.map((n) => [n, 1] as [string, number])], ...Object.entries(EX_LIB)] as any;
    const filteredGroups = groups.filter(([g]) => !k.group || k.group === g);
    const fav = (S.profile && S.profile.exFav) || [];
    const cnt: any = {};
    wList().forEach((w: any) =>
      new Set((w.exercises || []).map((x: any) => x.name)).forEach((n: any) => {
        cnt[n] = (cnt[n] || 0) + 1;
      })
    );
    const inGroup = (n: string) => !k.group || k.group === "All" || (k.group === "Yours" ? !(n in EX_MULT) : EX_GROUP[n] === k.group);
    const ok = (n: string) => (!q || exMatch(n, q)) && inGroup(n);
    const favL = fav.filter(ok);
    const most = Object.keys(cnt)
      .filter((n) => !fav.includes(n) && ok(n))
      .sort((a, b) => cnt[b] - cnt[a] || a.localeCompare(b))
      .slice(0, 8);
    const top = new Set([...favL, ...most]);
    const prow = (n: string, sub?: string) => {
      const on = fav.includes(n);
      return (
        <View key={n} style={{ flexDirection: "row", alignItems: "center" }}>
          <Btn a="g-pick" v={n} scale={1} style={{ flex: 1, flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, paddingHorizontal: 8, borderRadius: 10 }}>
            <Txt style={{ flex: 1 }}>{n}</Txt>
            {sub ? <Txt size={12} color={t.faint}>{sub}</Txt> : null}
          </Btn>
          <Btn a="g-exfav" v={n} accessibilityLabel={`${on ? "Remove from" : "Add to"} favourites: ${n}`} style={{ padding: 8 }}>
            <Icon name="star" size={16} color={on ? t.goldB : t.faint} />
          </Btn>
        </View>
      );
    };
    const exact = Object.keys(EX_MULT)
      .concat(mine)
      .some((n) => n.toLowerCase() === q);
    return (
      <Sheet bgAction="close-bg" top c={GYM_COLOR}>
        <SheetHead title="Add exercise" />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: t.line, borderRadius: 12, paddingHorizontal: 10, backgroundColor: t.surface2 }}>
          <Icon name="search" size={16} color={t.muted} />
          <Input
            placeholder="Search exercises"
            defaultValue={k.q || ""}
            accessibilityLabel="Search exercises"
            style={{ flex: 1, borderWidth: 0, backgroundColor: "transparent", minHeight: 40 }}
            onChangeText={(v) => {
              S.gymSheet.q = v;
              render();
            }}
          />
          {k.q ? (
            <Btn a="g-qclear" accessibilityLabel="Clear search">
              <Icon name="x" size={16} color={t.muted} />
            </Btn>
          ) : null}
          <Btn a="g-kbdone" accessibilityLabel="Hide keyboard">
            <Txt w={650} size={13} color={t.accent}>
              Done
            </Txt>
          </Btn>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {["All", "Chest", "Shoulders", "Triceps", "Back", "Biceps", "Legs", "Core", "Cardio"].map((gp) => {
            const on = (k.group || "All") === gp;
            return (
              <Btn key={gp} a="g-pk-group" v={gp} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 99, backgroundColor: on ? t.ink : t.surface2, borderWidth: 1, borderColor: on ? t.ink : t.line }}>
                <Txt w={600} size={12} color={on ? t.bg : t.muted}>
                  {gp}
                </Txt>
              </Btn>
            );
          })}
        </View>
        <View style={{ gap: 2 }}>
          {favL.length ? (
            <>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 }}>
                <Icon name="star" size={14} color={t.goldB} />
                <Txt w={700} size={12} caps color={t.muted}>
                  Favourites
                </Txt>
              </View>
              {favL.map((n: string) => prow(n, cnt[n] ? `${cnt[n]}×` : ""))}
            </>
          ) : null}
          {most.length ? (
            <>
              <Txt w={700} size={12} caps color={t.muted} style={{ paddingVertical: 8 }}>
                Most used
              </Txt>
              {most.map((n) => prow(n, `${cnt[n]}×`))}
            </>
          ) : null}
          {filteredGroups.map(([g, l]) => {
            const f = l.filter(([n]) => (!q || exMatch(n, q)) && !top.has(n));
            if (!f.length) return null;
            return (
              <View key={g}>
                <Txt w={700} size={12} caps color={t.muted} style={{ paddingVertical: 8 }}>
                  {g}
                </Txt>
                {f.map(([n]) => prow(n, ""))}
              </View>
            );
          })}
          {!favL.length && !most.length && !filteredGroups.some(([, l]) => l.some(([n]) => (!q || exMatch(n, q)) && !top.has(n))) ? <Hint>No matches.</Hint> : null}
          {q && !exact ? (
            <Btn a="g-pick" v={k.q.trim()} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12 }}>
              <Icon name="plus" size={18} color={t.accent} />
              <Txt w={650} color={t.accent}>
                Add “{k.q.trim()}” as a custom exercise
              </Txt>
            </Btn>
          ) : null}
        </View>
      </Sheet>
    );
  }

  if (k.type === "muscle") {
    return (
      <Sheet bgAction="close-bg" c={GYM_COLOR}>
        {musSheet(k.m) || (
          <>
            <SheetHead title="Muscle" />
            <Hint>Muscle map sheet loads with Gym pages.</Hint>
          </>
        )}
      </Sheet>
    );
  }

  if (k.type === "strength") {
    return (
      <Sheet bgAction="close-bg" c={GYM_COLOR}>
        <SheetHead title="Strength" />
        {strengthCard() || <Hint>Strength card loads with Gym pages.</Hint>}
      </Sheet>
    );
  }

  if (k.type === "past") {
    const tk = keyOf(today());
    return (
      <Sheet bgAction="close-bg" c={GYM_COLOR}>
        <SheetHead title="Add past workout" />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Field label="Date" style={{ flex: 1 }}>
            <Input
              defaultValue={k.d}
              placeholder="YYYY-MM-DD"
              onChangeText={(v) => {
                if (v <= tk) S.gymSheet.d = v;
              }}
            />
          </Field>
          <Field label="Start time" style={{ flex: 1 }}>
            <Input
              defaultValue={k.t}
              placeholder="HH:MM"
              onChangeText={(v) => {
                S.gymSheet.t = v;
              }}
            />
          </Field>
        </View>
        <Field label="How long?">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {[30, 45, 60, 75, 90, 120].map((m) => {
              const on = +k.len === m;
              const label = m < 60 ? m + "m" : m % 60 ? Math.floor(m / 60) + "h " + (m % 60) + "m" : m / 60 + "h";
              return (
                <Btn key={m} a="g-past-len" v={m} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, backgroundColor: on ? t.ink : t.surface2, borderWidth: 1, borderColor: on ? t.ink : t.line }}>
                  <Txt w={600} size={13} color={on ? t.bg : t.muted}>
                    {label}
                  </Txt>
                </Btn>
              );
            })}
          </View>
        </Field>
        <Txt size={13} color={t.muted}>
          Next you'll add the exercises and sets, then tap Save.
        </Txt>
        <SheetActions right={<><GhostBtn a="close" label="Cancel" /><PrimaryBtn a="g-past-go" label="Add exercises" /></>} />
      </Sheet>
    );
  }

  if (k.type === "finish") {
    const w = G().active,
      c = workoutCalc(w);
    const undone = w.exercises.reduce((a: number, x: any) => a + x.sets.filter((s: any) => !s.done && !(s.kg === "" && s.reps === "")).length, 0);
    const left = wLeftOpen(w);
    const sug = k.flen ?? wLenSuggest(w);
    const open = Math.round((Date.now() - new Date(w.start).getTime()) / 6e4);
    const last = wLastSetAt(w);
    return (
      <Sheet bgAction="close-bg" c={GYM_COLOR}>
        <SheetHead title="Finish workout?" />
        <Txt color={t.muted}>
          {c.sets ? (
            <>
              {c.sets} set{c.sets === 1 ? "" : "s"} done for about{" "}
              <Txt w={700} color={t.ink}>
                {Math.round(c.raw * c.mult)} XP
              </Txt>
              .
            </>
          ) : (
            "You haven't finished any sets yet, so this workout won't earn XP."
          )}
          {undone ? ` ${undone} unfinished set${undone === 1 ? "" : "s"} won't be counted.` : ""}
        </Txt>
        {left ? (
          <View style={{ flexDirection: "row", gap: 10, padding: 12, borderRadius: 12, backgroundColor: t.surface2 }}>
            <Icon name="timer" size={20} color={t.accent} />
            <View style={{ flex: 1, gap: 8 }}>
              <Txt w={700}>Left it open?</Txt>
              <Txt size={13} color={t.muted}>
                It's been open {fmtDur(open * 6e4)}
                {last ? `, and your last set was at ${new Date(last).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : ""}. Set how long you actually trained.
              </Txt>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Input
                  keyboardType="number-pad"
                  defaultValue={String(sug)}
                  accessibilityLabel="Workout length in minutes"
                  style={{ width: 72 }}
                  onChangeText={(v) => {
                    S.gymSheet.flen = +v || null;
                  }}
                />
                <Txt color={t.muted}>minutes</Txt>
              </View>
            </View>
          </View>
        ) : null}
        <SheetActions right={<><GhostBtn a="close" label="Keep going" /><PrimaryBtn a="g-finish-yes" label="Yes, I'm done" /></>} />
      </Sheet>
    );
  }

  if (k.type === "plan") {
    const d = parse(k.d),
      ts = tList(),
      dayName = DAYS[d.getDay()];
    const done = wList().filter((w: any) => keyOf(new Date(w.end)) === k.d);
    return (
      <Sheet bgAction="close-bg" c={GYM_COLOR}>
        <SheetHead>
          <Txt w={650} size={12} caps color={t.muted}>
            {dayName} {d.getDate()} {MONTHS[d.getMonth()]}
          </Txt>
          <Txt d w={800} size={22}>
            Plan a workout
          </Txt>
        </SheetHead>
        {done.length ? (
          <Btn a="g-cal-day" v={done[0].id} style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, backgroundColor: mix("#2F9E6B", 12, t.surface), borderWidth: 1, borderColor: mix("#2F9E6B", 40, t.line) }}>
            <Icon name="check" size={18} color="#2F9E6B" />
            <Txt style={{ flex: 1 }}>You've already trained today: {done.map((w: any) => w.name).join(", ")}</Txt>
            <Icon name="chevron-right" size={16} color={t.muted} />
          </Btn>
        ) : null}
        {ts.length ? (
          <>
            <View style={{ gap: 6 }}>
              {ts.map((tpl: any) => {
                const on = k.pick === tpl.id;
                return (
                  <Btn key={tpl.id} a="g-plan-pick" v={tpl.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: on ? tplColor(tpl) : t.line, backgroundColor: on ? mix(tplColor(tpl), 12, t.surface) : t.surface }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tplColor(tpl) }} />
                    <Txt style={{ flex: 1 }}>{tpl.name}</Txt>
                    {on ? <Icon name="check" size={16} color={tplColor(tpl)} /> : null}
                  </Btn>
                );
              })}
            </View>
            <Btn a="g-plan-weekly" style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 }}>
              <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: t.line, backgroundColor: k.weekly ? t.accent : t.surface, alignItems: "center", justifyContent: "center" }}>
                {k.weekly ? <Icon name="check" size={14} color="#fff" /> : null}
              </View>
              <Txt>Repeat every {dayName}</Txt>
            </Btn>
          </>
        ) : (
          <Empty>
            <Txt color={t.muted} center>
              Make a template first, then you can plan it into your calendar.
            </Txt>
            <PrimaryBtn a="g-screen" v="templates" label="Go to templates" style={{ marginTop: 12 }} />
          </Empty>
        )}
        <SheetActions
          left={planFor(k.d) ? <GhostBtn a="g-plan-clear" danger icon="trash-2" label={`Remove${k.weekly ? " weekly" : ""} plan`} /> : null}
          right={
            <>
              <GhostBtn a="close" label="Cancel" />
              {ts.length ? <PrimaryBtn a="g-plan-save" label="Save" /> : null}
            </>
          }
        />
      </Sheet>
    );
  }

  if (k.type === "tpl") {
    return (
      <Sheet bgAction="close-bg" c={GYM_COLOR}>
        <SheetHead title={k.id ? "Edit template" : "New template"} />
        <Field label="Colour">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {COLORS.map((c: string) => (
              <Btn key={c} a="g-tpl-color" v={c} accessibilityLabel={`Colour ${c}`} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, alignItems: "center", justifyContent: "center", borderWidth: k.color === c ? 2 : 0, borderColor: t.ink }}>
                {k.color === c ? <Icon name="check" size={16} color="#fff" /> : null}
              </Btn>
            ))}
          </View>
        </Field>
        <Field label="Name" err={k.err ? "Give the template a name." : false}>
          <Input
            defaultValue={k.name}
            maxLength={40}
            placeholder="e.g. Push day"
            onChangeText={(v) => {
              S.gymSheet.name = v;
              S.gymSheet.err = false;
            }}
          />
        </Field>
        <Field label="Exercises">
          <Txt size={13} color={t.muted} style={{ marginBottom: 8 }}>
            Set a target weight and reps, or leave them blank. When you start the workout, your last values show first.
          </Txt>
          {(k.exercises || []).map((x: any, i: number) => (
            <Card key={i} style={{ gap: 8, marginBottom: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Txt d w={800} size={16}>
                  {x.name}
                </Txt>
                <Btn a="g-tpl-rm" d={{ x: i }} accessibilityLabel={`Remove ${x.name}`}>
                  <Icon name="trash-2" size={16} color={t.bad} />
                </Btn>
              </View>
              <View style={{ flexDirection: "row", gap: 5 }}>
                <Txt w={650} size={10} caps color={t.faint} style={{ width: 26 }}>
                  Set
                </Txt>
                <Txt w={650} size={10} caps color={t.faint} style={{ flex: 1 }}>
                  {KU()}
                </Txt>
                <Txt w={650} size={10} caps color={t.faint} style={{ flex: 1 }}>
                  Reps
                </Txt>
                <View style={{ width: 26 }} />
              </View>
              {x.sets.map((st: any, si: number) => (
                <View key={si} style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <Txt w={700} size={13} color={t.muted} style={{ width: 26, textAlign: "center" }}>
                    {si + 1}
                  </Txt>
                  <Input
                    keyboardType="decimal-pad"
                    defaultValue={st.kg === "" || st.kg == null ? "" : String(inU(st.kg))}
                    placeholder={KU()}
                    style={{ flex: 1, minHeight: 36, paddingHorizontal: 0, paddingVertical: 0, margin: 0, textAlign: "center", textAlignVertical: "center", includeFontPadding: false }}
                    onChangeText={(v) => {
                      const val = v.replace(",", ".");
                      S.gymSheet.exercises[i].sets[si].kg = val === "" ? "" : Math.max(0, fromU(parseFloat(val) || 0));
                    }}
                  />
                  <Input
                    keyboardType="number-pad"
                    defaultValue={st.reps == null ? "" : String(st.reps)}
                    placeholder="reps"
                    style={{ flex: 1, minHeight: 36, paddingHorizontal: 0, paddingVertical: 0, margin: 0, textAlign: "center", textAlignVertical: "center", includeFontPadding: false }}
                    onChangeText={(v) => {
                      const val = v.replace(",", ".");
                      S.gymSheet.exercises[i].sets[si].reps = val === "" ? "" : Math.max(0, parseInt(val) || 0);
                    }}
                  />
                  <Btn a="g-tpl-delset" d={{ x: i, s: si }} accessibilityLabel={`Remove set ${si + 1}`}>
                    <Icon name="x" size={14} color={t.muted} />
                  </Btn>
                </View>
              ))}
              <Btn a="g-tpl-addset" d={{ x: i }} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 }}>
                <Icon name="plus" size={16} color={t.accent} />
                <Txt w={650} color={t.accent}>
                  Add set
                </Txt>
              </Btn>
            </Card>
          ))}
          <Btn
            a="g-add-ex"
            style={{
              height: 48,
              borderRadius: 14,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: mix(t.accent, 45, t.line),
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
            }}
          >
            <Icon name="plus" size={18} color={t.accent} />
            <Txt w={700} color={t.accent}>
              Add exercise
            </Txt>
          </Btn>
        </Field>
        <SheetActions right={<><GhostBtn a="close" label="Cancel" /><PrimaryBtn a="g-tpl-save" label="Save template" /></>} />
      </Sheet>
    );
  }

  return null;
}
