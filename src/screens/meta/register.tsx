import React, { useEffect, useRef, useState } from "react";
import { View, TextInput, KeyboardAvoidingView, useWindowDimensions, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { registerHandler } from "../../core/actions";
import { registerOverlay, registerModalCheck, registerBack } from "../../app/registry";
import { useApp, S, render } from "../../core";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { PrimaryBtn } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import Svg, { Defs, Mask, Rect, SvgXml } from "react-native-svg";
import { homeAction, pvBarData, coinTxt, obClick, obChk, OB_HAB, CLAN_COLS, clanRingSVG, tourAdvance, tourAnchors, onTourAnchor, esc } from "../../logic/meta";
import { KbScrollView, revealFocusedInput } from "../../ui/keyboard";
import { scrollTourRect } from "../../app/Page";

/* ---------- Preview bar overlay ---------- */
function PvBar() {
  useApp();
  const t = useT();
  const ins = useSafeAreaInsets();
  const data = pvBarData();
  if (!data) return null;
  const { id, s, own, bal, armed, flip } = data;
  const cur = S.pvBg === "dark" || S.pvBg === "light" ? S.pvBg : "light";
  const to = cur === "dark" ? "light" : "dark";

  let act: React.ReactNode;
  if (own) act = <PrimaryBtn a="h-equip" v={id} label="Equip" sm />;
  else if (s.rank)
    act = (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Icon name="crown" size={14} color={t.muted} />
        <Txt w={700} size={12} color={t.muted}>{`Reach ${s.rank}`}</Txt>
      </View>
    );
  else if (s.level)
    act = (
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Icon name="crown" size={14} color={t.muted} />
        <Txt w={700} size={12} color={t.muted}>{`Level ${s.level}`}</Txt>
      </View>
    );
  else if (bal < (s.price || 0))
    act = <Txt w={700} size={12} color={t.muted}>{coinTxt((s.price || 0) - bal).replace(/ coins?$/, (m) => " more" + m)}</Txt>;
  else
    act = (
      <PrimaryBtn a="h-buy" v={id} sm icon="coins" label={armed ? `Buy for ${(s.price || 0).toLocaleString("en-GB")}?` : (s.price || 0).toLocaleString("en-GB")} style={armed ? { backgroundColor: mix(t.accent, 80, "#000") } : undefined} />
    );

  return (
    <>
      {flip ? (
        <Btn
          a="h-pv-mode"
          accessibilityLabel={`Switch preview to ${to} mode`}
          style={{
            position: "absolute",
            left: 16,
            top: ins.top + 64,
            zIndex: 61,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            height: 36,
            paddingHorizontal: 12,
            borderRadius: 12,
            backgroundColor: mix(t.surface, 92, "transparent"),
            borderWidth: 1.5,
            borderColor: t.line,
          }}
        >
          <Icon name={to === "light" ? "sun" : "moon"} size={16} color={t.ink} />
          <Txt w={800} size={13}>{`${to === "light" ? "Light" : "Dark"} view`}</Txt>
        </Btn>
      ) : null}
      <Btn
        a="h-pv-exit"
        accessibilityLabel="Exit preview, back to themes"
        style={{
          position: "absolute",
          right: 16,
          bottom: 18 + ins.bottom,
          zIndex: 61,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          height: 58,
          paddingHorizontal: 18,
          borderRadius: 29,
          backgroundColor: "#2C2C2A",
          boxShadow: `0px 8px 24px rgba(0,0,0,.28), 0px 0px 0px 3px ${t.bg}`,
        }}
      >
        <Icon name="x" size={20} color="#fff" />
        <Txt w={800} size={14} color="#fff">Exit preview</Txt>
      </Btn>
      <View
        accessibilityRole="summary"
        style={{
          position: "absolute",
          left: 12,
          right: 12,
          top: ins.top + 10,
          zIndex: 60,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingVertical: 8,
          paddingLeft: 12,
          paddingRight: 8,
          borderRadius: 16,
          backgroundColor: mix(t.surface, 92, "transparent"),
          borderWidth: 1.5,
          borderColor: t.accent,
          boxShadow: "0px 8px 24px rgba(0,0,0,.28)",
          maxWidth: 560,
          alignSelf: "center",
        }}
      >
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 }}>
          <Icon name="eye" size={18} color={t.accent} />
          <Txt size={13} color={t.muted} numberOfLines={1}>
            Previewing <Txt w={800} size={13} color={t.ink}>{esc(s.name)}</Txt>
          </Txt>
        </View>
        {act}
      </View>
    </>
  );
}

