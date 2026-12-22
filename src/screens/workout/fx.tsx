/* Workout celebrations: setWin, exercise complete, workout complete overlays. */
import React, { useEffect, useState } from "react";
import { View, Pressable } from "react-native";
import Animated, { FadeIn, ZoomIn, Easing } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { S, G, useApp, render } from "../../core/state";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { display } from "../../theme/fonts";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Btn } from "../../ui/Btn";
import { PrimaryBtn, GhostBtn, Input } from "../../ui/kit";
import { BTIER, realPrs, fmtKg, fmtDur } from "../../logic/workout";
import { GRIT } from "../../logic/home";
import { coinTxt } from "../../core/util";
import { KU } from "../../core";

function Rays({ top = "38%" }: { top?: any }) {
  const t = useT();
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top,
        left: "50%",
        width: 900,
        height: 900,
        marginLeft: -450,
        marginTop: -450,
        borderRadius: 450,
        backgroundImage: `conic-gradient(from 0deg, ${mix(t.accent, 35, "transparent")}, transparent 8%, ${mix(t.goldA, 40, "transparent")}, transparent 18%, ${mix(t.accent, 30, "transparent")}, transparent 28%)`,
        opacity: 0.55,
      }}
    />
  );
}

function Ring({ delay, size, color }: { delay: number; size: number; color: string }) {
  return (
    <Animated.View
      entering={ZoomIn.delay(delay).duration(700).easing(Easing.out(Easing.cubic))}
      pointerEvents="none"
      style={{ position: "absolute", top: "38%", left: "50%", width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: size / 2, borderWidth: 2, borderColor: color, opacity: 0.45 }}
    />
  );
}

function XpRoll({ target, huge, delay = 180, dur = 380 }: { target: number; huge?: boolean; delay?: number; dur?: number }) {
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t0 = Date.now() + delay;
    let raf = 0;
    const step = () => {
      const k = Math.max(0, Math.min(1, (Date.now() - t0) / dur));
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
      else setDone(true);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, delay, dur]);
  const t = useT();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", transform: done ? [{ scale: 1.05 }] : undefined }}>
      <Txt d w={900} size={huge ? 72 : 56} color="#fff" style={{ ...display(900) }}>
        +{n.toLocaleString("en-GB")}
      </Txt>
      <Txt d w={800} size={huge ? 22 : 18} color={mix("#fff", 70, t.goldA)} style={{ marginBottom: huge ? 12 : 8, marginLeft: 4 }}>
        XP
      </Txt>
    </View>
  );
}

/** Prototype .setwin */
export function SetWinOverlay() {
  useApp();
  const t = useT();
  const sw = S.gSetWin;
  if (!sw) return null;
  const info = sw.info;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 95, alignItems: "center", justifyContent: "center", backgroundImage: `radial-gradient(circle at 50% 42%, ${mix(t.hero2, 82, "transparent")} 0%, ${mix(t.hero1, 70, "transparent")} 38%, ${mix(t.hero1, 45, "transparent")} 75%)` }}>
      <Rays top="42%" />
      <Ring delay={50} size={90} color={t.accent} />
      <Ring delay={160} size={140} color={t.goldA} />
      <Animated.View entering={FadeIn.duration(180)} style={{ alignItems: "center", gap: 8 }}>
        <Txt w={700} size={14} caps ls={1.2} color={mix("#fff", 80, t.muted)}>
          Set {info.n || ""} done
        </Txt>
        <XpRoll target={info.xp || 0} />
        {info.pr ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: mix(t.goldB, 30, "#000"), paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 }}>
            <Icon name="crown" size={14} color={t.goldA} />
            <Txt w={700} size={12} color={t.goldA}>
              NEW PR
            </Txt>
          </View>
        ) : info.fat > 1 ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(0,0,0,.35)", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 }}>
            <Icon name="flame" size={14} color={t.accent} />
            <Txt w={650} size={12} color="#fff">
              Fatigue ×{info.fat.toFixed(1)}
            </Txt>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** Prototype .exwin (exercise complete) */
