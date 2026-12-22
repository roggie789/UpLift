/* Active workout screen — prototype renderWorkout / exCard. */
import React, { useEffect, useState } from "react";
import { View, TextInput } from "react-native";
import { Page } from "../../app/Page";
import { S, G, useApp } from "../../core/state";
import { DAYS, MONTHS } from "../../core/dates";
import { KU, inU } from "../../core/settings";
import { body } from "../../theme/fonts";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Btn } from "../../ui/Btn";
import { Card, GhostBtn, PrimaryBtn, Input } from "../../ui/kit";
import {
  applySetField, ensureTrailing,
  CARDIO_RATE, exKind, setHasVal, fmtSetSt, fmtSet, fmtKg, fmtDur,
  isBW, bwOn, e1, ld, bestE1, sessionE1, memBest, lastSets, workoutCalc, isAutoBlank,
} from "../../logic/workout";
import { saveActive } from "../../logic/gym";

/* Prototype `.shead,.srw`: 26px | 1fr | 64px | 54px | 38px | 26px | 26px */
const COL = { set: 26, kg: 64, reps: 54, done: 38, act: 26, gap: 5 } as const;

function SetRow({ x, xi, st, si, prev, tp, pr, ghost, kd }: any) {
  const t = useT();
  const done = !!st.done;
  const p = prev[si] || (tp && (tp.kg !== "" || tp.reps !== "") ? { kg: +tp.kg || 0, reps: tp.reps || "" } : null);
  const ready = !done && setHasVal(st);
  const cell = (g: string, val: any, ph: string, label: string, width: number) => (
    <TextInput
      editable={!done}
      keyboardType="decimal-pad"
      defaultValue={val === "" || val == null ? "" : String(val)}
      placeholder={ph}
      placeholderTextColor={t.faint}
      accessibilityLabel={label}
      allowFontScaling={false}
      onChangeText={(v) => applySetField(g, xi, si, v)}
      style={{
        width,
        height: 38,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: done ? "transparent" : t.line,
        backgroundColor: done ? "transparent" : t.surface2,
        paddingHorizontal: 4,
        color: t.ink,
        fontSize: 14,
        textAlign: "center",
        ...body(500),
        opacity: ghost ? 0.55 : 1,
      }}
    />
  );
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: COL.gap,
        paddingVertical: 3,
        borderRadius: 10,
        backgroundColor: done ? (pr ? mix("#E8B931", 18, "transparent") : mix("#2F9E6B", 12, "transparent")) : "transparent",
        opacity: ghost ? 0.55 : 1,
      }}
    >
      <Txt w={700} size={13} color={t.muted} style={{ width: COL.set, textAlign: "center" }}>
        {si + 1}
      </Txt>
      <Txt size={12} color={t.faint} numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
        {kd === "cardio" || kd === "hold" ? (prev[si] ? fmtSetSt(x.name, prev[si]) : "–") : p ? fmtSet(x.name, p.kg, p.reps) : "–"}
      </Txt>
      {kd === "cardio" ? (
        <>
          {cell("km", st.km, prev[si]?.km ? String(prev[si].km) : "km", `Set ${si + 1} distance in km (optional)`, COL.kg)}
          {cell("min", st.min, prev[si]?.min ? String(prev[si].min) : "min", `Set ${si + 1} minutes`, COL.reps)}
        </>
      ) : kd === "hold" ? (
        <>
          {cell("kg", st.kg === "" || st.kg == null ? "" : inU(st.kg), prev[si] && +prev[si].kg ? fmtKg(prev[si].kg) : "0", `Set ${si + 1} added weight in ${KU()} (optional)`, COL.kg)}
          {cell("sec", st.sec, prev[si]?.sec ? String(prev[si].sec) : "sec", `Set ${si + 1} seconds`, COL.reps)}
        </>
      ) : (
        <>
          {cell("kg", st.kg === "" || st.kg == null ? "" : inU(st.kg), p ? fmtKg(p.kg) : isBW(x.name) ? "0" : KU(), `Set ${si + 1} ${kd === "assist" ? "assist" : isBW(x.name) ? "extra " : ""}weight in ${KU()}`, COL.kg)}
          {cell("reps", st.reps === "" || st.reps == null ? "" : st.reps, p ? String(p.reps) : "reps", `Set ${si + 1} reps`, COL.reps)}
        </>
      )}
      <Btn
        a="g-done"
        d={{ x: xi, s: si }}
        accessibilityLabel={`${done ? "Undo" : "Finish"} set ${si + 1}`}
        accessibilityState={{ selected: done }}
        style={{
          width: COL.done,
          height: 38,
          borderRadius: 10,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: done ? "#2F9E6B" : ready ? mix(t.accent, 20, t.surface) : t.surface2,
          borderWidth: 1,
          borderColor: done ? "#2F9E6B" : ready ? t.accent : t.line,
        }}
      >
        <Icon name="check" size={18} color={done ? "#fff" : ready ? t.accent : t.faint} />
      </Btn>
      {!ghost ? (
        <Btn a="g-copy-set" d={{ x: xi, s: si }} accessibilityLabel={`Copy set ${si + 1} into the next set`} style={{ width: COL.act, height: COL.act, alignItems: "center", justifyContent: "center" }}>
          <Icon name="copy" size={14} color={t.muted} />
        </Btn>
      ) : (
        <View style={{ width: COL.act }} />
      )}
      {ghost ? (
        <View style={{ width: COL.act }} />
      ) : (
        <Btn a="g-del-set" d={{ x: xi, s: si }} accessibilityLabel={`Remove set ${si + 1}`} style={{ width: COL.act, height: COL.act, alignItems: "center", justifyContent: "center" }}>
          <Icon name="x" size={14} color={t.muted} />
        </Btn>
      )}
      {done && st._xp ? (
        <Txt w={700} size={11} color={st._fat > 1 ? t.warn : t.hc} style={{ position: "absolute", right: 4, top: -2 }}>
          +{Math.round(st._xp)}
          {st._fat > 1 ? `×${st._fat.toFixed(1)}` : ""}
        </Txt>
      ) : null}
    </View>
  );
}