/* ---------- Onboarding overlay ---------- */
function ObOverlay() {
  useApp();
  const t = useT();
  const ins = useSafeAreaInsets();
  const O = S.ob;
  if (!O) return null;

  const steps = ["setup1", "setup2", "setup3", "setup4"],
    si = steps.indexOf(O.step);
  const dots =
    si > -1 ? (
      <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
        {steps.map((_, i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= si ? t.gc : t.line }} />
        ))}
      </View>
    ) : null;
  const back = (
    <Btn onPress={() => obClick("back")} accessibilityLabel="Back" style={{ alignSelf: "flex-start", height: 40, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Icon name="chevron-left" size={20} color={t.ink} />
      <Txt w={800} size={14} color={t.ink}>Back</Txt>
    </Btn>
  );
  const setupBack = O.step !== "setup1" || O.replay ? back : null;
  const busy = !!O.busy;
  const main = (label: string, onPress: () => void, alt?: boolean, pending?: boolean) => (
    <Btn
      onPress={onPress}
      disabled={!!pending}
      style={{
        height: alt ? 48 : 54,
        borderRadius: alt ? 14 : 16,
        backgroundColor: alt ? "transparent" : t.gc,
        borderWidth: alt ? 1.5 : 0,
        borderColor: t.line,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 8,
        marginTop: alt ? 0 : 8,
        opacity: pending ? 0.75 : 1,
        boxShadow: alt ? undefined : `inset 0px -3px 0px rgba(0,0,0,.2), 0px 8px 20px ${mix(t.gc, 30, "transparent")}`,
        backgroundImage: alt ? undefined : "linear-gradient(180deg, rgba(255,255,255,.22), rgba(255,255,255,0) 55%, rgba(0,0,0,.12))",
      }}
    >
      {pending ? <ActivityIndicator color={alt ? t.ink : "#fff"} /> : null}
      <Txt d={!alt} w={alt ? 850 : 900} size={alt ? 15 : 17} color={alt ? t.ink : "#fff"}>{pending ? "Please wait…" : label}</Txt>
    </Btn>
  );

  let body: React.ReactNode = null;
  if (O.step === 0) {
    const ring = clanRingSVG([
      { color: "#2F9E6B", goal: 4, done: 3 },
      { color: "#D85A30", goal: 3, done: 3 },
      { color: "#5B5BD6", goal: 3, done: 2 },
    ]);
    body = (
      <>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingTop: 20 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 4 }}>
            <Txt d w={900} size={56} ls={-0.5}>UPLIFT</Txt>
            <Txt d w={900} size={20} color={t.gc} style={{ marginTop: 4 }}>XP</Txt>
          </View>
          <Txt w={750} size={17} color={t.muted} center style={{ lineHeight: 24 }}>Level up your life.{"\n"}Gym and habits in one game.</Txt>
          <View style={{ width: 240 }}>{ring ? <SvgXml xml={ring} width={240} height={240} /> : null}</View>
        </View>
        <View style={{ gap: 10, marginTop: 8 }}>
          {main("Create account", () => obClick("go", "signup"))}
          {main("I already have an account", () => obClick("go", "login"), true)}
        </View>
      </>
    );
  } else if (O.step === "signup" || O.step === "login") {
    const up = O.step === "signup";
    body = (
      <>
        {back}
        <Txt d w={900} size={30} caps style={{ marginTop: 6 }}>{up ? "Create your account" : "Welcome back"}</Txt>
        <Txt w={650} size={15} color={t.muted} style={{ lineHeight: 21 }}>{up ? "Your progress saves to your account, so you never lose it and friends can find you." : "Log in to pick up where you left off."}</Txt>
        <View style={{ gap: 10, marginTop: 8 }}>
          <Btn onPress={() => obClick("auth")} disabled={busy} style={{ height: 52, borderRadius: 14, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, opacity: busy ? 0.6 : 1 }}>
            <Icon name="apple" size={19} color="#000" />
            <Txt w={850} size={15.5} color="#000">Continue with Apple</Txt>
          </Btn>
          <Btn onPress={() => obClick("auth")} disabled={busy} style={{ height: 52, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, opacity: busy ? 0.6 : 1 }}>
            <Txt w={900} size={18} color="#4285F4">G</Txt>
            <Txt w={850} size={15.5}>Continue with Google</Txt>
          </Btn>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 }}>
          <View style={{ flex: 1, height: 1, backgroundColor: t.line }} />
          <Txt w={800} size={12} color={t.muted}>or</Txt>
          <View style={{ flex: 1, height: 1, backgroundColor: t.line }} />
        </View>
        <ObInput label="Email" value={O.email || ""} onChange={(v) => patchOb({ email: v, err: "" })} placeholder="you@example.com" autoComplete="email" keyboardType="email-address" editable={!busy} />
        <ObInput label="Password" value={O.pw || ""} onChange={(v) => patchOb({ pw: v, err: "" })} placeholder={up ? "At least 8 characters" : "Your password"} secure autoComplete={up ? "new-password" : "password"} editable={!busy} />
        {!up ? (
          <Btn onPress={() => obClick("remember")} disabled={busy} accessibilityRole="checkbox" accessibilityState={{ checked: !!O.remember }} style={{ flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "flex-start", paddingVertical: 2 }}>
            <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: O.remember ? t.gc : t.line, backgroundColor: O.remember ? t.gc : t.surface, alignItems: "center", justifyContent: "center" }}>
              {O.remember ? <Icon name="check" size={14} color="#fff" /> : null}
            </View>
            <Txt w={750} size={14}>Remember me</Txt>
          </Btn>
        ) : null}
        {O.err ? <Txt w={700} size={13} color={t.bad || "#C23B3B"}>{O.err}</Txt> : null}
        {main(up ? "Create account" : "Log in", () => obClick("auth", "email"), false, O.busy === "signup" || O.busy === "login")}
        {up ? (
          <Txt w={650} size={12} color={t.muted} center style={{ marginTop: 2 }}>By continuing you agree to the Terms and Privacy Policy.</Txt>
        ) : (
          <Btn onPress={() => obClick("noop")} disabled={busy} style={{ alignItems: "center", marginTop: 2, flexDirection: "row", justifyContent: "center", gap: 6 }}>
            {O.busy === "reset" ? <ActivityIndicator color={t.gc} /> : null}
            <Txt w={850} size={12} color={t.gc}>{O.busy === "reset" ? "Sending reset email…" : "Forgot password?"}</Txt>
          </Btn>
        )}
        <Txt w={650} size={12} color={t.muted} center style={{ opacity: 0.7 }}>Your account saves progress to the cloud.</Txt>
      </>
    );
  } else if (O.step === "setup1") {
    body = (
      <>
        {setupBack}
        {dots}
        <Txt d w={900} size={30} caps style={{ marginTop: 6 }}>What should we call you?</Txt>
        <Txt w={650} size={15} color={t.muted}>Your player name shows on your card and to friends.</Txt>
        <ObInput big value={O.name} onChange={(v) => patchOb({ name: v.slice(0, 16) })} placeholder="Player name" autoComplete="nickname" />
        <Txt w={900} size={12} caps ls={1} color={t.muted} style={{ marginTop: 10 }}>Pick your colour</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {CLAN_COLS.map((c) => (
            <Btn key={c} onPress={() => obClick("col", c)} accessibilityLabel={`Colour ${c}`} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c, alignItems: "center", justifyContent: "center" }}>
              {O.color === c ? <Icon name="check" size={18} color="#fff" /> : null}
            </Btn>
          ))}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8, padding: 12, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: O.color, alignItems: "center", justifyContent: "center" }}>
            <Txt w={900} size={20} color="#fff">{esc((O.name || "?")[0].toUpperCase())}</Txt>
          </View>
          <Txt w={700} size={12.5} color={t.muted} style={{ flex: 1 }}>Your colour for your avatar and your slice of a clan ring.</Txt>
        </View>
        {main("Next", () => obClick("next"))}
      </>
    );
  } else if (O.step === "setup2") {
    body = (
      <>
        {back}
        {dots}
        <Txt d w={900} size={30} caps style={{ marginTop: 6 }}>About you</Txt>
        <Txt w={650} size={15} color={t.muted}>Used for your strength score, which compares your lifts with your bodyweight. Never shown to anyone.</Txt>
        <Txt w={900} size={12} caps ls={1} color={t.muted} style={{ marginTop: 10 }}>Strength targets</Txt>
        <View style={{ flexDirection: "row", gap: 4, padding: 4, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line }}>
          {[["male", "Male"], ["female", "Female"]].map(([v, lab]) => (
            <Btn key={v} onPress={() => obClick("sex", v)} style={{ flex: 1, height: 44, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: O.sex === v ? t.ink : "transparent" }}>
              <Txt w={850} color={O.sex === v ? t.bg : t.muted}>{lab}</Txt>
            </Btn>
          ))}
        </View>
        <ObInput big label={`Bodyweight (kg)`} value={O.bw} onChange={(v) => patchOb({ bw: v })} placeholder="e.g. 80" keyboardType="decimal-pad" />
        {main("Next", () => obClick("next"))}
        {main("Skip for now", () => obClick("skip"), true)}
      </>
    );
  } else if (O.step === "setup3") {
    body = (
      <>
        {back}
        {dots}
        <Txt d w={900} size={30} caps style={{ marginTop: 6 }}>How often will you train?</Txt>
        <Txt w={650} size={15} color={t.muted}>Gym sessions a week. This fills your weekly ring and your slice of a clan ring. Pick something you can keep up.</Txt>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, marginTop: 24 }}>
          <Btn onPress={() => obClick("goal", "-1")} accessibilityLabel="Fewer" style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 1.5, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
            <Txt w={800} size={28}>−</Txt>
          </Btn>
          <Txt d w={900} size={76} style={{ minWidth: 70, textAlign: "center" }}>{O.goal}</Txt>
          <Btn onPress={() => obClick("goal", "1")} accessibilityLabel="More" style={{ width: 58, height: 58, borderRadius: 29, borderWidth: 1.5, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
            <Txt w={800} size={28}>+</Txt>
          </Btn>
        </View>
        <Txt w={650} size={15} color={t.muted} center>{`session${O.goal === 1 ? "" : "s"} a week`}</Txt>
        {main("Next", () => obClick("next"))}
      </>
    );
  } else if (O.step === "setup4") {
    const n = O.hab.length + (O.custom || []).length;
    body = (
      <>
        {back}
        {dots}
        <Txt d w={900} size={30} caps style={{ marginTop: 6 }}>Pick a few habits</Txt>
        <Txt w={650} size={15} color={t.muted}>Start small: 2 to 4 is plenty. You can change them any time.</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
          {OB_HAB.map(([name, icn], i) => {
            const on = O.hab.includes(i);
            return (
              <Btn key={i} onPress={() => obClick("hab", String(i))} style={{ width: "48%", minHeight: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: on ? t.hc : t.line, backgroundColor: on ? mix(t.hc, 14, t.surface) : t.surface }}>
                <Icon name={icn} size={18} color={t.hc} />
                <Txt w={800} size={13.5} style={{ flex: 1 }}>{name}</Txt>
              </Btn>
            );
          })}
          {(O.custom || []).map((name: string, i: number) => (
            <Btn key={`c${i}`} onPress={() => obClick("cust-del", String(i))} accessibilityLabel={`Remove ${name}`} style={{ width: "48%", minHeight: 56, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1.5, borderColor: t.hc, backgroundColor: mix(t.hc, 14, t.surface) }}>
              <Icon name="sparkles" size={18} color={t.hc} />
              <Txt w={800} size={13.5} style={{ flex: 1 }}>{esc(name)}</Txt>
              <Icon name="x" size={16} color={t.hc} />
            </Btn>
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
          <ObInput value={O.customDraft || ""} onChange={(v) => patchOb({ customDraft: v.slice(0, 40) })} placeholder="Add your own habit" style={{ flex: 1 }} />
          <Btn onPress={() => obClick("cust-add")} accessibilityLabel="Add habit" style={{ width: 50, height: 50, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, alignItems: "center", justifyContent: "center" }}>
            <Icon name="plus" size={20} color={t.ink} />
          </Btn>
        </View>
        {main(n ? `Add ${n} habit${n === 1 ? "" : "s"}` : "Skip habits for now", () => obClick("next"))}
      </>
    );
  } else if (O.step === "done") {
    body = (
      <>
        {back}
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingTop: 20 }}>
          <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: O.color, alignItems: "center", justifyContent: "center" }}>
            <Txt w={900} size={52} color="#fff">{esc((O.name || "P")[0].toUpperCase())}</Txt>
          </View>
          <Txt d w={900} size={30} caps center>{`You're in${O.name ? ", " + esc(O.name) : ""}!`}</Txt>
          <Txt w={650} size={15} color={t.muted} center>Everything you do earns XP and levels you up. Habits and gym sessions both count.</Txt>
        </View>
        <View style={{ gap: 10, marginTop: 8 }}>
          {main("Show me around", () => obClick("finish", "tour"))}
          {main("Skip the tour", () => obClick("finish"), true)}
        </View>
      </>
    );
  }

  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 300, backgroundColor: t.bg, backgroundImage: `radial-gradient(120% 70% at 50% 0%, ${mix(t.gc, 22, "transparent")}, transparent 60%)` }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        <KbScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, paddingTop: ins.top + 18, paddingBottom: ins.bottom + 24, paddingHorizontal: 20, gap: 10, maxWidth: 440, width: "100%", alignSelf: "center" }}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="on-drag"
        >
          {body}
        </KbScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Write onboarding draft fields without relying on mutating a possibly-frozen S.ob object. */
