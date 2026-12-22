import React, { useEffect } from "react";
import { View, KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, Pressable, type StyleProp, type ViewStyle } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { S } from "../core/state";
import { today, DAYS, MONTHS } from "../core/dates";
import { toastState } from "../core/toast";
import { dispatch, makeBtn } from "../core/actions";
import { reduceFX } from "../core/settings";
import { useT } from "../theme/theme";
import { Btn } from "./Btn";
import { Icon } from "./Icon";
import { Txt } from "./Txt";
import { IconBtn } from "./kit";

/**
 * .scrim + .sheet — bottom sheet. Tapping the backdrop dispatches `bgAction` ("close-bg" by default),
 * exactly like the prototype's `<div class="scrim" data-a="close-bg">`.
 * `top` = the picker variant that hangs from the top (n-findwrap).
 */
export function Sheet({ children, bgAction = "close-bg", c, style, top, scroll = true }: { children?: React.ReactNode; bgAction?: string; c?: string; style?: StyleProp<ViewStyle>; top?: boolean; scroll?: boolean }) {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const rm = reduceFX();
  const body = (
    <View style={{ gap: 16 }}>{children}</View>
  );
  return (
    <Animated.View entering={rm ? undefined : FadeIn.duration(160)} exiting={rm ? undefined : FadeOut.duration(140)} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 35 }}>
      <Pressable accessibilityLabel="Close" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.scrim }} onPress={() => dispatch(bgAction, makeBtn({ a: bgAction }))} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: top ? "flex-start" : "flex-end", paddingTop: ins.top }} pointerEvents="box-none">
        <Animated.View
          entering={rm ? undefined : (top ? FadeInDown : SlideInDown).duration(240)}
          exiting={rm ? undefined : (top ? FadeOut : SlideOutDown).duration(180)}
          style={[
            { backgroundColor: t.surface, maxHeight: height * 0.92 - (top ? 0 : ins.top * 0), borderTopLeftRadius: 20, borderTopRightRadius: 20, overflow: "hidden" },
            top ? { borderRadius: 0, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 } : null,
            style,
          ]}
        >
          {scroll ? (
            <ScrollView keyboardShouldPersistTaps="handled" bounces={false} contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 20 + (top ? 0 : ins.bottom) }}>
              {body}
            </ScrollView>
          ) : (
            <View style={{ paddingTop: 20, paddingHorizontal: 16, paddingBottom: 20 + (top ? 0 : ins.bottom), flexShrink: 1 }}>{body}</View>
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

/** .sheet-head — h2 title + close button (data-a="close" unless overridden) */
export function SheetHead({ title, closeA = "close", right, children }: { title?: string; closeA?: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}>
        {title ? <Txt d w={800} size={22}>{title}</Txt> : null}
        {children}
      </View>
      {right}
      <IconBtn icon="x" a={closeA} label="Close" />
    </View>
  );
}

/** .sheet-actions — left items, then `.right` group pushed to the end */
export function SheetActions({ left, right }: { left?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", gap: 8, justifyContent: "space-between", flexWrap: "wrap", paddingTop: 4 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>{left}</View>
      <View style={{ flexDirection: "row", gap: 8, marginLeft: "auto" }}>{right}</View>
    </View>
  );
}

/** Masthead font size: clamp(52px, 16.6vw, 76px) */
export function useMastSize() {
  const { width } = useWindowDimensions();
  return Math.max(52, Math.min(76, width * 0.166));
}

/**
 * The prototype's bigHead(): giant uppercase title, date line under it, back button top-left,
 * other actions top-right. `back` = action for the back button (omit for none).
 */
export function BigHead({ title, accentWord, back, backD, actions, raw }: { title: string; accentWord?: string; back?: string; backD?: Record<string, any>; actions?: React.ReactNode; raw?: boolean }) {
  const t = useT();
  const fs = useMastSize();
  const d = today();
  const showBar = !raw && (back || actions);
  const parts = accentWord && title.includes(accentWord) ? title.split(accentWord) : null;
  return (
    <View>
      {showBar ? (
        <View style={{ height: 34, marginBottom: 14, flexDirection: "row", alignItems: "center" }}>
          {back ? <IconBtn icon="chevron-left" a={back} d={backD} label="Back" /> : null}
          <View style={{ marginLeft: "auto", flexDirection: "row", gap: 8, alignItems: "center" }}>{actions}</View>
        </View>
      ) : null}
      <Txt d w={900} size={fs} lh={fs * 0.86} center caps ls={-0.005 * fs} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.4} style={{ color: t.ink }}>
        {parts ? (
          <>
            {parts[0]}
            <Txt d w={900} size={fs} color={t.accent}>{accentWord}</Txt>
            {parts[1]}
          </>
        ) : (
          title
        )}
      </Txt>
      <Txt w={800} size={12} caps ls={3.6} center color={t.muted} numberOfLines={1} style={{ marginTop: 12 }}>
        {`${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`}
      </Txt>
    </View>
  );
}

/** .subhead — back button, 26px uppercase title, optional right slot */
export function SubHead({ title, back = "screen", backV, backD, right }: { title: string; back?: string; backV?: string; backD?: Record<string, any>; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <IconBtn icon="chevron-left" a={back} v={backV} d={backD} label="Back" />
      <Txt d w={800} size={26} caps ls={0.4} lh={27} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ flex: 1 }}>
        {title}
      </Txt>
      {right || <View style={{ width: 0 }} />}
    </View>
  );
}

/** .homefab — floating round Home button shown outside the Home section */
export function HomeFab() {
  const t = useT();
  const ins = useSafeAreaInsets();
  if (S.section === "home") return null;
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={{ position: "absolute", right: 16, bottom: 18 + ins.bottom, zIndex: 15 }}>
      <Btn a="section" v="home" scale={0.94} accessibilityLabel="Home" style={{ width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", backgroundColor: "#2C2C2A", boxShadow: `0px 8px 24px rgba(0,0,0,.28), 0px 0px 0px 3px ${t.bg}` }}>
        <Icon name="house" size={26} color="#fff" />
      </Btn>
    </Animated.View>
  );
}

/** #toast — message pill with optional Undo */
export function ToastHost() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const ts = toastState;
  if (!ts) return null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 16, bottom: 90 + ins.bottom, alignItems: "center", zIndex: 30 }}>
      <Animated.View key={ts.id} entering={FadeInDown.duration(200)} exiting={FadeOut.duration(150)} accessibilityRole="alert" style={{ backgroundColor: t.ink, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, flexDirection: "row", gap: 14, alignItems: "center", boxShadow: "0px 3px 0px rgba(0,0,0,.25)" }}>
        <Txt size={14} color={t.bg} style={{ flexShrink: 1 }}>{ts.msg}</Txt>
        {ts.undo ? (
          <Btn a="undo" hitSlop={10}>
            <Txt w={700} size={14} color={t.accent} style={{ filter: "brightness(1.3)" } as any}>Undo</Txt>
          </Btn>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** body background: theme colour + its gradient blobs */
export function SkinBackground() {
  const t = useT();
  return <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, backgroundColor: t.bg, backgroundImage: t.bgImage || undefined }} />;
}

/** Run once on mount (componentDidMount-style), for screens that kick off timers like the prototype's setTimeout after render. */
export function useMount(fn: () => void | (() => void)) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fn, []);
}