function ExCard({ x, xi, xp }: { x: any; xi: number; xp: number }) {
  const t = useT();
  useApp();
  const prev = lastSets(x.name),
    mb = memBest(x.name, G().active.start),
    base = Math.max(mb ? mb.e1 : 0, sessionE1(x, G().active.start));
  if (x.fin) {
    const ds = x.sets.filter((s: any) => s.done),
      bs = ds
        .slice()
        .sort((a: any, b: any) => e1(ld(x.name, b), +b.reps || 0) - e1(ld(x.name, a), +a.reps || 0))[0];
    const kd = exKind(x.name);
    return (
      <Card style={{ gap: 8, padding: 12, borderColor: mix("#2F9E6B", 40, t.line), backgroundColor: mix("#2F9E6B", 6, t.surface) }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "#2F9E6B", alignItems: "center", justifyContent: "center" }}>
            <Icon name="check" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Txt d w={800} size={18}>
              {x.name}
            </Txt>
            <Txt size={13} color={t.muted}>
              {ds.length} set{ds.length === 1 ? "" : "s"}
              {kd === "cardio"
                ? ` · ${ds.reduce((a: number, tt: any) => a + (+tt.min || 0), 0)} min${ds.some((tt: any) => +tt.km) ? ` · ${Math.round(ds.reduce((a: number, tt: any) => a + (+tt.km || 0), 0) * 100) / 100} km` : ""}`
                : kd === "hold"
                  ? ` · best ${Math.max(0, ...ds.map((tt: any) => +tt.sec || 0))}s`
                  : bs
                    ? ` · best ${fmtSet(x.name, bs.kg, bs.reps)}`
                    : ""}
              {" · "}
              <Txt w={700} size={13} color={t.accent}>
                {Math.round(xp || 0)} XP
              </Txt>
            </Txt>
          </View>
          <GhostBtn a="g-ex-edit" d={{ x: xi }} icon="pencil" label="Edit" />
        </View>
      </Card>
    );
  }
  const bw = isBW(x.name),
    bwKg = bw ? bwOn() : 0,
    kd = exKind(x.name);
  const prHist = bestE1(x.name, G().active.start, 0);
  let prRun = prHist;
  const prSet = new Set<number>();
  x.sets.forEach((st: any, si: number) => {
    if (!st.done) return;
    const r = +st.reps || 0,
      v = e1(ld(x.name, st, G().active.start), r);
    if (prHist > 0 && r > 0 && r <= 12 && v > prRun + 0.01) prSet.add(si);
    if (r <= 12) prRun = Math.max(prRun, v);
  });
  const armed = S.gArmed === "ex" + xi,
    nDone = x.sets.filter((s: any) => s.done).length,
    finArm = S.gArmed === "fin" + xi,
    unt = x.sets.filter((s: any) => !s.done && !isAutoBlank(s) && setHasVal(s)).length;
  return (
    <Card style={{ gap: 8, padding: 12, ...(S.gNewEx === xi ? {} : null) }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Txt d w={800} size={18}>
            {x.name}
          </Txt>
          <Txt size={13} color={t.muted}>
            {kd === "cardio"
              ? `Cardio · ${CARDIO_RATE[x.name]} XP a minute`
              : kd === "hold"
                ? "Hold · time it, add weight if you like"
                : kd === "assist"
                  ? `Assisted · less assist = heavier${base ? ` · E1RM ${fmtKg(base)} ${KU()}` : ""}`
                  : base
                    ? `E1RM ${fmtKg(base)} ${KU()}`
                    : "No E1RM yet"}
          </Txt>
        </View>
        <GhostBtn a="g-del-ex" d={{ x: xi }} danger armed={armed} icon={armed ? undefined : "trash-2"} label={armed ? "Remove?" : undefined} accessibilityLabel={`Remove ${x.name}`} />
      </View>
      {bw && !bwKg ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, padding: 10, borderRadius: 12, backgroundColor: t.accentSoft }}>
          <Icon name="person-standing" size={18} color={t.accent} />
          <Txt size={13} color={t.ink} style={{ flex: 1 }}>
            Add your bodyweight so it counts towards this lift.
          </Txt>
          <Input
            keyboardType="decimal-pad"
            placeholder={KU()}
            accessibilityLabel={`Your bodyweight in ${KU()}`}
            style={{ width: 72, minHeight: 34 }}
            onChangeText={(v) => {
              S.gBwCard = { ...(S.gBwCard || {}), [xi]: v };
            }}
          />
          <PrimaryBtn a="g-bw-card" d={{ x: xi }} sm label="Save" />
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "center", gap: COL.gap, paddingBottom: 2 }}>
        {(
          [
            ["Set", COL.set, "center"],
            ["Previous", undefined, "left"],
            [kd === "cardio" ? "km" : kd === "hold" ? "+" + KU() : kd === "assist" ? "Assist" : bw ? "Extra " + KU() : KU(), COL.kg, "center"],
            [kd === "cardio" ? "Min" : kd === "hold" ? "Sec" : "Reps", COL.reps, "center"],
            ["Done", COL.done, "center"],
            ["", COL.act, "center"],
            ["", COL.act, "center"],
          ] as const
        ).map(([h, w, align], i) => (
          <Txt
            key={i}
            w={700}
            size={11}
            caps
            color={t.faint}
            numberOfLines={1}
            style={{
              width: w,
              flex: w == null ? 1 : undefined,
              minWidth: w == null ? 0 : undefined,
              textAlign: align,
            }}
          >
            {h}
          </Txt>
        ))}
      </View>
      {x.sets.map((st: any, si: number) => (
        <SetRow key={si} x={x} xi={xi} st={st} si={si} prev={prev} tp={(x.tpl || [])[si]} pr={prSet.has(si)} ghost={isAutoBlank(st) && si === x.sets.length - 1} kd={kd} />
      ))}
      {nDone ? (
        <Btn
          a="g-ex-fin"
          d={{ x: xi }}
          style={{
            marginTop: 4,
            height: 46,
            borderRadius: 12,
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "row",
            gap: 8,
            backgroundColor: finArm ? "#D9661F" : "#2F9E6B",
          }}
        >
          <Icon name="check" size={18} color="#fff" />
          <Txt d w={850} size={finArm ? 12 : 14} caps color="#fff" ls={0.5}>
            {finArm ? `${unt} unticked set${unt === 1 ? "" : "s"} won't count · tap again` : "Finish exercise"}
          </Txt>
        </Btn>
      ) : null}
      {xi === 0 && !G().active.exercises.some((e: any) => e.sets.some((s: any) => s.done)) ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon name="check" size={14} color={t.muted} />
          <Txt size={12} color={t.muted} style={{ flex: 1 }}>
            Tick the box when you finish a set. Only ticked sets are saved and earn XP.
          </Txt>
        </View>
      ) : null}
    </Card>
  );
}