export function ExWinOverlay() {
  useApp();
  const t = useT();
  const win = S.gExWin;
  if (!win || !win.info) return null;
  const info = win.info;
  const close = () => win._close && win._close();
  return (
    <Pressable
      onPress={close}
      accessibilityLabel="Exercise complete"
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 95, alignItems: "center", justifyContent: "center", backgroundImage: `radial-gradient(circle at 50% 38%, ${mix(t.hero2, 85, "transparent")}, ${mix(t.hero1, 95, "#000")})` }}
    >
      <Rays />
      <Ring delay={80} size={100} color={t.accent} />
      <Ring delay={180} size={160} color={t.goldA} />
      <Ring delay={280} size={220} color={mix(t.accent, 50, "#fff")} />
      <Animated.View entering={FadeIn.duration(220)} style={{ alignItems: "center", gap: 10, paddingHorizontal: 24, maxWidth: 360 }}>
        <View style={{ width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center", backgroundImage: info.pr ? `linear-gradient(160deg, ${t.goldA}, ${t.goldB} 55%, ${t.goldC})` : `linear-gradient(160deg, ${t.accent}, ${mix(t.accent, 70, "#000")})` }}>
          <Icon name={info.pr ? "crown" : "check"} size={40} color="#fff" />
        </View>
        <Txt d w={900} size={34} caps center color="#fff" ls={1}>
          EXERCISE{"\n"}COMPLETE
        </Txt>
        <Txt w={650} size={16} color={mix("#fff", 85, t.muted)} center>
          {info.name}
        </Txt>
        <XpRoll target={info.xp || 0} delay={550} dur={900} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
          <Chip icon="list-checks" label={`${info.sets} set${info.sets === 1 ? "" : "s"}`} />
          {info.best ? <Chip icon="trophy" label={`Best ${info.best}`} /> : null}
          {info.vol ? <Chip icon="dumbbell" label={`${fmtKg(info.vol)} ${KU()} moved`} /> : null}
          {info.pr ? <Chip icon="crown" label="NEW PR" gold /> : null}
        </View>
        <Txt size={13} color={mix("#fff", 60, t.muted)} style={{ marginTop: 8 }}>
          Tap to continue
        </Txt>
      </Animated.View>
    </Pressable>
  );
}

function Chip({ icon, label, gold }: { icon: string; label: string; gold?: boolean }) {
  const t = useT();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 99, backgroundColor: gold ? mix(t.goldB, 35, "#000") : "rgba(0,0,0,.35)" }}>
      <Icon name={icon} size={14} color={gold ? t.goldA : t.accent} />
      <Txt w={650} size={13} color="#fff">
        {label}
      </Txt>
    </View>
  );
}