function patchOb(patch: Record<string, any>) {
  if (!S.ob) return;
  const hadErr = !!S.ob.err;
  S.ob = { ...S.ob, ...patch };
  if (hadErr && patch.err === "") render();
}

function ObInput({ label, value, onChange, placeholder, big, secure, keyboardType, style, autoComplete, editable = true }: any) {
  const t = useT();
  // Local state so typing works without a full Shell re-render on every keystroke.
  // (A controlled TextInput bound to S.ob without render() appears frozen.)
  const [text, setText] = useState(value ?? "");
  useEffect(() => {
    setText(value ?? "");
  }, [value]);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Txt w={900} size={12} caps ls={1} color={t.muted}>{label}</Txt> : null}
      <TextInput
        value={text}
        onChangeText={(v) => {
          setText(v);
          onChange(v);
        }}
        placeholder={placeholder}
        placeholderTextColor={t.faint}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
        autoCorrect={keyboardType === "email-address" || secure ? false : true}
        editable={editable}
        onFocus={() => revealFocusedInput()}
        style={{
          height: big ? 58 : 50,
          paddingHorizontal: 14,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor: t.line,
          backgroundColor: t.surface,
          color: t.ink,
          fontSize: big ? 22 : 16,
          fontWeight: big ? "900" : "700",
        }}
      />
    </View>
  );
}

