/* Workout celebrations: setWin, exercise complete, workout complete overlays. */
import React, { useEffect, useMemo, useState } from "react";
import { View, Pressable, ScrollView, useWindowDimensions } from "react-native";
import Animated, { FadeIn, ZoomIn, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Defs, G as SvgG, Mask, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { S, useApp } from "../../core/state";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { display } from "../../theme/fonts";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { Btn } from "../../ui/Btn";
import { PrimaryBtn, GhostBtn, Input } from "../../ui/kit";
import { BTIER, realPrs, fmtKg, fmtDur, dismissSetWin } from "../../logic/workout";
import { GRIT } from "../../logic/home";
import { coinTxt } from "../../core/util";
import { KU } from "../../core";

/** Prototype .xw-rays: repeating accent/gold stripes, radially faded, spinning. */
function Rays({
  top = "38%",
  spinMs = 9000,
  fadeFrom = 0.18,
  fadeTo = 0.58,
  span = 2.2,
  introMs = 700,
  introDelay = 150,
}: {
  top?: any;
  spinMs?: number;
  fadeFrom?: number;
  fadeTo?: number;
  span?: number;
  introMs?: number;
  introDelay?: number;
}) {
  const t = useT();
  const { width, height } = useWindowDimensions();
  const size = Math.round(span >= 3 ? Math.hypot(width, height) * 1.08 : Math.max(width, height) * span);
  const spin = useSharedValue(0);
  const intro = useSharedValue(0);
  useEffect(() => {
    intro.value = 0;
    spin.value = 0;
    intro.value = withDelay(introDelay, withTiming(1, { duration: introMs, easing: Easing.bezier(0.2, 1.2, 0.3, 1) }));
    spin.value = withRepeat(withTiming(360, { duration: spinMs, easing: Easing.linear }), -1, false);
  }, [intro, introDelay, introMs, spin, spinMs]);
  const st = useAnimatedStyle(() => ({
    opacity: intro.value,
    transform: [{ scale: 0.2 + intro.value * 0.8 }, { rotate: `${spin.value}deg` }] as const,
  }));
  const accent = mix(t.accent, 38, "transparent");
  const gold = mix(t.goldB, 26, "transparent");
  const wedges = useMemo(() => {
    const cx = size / 2,
      cy = size / 2,
      r = size / 2;
    const pt = (deg: number) => {
      const a = ((deg - 90) * Math.PI) / 180;
      return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
    };
    const out: React.ReactNode[] = [];
    for (let i = 0; i < 40; i++) {
      const kind = i % 4;
      if (kind === 1 || kind === 3) continue;
      const a0 = i * 9,
        a1 = a0 + 9;
      out.push(<Path key={i} d={`M ${cx} ${cy} L ${pt(a0)} A ${r} ${r} 0 0 1 ${pt(a1)} Z`} fill={kind === 0 ? accent : gold} />);
    }
    return out;
  }, [accent, gold, size]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", top, left: "50%", width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 }, st]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="xwRayFade" cx={size / 2} cy={size / 2} r={size / 2} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#fff" stopOpacity={1} />
            <Stop offset={fadeFrom} stopColor="#fff" stopOpacity={1} />
            <Stop offset={fadeTo} stopColor="#fff" stopOpacity={0} />
          </RadialGradient>
          <Mask id="xwRayMask">
            <Rect x={0} y={0} width={size} height={size} fill="url(#xwRayFade)" />
          </Mask>
        </Defs>
        <SvgG mask="url(#xwRayMask)">{wedges}</SvgG>
      </Svg>
    </Animated.View>
  );
}

function Ring({ delay, size, color, top = "38%" }: { delay: number; size: number; color: string; top?: any }) {
  return (
    <Animated.View
      entering={ZoomIn.delay(delay).duration(700).easing(Easing.out(Easing.cubic))}
      pointerEvents="none"
      style={{ position: "absolute", top, left: "50%", width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2, borderRadius: size / 2, borderWidth: 2, borderColor: color, opacity: 0.45 }}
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
    <Pressable
      onPress={() => dismissSetWin()}
      accessibilityLabel="Dismiss set reward"
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 95, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundImage: `radial-gradient(circle at 50% 50%, ${mix(t.hero2, 82, "transparent")} 0%, ${mix(t.hero1, 70, "transparent")} 38%, ${mix(t.hero1, 45, "transparent")} 75%)` }}
    >
      <Rays top="50%" spinMs={6000} fadeFrom={0.78} fadeTo={1} span={3} introMs={500} introDelay={0} />
      <Ring delay={50} size={90} color={t.accent} top="50%" />
      <Ring delay={160} size={140} color={t.goldA} top="50%" />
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
    </Pressable>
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
      <Rays top="50%" />
      <Ring delay={80} size={100} color={t.accent} top="50%" />
      <Ring delay={180} size={160} color={t.goldA} top="50%" />
      <Ring delay={280} size={220} color={mix(t.accent, 50, "#fff")} top="50%" />
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 112,
          height: 112,
          marginLeft: -56,
          marginTop: -56,
          borderRadius: 56,
          alignItems: "center",
          justifyContent: "center",
          backgroundImage: info.pr ? `linear-gradient(160deg, ${t.goldA}, ${t.goldB} 55%, ${t.goldC})` : `linear-gradient(160deg, ${t.accent}, ${mix(t.accent, 70, "#000")})`,
        }}
      >
        <Icon name={info.pr ? "crown" : "check"} size={52} color="#fff" />
      </View>
      <Animated.View entering={FadeIn.duration(220)} style={{ position: "absolute", bottom: "50%", marginBottom: 68, left: 24, right: 24, alignItems: "center", gap: 8, zIndex: 2 }}>
        <Txt d w={900} size={34} caps center color="#fff" ls={1}>
          EXERCISE{"\n"}COMPLETE
        </Txt>
        <Txt w={650} size={16} color={mix("#fff", 85, t.muted)} center>
          {info.name}
        </Txt>
      </Animated.View>
      <Animated.View entering={FadeIn.duration(220)} style={{ position: "absolute", top: "50%", marginTop: 70, left: 24, right: 24, alignItems: "center", gap: 10, zIndex: 2 }}>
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
  return (
    <View
      accessibilityLabel="Workout complete"
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 94, paddingTop: Math.max(24, ins.top), paddingBottom: Math.max(24, ins.bottom), paddingHorizontal: 16, backgroundImage: `radial-gradient(circle at 50% 38%, ${mix(t.hero2, 85, "transparent")}, ${mix(t.hero1, 95, "#000")})` }}
    >
      <Rays top="24%" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ alignItems: "center", paddingBottom: 28 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: "center", gap: 10, width: "100%", maxWidth: 380, marginTop: 24 }}>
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
      </ScrollView>
    </View>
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