/** Prototype .wkwin / renderComplete */
export function CompleteOverlay() {
  useApp();
  const t = useT();
  const ins = useSafeAreaInsets();
  const r = S.gDone;
  if (!r) return null;
  const w = r.w,
    prs = w.prs || [],
    grit = GRIT.workout + realPrs(w) * GRIT.pr,
    dur = fmtDur(new Date(w.end).getTime() - new Date(w.start).getTime());
  const skip = () => {
    if (!S.gDone) return;
    S.gDone = null;
    G().screen = "home";
    render();
  };
  return (
    <Pressable
      onPress={(e) => {
        /* tap empty area to skip — buttons stop propagation via nested Pressables */
      }}
      accessibilityLabel="Workout complete"
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 94, paddingTop: Math.max(24, ins.top), paddingBottom: Math.max(24, ins.bottom), paddingHorizontal: 16, backgroundImage: `radial-gradient(circle at 50% 38%, ${mix(t.hero2, 85, "transparent")}, ${mix(t.hero1, 95, "#000")})` }}
    >
      <Pressable onPress={skip} style={{ flex: 1, alignItems: "center" }}>
        <Rays top="24%" />
        <View style={{ alignItems: "center", gap: 10, width: "100%", maxWidth: 380, marginTop: 24 }} onStartShouldSetResponder={() => true}>
          <View style={{ width: 124, height: 124, borderRadius: 62, alignItems: "center", justifyContent: "center", backgroundImage: `linear-gradient(160deg, ${t.goldA}, ${t.goldB} 55%, ${t.goldC})` }}>
            <Icon name="trophy" size={60} color="#fff" />
          </View>
          <Txt d w={900} size={36} caps center color="#fff" ls={1}>
            WORKOUT{"\n"}COMPLETE
          </Txt>
          <Txt w={650} size={16} color={mix("#fff", 85, t.muted)} center>
            {w.name}
          </Txt>
          <XpRoll target={w.xp || 0} huge delay={700} dur={1300} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
            <Chip icon="list-checks" label={`${w.sets} set${w.sets === 1 ? "" : "s"}`} />
            <Chip icon="dumbbell" label={`${fmtKg(w.volume)} ${KU()} lifted`} />
            <Chip icon="timer" label={dur} />
            <Chip icon="coins" label={`+${coinTxt(grit)}`} gold />
            {(r.ticked || []).map((n: string) => (
              <Chip key={n} icon="check" label={`${n} ticked`} />
            ))}
          </View>
          {prs.length ? (
            <View style={{ width: "100%", gap: 6, marginTop: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icon name="crown" size={14} color={t.goldA} />
                <Txt w={700} size={12} caps color={t.goldA}>
                  New PR{prs.length > 1 ? "s" : ""}
                </Txt>
              </View>
              {prs.map((p: any, i: number) => (
                <Chip key={i} icon="crown" label={`${p.name} · ${p.label}${p.real === false ? " · placement" : ""}`} gold />
              ))}
            </View>
          ) : null}
          {r.badges && r.badges.length ? (
            <View style={{ width: "100%", gap: 6, marginTop: 4 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icon name="trophy" size={14} color={t.accent} />
                <Txt w={700} size={12} caps color="#fff">
                  Achievement{r.badges.length > 1 ? "s" : ""} levelled up
                </Txt>
              </View>
              {r.badges.map((b: any, i: number) => (
                <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 99, backgroundColor: "rgba(0,0,0,.35)" }}>
                  <Txt w={650} size={13} color={BTIER[b.tier]?.b || t.accent}>
                    {b.name} · Lv {b.level}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
          <View style={{ width: "100%", alignItems: "center", gap: 10, marginTop: 12 }} onStartShouldSetResponder={() => true}>
            {r.saved ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icon name="check" size={16} color={t.hc} />
                <Txt color="#fff">Saved as template “{r.saved}”</Txt>
              </View>
            ) : r.tplOpen ? (
              <View style={{ flexDirection: "row", gap: 8, width: "100%", alignItems: "center" }}>
                <Input
                  style={{ flex: 1, backgroundColor: "#fff", color: "#2C2C2A" }}
                  defaultValue={r.tplName || w.name}
                  maxLength={40}
                  accessibilityLabel="Template name"
                  onChangeText={(v) => {
                    if (S.gDone) S.gDone.tplName = v;
                  }}
                />
                <PrimaryBtn a="g-done-savetpl" label="Save" />
              </View>
            ) : (
              <GhostBtn a="g-done-tpl" icon="list-checks" label="Save as template" style={{ borderColor: "rgba(255,255,255,.35)", backgroundColor: "transparent" }} />
            )}
            <PrimaryBtn a="g-done-close" label="Done" style={{ width: "100%", maxWidth: 260, height: 52 }} />
          </View>
        </View>
      </Pressable>
    </Pressable>
  );
}

/** Full-screen strength card (g-strength) */
export function StrengthFullOverlay() {
  useApp();
  const t = useT();
  if (!S.gStrFull) return null;
  /* strengthCard UI owned by GYM-PAGES — show close chrome until that lands */
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 96, backgroundColor: t.bg, padding: 16, justifyContent: "center" }}>
      <Btn a="g-str-close" accessibilityLabel="Close" style={{ position: "absolute", top: 48, right: 16, width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: t.line, backgroundColor: t.surface }}>
        <Icon name="x" size={18} color={t.ink} />
      </Btn>
      <Txt d w={900} size={22} center>
        Strength
      </Txt>
      <Txt color={t.muted} center style={{ marginTop: 8 }}>
        Strength card loads with Gym pages.
      </Txt>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 20 }}>
        <PrimaryBtn a="g-str-share" icon="share" label="Share" />
      </View>
      <Txt d w={900} size={14} caps center color={t.muted} style={{ marginTop: 24 }}>
        UPLIFT<Txt d w={900} size={14} color={t.accent}>XP</Txt>
      </Txt>
    </View>
  );
}