export function WorkoutPage() {
  useApp();
  const t = useT();
  const w = G().active;
  const [, tick] = useState(0);
  useEffect(() => {
    if (!w || w.editOf) return;
    const id = setInterval(() => tick((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, [w && w.start, w && w.editOf]);
  if (!w) return null;
  w.exercises.forEach((x: any) => {
    if (!x.fin) ensureTrailing(x);
  });
  const c = workoutCalc(w);
  const d = new Date(w.start);
  return (
    <Page>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Txt d w={900} size={28} caps>
            {`${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`}
          </Txt>
          <TextInput
            defaultValue={w.name}
            accessibilityLabel="Workout name"
            allowFontScaling={false}
            onChangeText={(v) => {
              G().active.name = v || "Workout";
              saveActive();
            }}
            style={{ fontSize: 22, color: t.ink, padding: 0, ...body(700) }}
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
            <Icon name={w.editOf ? (w.pastNew ? "calendar-days" : "pencil") : "timer"} size={14} color={t.muted} />
            <Txt size={13} color={t.muted}>
              {w.editOf ? (w.pastNew ? "Past workout" : "Editing") : fmtDur(Date.now() - new Date(w.start).getTime())}
              {` · ${c.sets} set${c.sets === 1 ? "" : "s"} · `}
              <Txt w={700} size={13} color={t.ink}>
                {Math.round(c.raw * c.mult)} XP
              </Txt>
            </Txt>
          </View>
          {w.editOf ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Icon name="timer" size={14} color={t.muted} />
              <Txt size={13} color={t.muted}>
                Length
              </Txt>
              <Input
                keyboardType="number-pad"
                defaultValue={String(w.editLen || Math.max(1, Math.round((new Date(G().workouts[w.editOf]?.end || w.end).getTime() - new Date(w.start).getTime()) / 6e4)))}
                accessibilityLabel="Workout length in minutes"
                style={{ width: 64, minHeight: 34 }}
                onChangeText={(v) => {
                  G().active.editLen = +v || null;
                  saveActive();
                }}
              />
              <Txt size={13} color={t.muted}>
                min
              </Txt>
            </View>
          ) : null}
        </View>
        <GhostBtn
          a="g-discard"
          danger
          armed={S.gArmed === "discard"}
          label={w.editOf ? (S.gArmed === "discard" ? "Tap again to cancel" : w.pastNew ? "Cancel" : "Cancel edit") : S.gArmed === "discard" ? "Tap again to discard" : "Discard"}
        />
      </View>

      {!w.exercises.length ? (
        <View style={{ alignItems: "center", paddingVertical: 30 }}>
          <Btn a="g-add-ex" accessibilityLabel="Add an exercise" style={{ alignItems: "center", gap: 10 }}>
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: t.accent, alignItems: "center", justifyContent: "center", boxShadow: "0px 10px 30px rgba(216,90,48,.35)" }}>
              <Icon name="plus" size={48} color="#fff" />
            </View>
            <Txt w={700} size={16}>
              Add exercise
            </Txt>
          </Btn>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          {w.exercises.map((x: any, xi: number) => (
            <ExCard key={xi} x={x} xi={xi} xp={c.per[xi]} />
          ))}
          <Btn
            a="g-add-ex"
            style={{
              height: 52,
              borderRadius: 16,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: mix(t.accent, 45, t.line),
              backgroundColor: mix(t.accent, 5, "transparent"),
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 6,
            }}
          >
            <Icon name="plus" size={18} color={t.accent} />
            <Txt w={700} size={15} color={t.accent}>
              Add exercise
            </Txt>
          </Btn>
        </View>
      )}

      <Btn
        a="g-finish"
        disabled={!w.exercises.length}
        style={{
          height: 56,
          borderRadius: 10,
          backgroundColor: t.dark ? t.accent : "#2C2C2A",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
          opacity: w.exercises.length ? 1 : 0.35,
          boxShadow: "inset 0px -4px 0px rgba(0,0,0,.28)",
        }}
      >
        <Icon name="check" size={20} color="#fff" />
        <Txt d w={850} size={18} caps color="#fff" ls={0.7}>
          {w.editOf ? (w.pastNew ? "Save workout" : "Save changes") : "Finish workout"}
        </Txt>
      </Btn>

      <View style={{ flexDirection: "row", gap: 10 }}>
        {[
          ["clan", "crown", "Clan", "Boss fight live"],
          ["stats", "network", "Stats", "PRs & badges"],
        ].map(([v, ic, title, sub]) => (
          <Btn
            key={v}
            a="g-screen"
            v={v}
            style={{
              flex: 1,
              padding: 14,
              borderRadius: 12,
              gap: 3,
              backgroundImage: `linear-gradient(150deg, ${mix(t.accent, 35, t.hero1)}, ${t.hero2})`,
              boxShadow: "0px 3px 0px rgba(0,0,0,.3)",
            }}
          >
            <Icon name={ic} size={22} color={t.goldA} />
            <Txt d w={900} size={20} caps color="#fff">
              {title}
            </Txt>
            <Txt size={12} color={mix("#fff", 75, "transparent")}>
              {sub}
            </Txt>
          </Btn>
        ))}
      </View>
    </Page>
  );
}
