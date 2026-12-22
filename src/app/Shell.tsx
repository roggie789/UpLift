import React, { useEffect, useLayoutEffect } from "react";
import { View, StyleSheet, BackHandler, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { S, G, render, useApp } from "../core/state";
import { act } from "../core/actions";
import { buzz } from "../core/haptics";
import { getTheme } from "../theme/theme";
import { EASE } from "../ui/anim";
import { FxLayer } from "../ui/FxLayer";
import { HomeFab, ToastHost, SkinBackground } from "../ui/chrome";
import { PageCtx, swipeBlock } from "./Page";
import { overlays, renderHooks, backHandlers, modalChecks } from "./registry";
import { homeTiles, homeAvail, saveHomeEdit } from "../logic/home";
import { HabitsSection } from "../screens/habits/HabitsSection";
import { HomeSection } from "../screens/home/HomeSection";
import { HistPage, RingHistPage } from "../screens/home/HistPage";
import { TodoPage } from "../screens/home/TodoPage";
import { ShopPage } from "../screens/meta/ShopPage";
import { FriendsPage } from "../screens/meta/FriendsPage";
import { GuidePage } from "../screens/meta/GuidePage";
import { RankPage } from "../screens/meta/RankPage";
import { JournalPage } from "../screens/meta/JournalPage";
import { GymSection } from "../screens/gym/GymSection";
import { HabitSheets } from "../sheets/HabitSheets";
import { SkillSheet } from "../sheets/SkillSheet";
import { GymSheet } from "../sheets/GymSheet";

const SECTIONS: Record<string, React.ComponentType> = {
  home: HomeSection,
  habits: HabitsSection,
  gym: GymSection,
  shop: ShopPage,
  friends: FriendsPage,
  guide: GuidePage,
  rank: RankPage,
  rankhist: RankPage,
  hist: HistPage,
  rhist: RingHistPage,
  todo: TodoPage,
  journal: JournalPage,
};

/** Is any sheet/modal up? (prototype: document.querySelector(".scrim")) */
export function anyModal() {
  return !!(S.editing || S.xpOpen || S.skillSheet || S.gymSheet || S.trSheet || modalChecks.some((f) => f()));
}

function navKey() {
  return [S.section, S.screen, S.view, G() && G().screen, !!(G() && G().active), S.treeOpen, (S.path || []).join("/")].join("|");
}

/* ===== Swipe pages: Habits ← Home → Gym (prototype swPages / swOK / swEnd) ===== */
function swPages(): string[] {
  const t = homeTiles(homeAvail());
  return [t.includes("habits") ? "habits" : null, "home", t.includes("gym") ? "gym" : null].filter(Boolean) as string[];
}
function swOK() {
  if (S.homeEdit || anyModal() || S.gDone) return false;
  if (S.section === "home") return true;
  if (S.section === "habits") return !S.screen || S.screen === "main";
  if (S.section === "gym") return G().screen === "home" && !G().active;
  return false;
}

function commitSwipe(sec: string) {
  if (S.section === "home" && S.homeEdit) saveHomeEdit(true);
  S.section = sec;
  S.homeAnim = false;
  S.spEnter = false;
  S.craftOpen = null;
  if (sec === "gym") G().screen = "home";
  if (sec === "home") {
    S.treeOpen = null;
    S.path = [];
    S.trScreen = null;
  }
  render();
  buzz(8);
}

const SW_MS = 320;
const SW_EASE = EASE.bz(0.22, 0.8, 0.25, 1);

function Pager({ pages, idx, ok, nk }: { pages: string[]; idx: number; ok: boolean; nk: string }) {
  const { width: W } = useWindowDimensions();
  const x = useSharedValue(-idx * W);
  const canSwipe = useSharedValue(ok);
  const hasL = useSharedValue(idx > 0);
  const hasR = useSharedValue(idx < pages.length - 1);
  const base = useSharedValue(-idx * W);

  useLayoutEffect(() => {
    canSwipe.value = ok;
    hasL.value = idx > 0;
    hasR.value = idx < pages.length - 1;
    base.value = -idx * W;
    x.value = -idx * W;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok, idx, W, pages.length]);

  /* Horizontal-only pager: activate after clear sideways move; fail on vertical so Page ScrollView can scroll. */
  const pan = Gesture.Pan()
    .activeOffsetX([-28, 28])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      if (!canSwipe.value || swipeBlock.value) return;
      const dx = e.translationX;
      const nb = dx < 0 ? hasR.value : hasL.value;
      x.value = base.value + (nb ? dx : dx * 0.22);
    })
    .onEnd((e) => {
      if (!canSwipe.value || swipeBlock.value) {
        x.value = withTiming(base.value, { duration: SW_MS, easing: SW_EASE });
        return;
      }
      const dx = x.value - base.value;
      const right = dx < 0;
      const nb = right ? hasR.value : hasL.value;
      const v = e.velocityX / 1000;
      const go = nb && (Math.abs(dx) > W * 0.28 || (Math.abs(v) > 0.45 && Math.sign(v) === Math.sign(dx)));
      const target = go ? base.value + (right ? -W : W) : base.value;
      const to = go ? (right ? 1 : -1) : 0;
      x.value = withTiming(target, { duration: SW_MS, easing: SW_EASE }, (fin) => {
        if (fin && go) runOnJS(onCommit)(to);
      });
    });

  function onCommit(step: number) {
    const sec = pages[idx + step];
    if (sec) commitSwipe(sec);
  }

  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1, overflow: "hidden" }}>
        <Animated.View style={[{ flex: 1 }, st]}>
          {pages.map((sec, i) => {
            const me = i === idx;
            const show = me || (ok && Math.abs(i - idx) === 1);
            const C = SECTIONS[sec];
            return (
              <View key={sec} pointerEvents={me ? "auto" : "none"} style={{ position: "absolute", top: 0, bottom: 0, left: i * W, width: W }}>
                {show && C ? (
                  <PageCtx.Provider value={{ ghost: !me, navKey: me ? nk : sec, active: me }}>
                    <C />
                  </PageCtx.Provider>
                ) : null}
              </View>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function onBack() {
  for (const f of backHandlers) if (f()) return true;
  if (anyModal()) {
    act("close");
    return true;
  }
  if (S.section === "habits" && S.screen && S.screen !== "main") {
    act("screen", { v: S.screen === "settings" ? "main" : "settings" });
    return true;
  }
  if (S.section === "gym" && G().screen !== "home" && !G().active) {
    G().screen = "home";
    render();
    return true;
  }
  if (S.section !== "home") {
    act("section", { v: "home" });
    return true;
  }
  return false;
}

export function Shell() {
  const ver = useApp();
  const t = getTheme();
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", onBack);
    return () => sub.remove();
  }, []);
  useEffect(() => {
    for (const f of renderHooks) {
      try {
        f();
      } catch (e) {
        console.warn("render hook failed", e);
      }
    }
  }, [ver]);

  if (!SECTIONS[S.section]) S.section = "home";
  const pages = swPages();
  const idx = pages.indexOf(S.section);
  const nk = navKey();
  const ok = swOK();
  const Single = SECTIONS[S.section];

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style={t.dark ? "light" : "dark"} />
      <SkinBackground />
      {idx >= 0 ? (
        <Pager pages={pages} idx={idx} ok={ok} nk={nk} />
      ) : (
        <PageCtx.Provider value={{ ghost: false, navKey: nk, active: true }}>
          <Single />
        </PageCtx.Provider>
      )}
      <HomeFab />
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 35 }]}>
        <HabitSheets />
        <SkillSheet />
        <GymSheet />
      </View>
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
        {overlays.map(({ key, C }) => (
          <C key={key} />
        ))}
      </View>
      <ToastHost />
      <FxLayer />
    </View>
  );
}