/* ---------- Tour overlay ---------- */
function TourOverlay() {
  useApp();
  const t = useT();
  const { width: winW, height: winH } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const T = S.tour;
  const root = useRef<any>(null);
  const [, bump] = useState(0);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });
  const [box, setBox] = useState({ w: winW, h: winH });
  const width = box.w || winW;
  const height = box.h || winH;
  useEffect(() => onTourAnchor(() => {
    bump((n) => n + 1);
    root.current?.measureInWindow?.((x: number, y: number) => setOrigin({ x, y }));
  }), []);
  useEffect(() => {
    root.current?.measureInWindow?.((x: number, y: number) => setOrigin({ x, y }));
  }, [T && T.i, width, height]);
  const sel = T ? T.L[T.i][0] : "";
  const r = T ? tourAnchors[sel] : undefined;
  useEffect(() => {
    if (!T) return;
    const id = setTimeout(() => {
      const cur = tourAnchors[T.L[T.i][0]];
      if (cur) scrollTourRect(cur);
    }, 140);
    return () => clearTimeout(id);
  }, [T && T.name, T && T.i]);
  if (!T) return null;
  const [, title, desc] = T.L[T.i];
  const hole = r
    ? {
        left: r.left - origin.x,
        top: r.top - origin.y,
        width: r.width,
        height: r.height,
        radius: Math.min(r.radius || 0, r.width / 2, r.height / 2),
      }
    : null;
  const tipTop = hole ? (hole.top + hole.height + 200 < height ? hole.top + hole.height + 12 : Math.max(12, hole.top - 190)) : height * 0.55;
  const last = T.i === T.L.length - 1;

  return (
    <View
      ref={root}
      collapsable={false}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        if (w > 1 && h > 1) setBox({ w, h });
        root.current?.measureInWindow?.((x: number, y: number) => setOrigin({ x, y }));
      }}
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: -Math.max(ins.bottom, 24), zIndex: 290 }}
      pointerEvents="auto"
    >
      {hole ? (
        <Svg pointerEvents="none" width={width + 2} height={height + 2} style={{ position: "absolute", left: 0, top: 0 }}>
          <Defs>
            <Mask id="tourHole" maskUnits="userSpaceOnUse" x={0} y={0} width={width + 2} height={height + 2}>
              <Rect x={0} y={0} width={width + 2} height={height + 2} fill="#fff" />
              <Rect x={hole.left} y={hole.top} width={hole.width} height={hole.height} rx={hole.radius} ry={hole.radius} fill="#000" />
            </Mask>
          </Defs>
          <Rect x={0} y={0} width={width + 2} height={height + 2} fill="rgba(0,0,0,0.72)" mask="url(#tourHole)" />
        </Svg>
      ) : (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: width + 2, height: height + 2, backgroundColor: "rgba(0,0,0,.72)" }} />
      )}
      <View style={{ position: "absolute", left: 16, right: 16, top: tipTop, maxWidth: 420, alignSelf: "center", padding: 14, borderRadius: 18, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, boxShadow: "0px 14px 40px rgba(0,0,0,.5)", gap: 4 }}>
        <Txt w={900} size={11} caps ls={1} color={t.gc}>{`${T.i + 1} of ${T.L.length}`}</Txt>
        <Txt d w={900} size={20} caps>{title}</Txt>
        <Txt w={650} size={14} color={t.muted} style={{ lineHeight: 20 }}>{desc}</Txt>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {T.i > 0 ? (
              <Btn onPress={() => tourAdvance("back")} accessibilityLabel="Back" style={{ height: 40, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, flexDirection: "row", alignItems: "center", gap: 2 }}>
                <Icon name="chevron-left" size={18} color={t.ink} />
                <Txt w={800} color={t.ink}>Back</Txt>
              </Btn>
            ) : null}
            <Btn onPress={() => tourAdvance("skip")} style={{ padding: 8 }}>
              <Txt w={800} color={t.muted}>{last ? "" : "Skip"}</Txt>
            </Btn>
          </View>
          <Btn onPress={() => tourAdvance("next")} style={{ height: 40, paddingHorizontal: 18, borderRadius: 12, backgroundColor: t.gc, alignItems: "center", justifyContent: "center" }}>
            <Txt w={900} color="#fff">{last ? "Got it" : "Next"}</Txt>
          </Btn>
        </View>
      </View>
    </View>
  );
}

/** Register HOME-B: h- handler + overlays (preview bar, onboarding, tour). */
export function registerMeta() {
  registerHandler("h-", (a, b) => homeAction(a, b));
  registerOverlay("pvBar", PvBar, 60);
  registerOverlay("ob", ObOverlay, 300);
  registerOverlay("tour", TourOverlay, 290);
  registerModalCheck(() => !!S.ob || !!S.tour);
  registerBack(() => {
    if (S.ob) {
      obClick("back");
      return true;
    }
    if (S.tour) {
      tourAdvance(S.tour.i > 0 ? "back" : "skip");
      return true;
    }
    if (S.previewSkin) {
      homeAction("h-pv-exit", { dataset: {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0 }) });
      return true;
    }
    return false;
  });
  /* Boot onboarding check (prototype setTimeout obChk). */
  setTimeout(obChk, 1400);
}
