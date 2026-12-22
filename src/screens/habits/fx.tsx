/* Habit effects: celebrate, playDayWin, habitWin, flashHabit, scrollGrids. */
import React from "react";
import { Dimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { S, render } from "../../core/state";
import { reduceFX } from "../../core/settings";
import { coinTxt } from "../../core/util";
import { buzz } from "../../core/haptics";
import { burstAt, radialBurst, waveAt, pillAt, floatAt, addFx, type Rect } from "../../core/fx";
import { T } from "../../theme/theme";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { PrimaryBtn } from "../../ui/kit";
import { registerOverlay } from "../../app/registry";

/* Cross-domain (HOME-A). Fallbacks until that port exports these. */
import * as Home from "../../logic/home";
const HAB_XP_CAP: number = (Home as any).HAB_XP_CAP ?? 5;
const GRIT: any = (Home as any).GRIT ?? { tick: 2 };

/* ---------- scrollGrids: horizontal Total grids scroll to the end ---------- */
type GridScroll = { scrollToEnd: (o?: { animated?: boolean }) => void };
const grids = new Set<GridScroll>();

export function registerGridScroll(ref: GridScroll | null) {
  if (!ref) return () => {};
  grids.add(ref);
  return () => {
    grids.delete(ref);
  };
}

export function scrollGrids() {
  requestAnimationFrame(() => {
    grids.forEach((g) => {
      try {
        g.scrollToEnd({ animated: false });
      } catch {}
    });
  });
}

/* ---------- habitWin: tick reward in the habit's colour ---------- */
export function habitWin(_b: { getBoundingClientRect: () => Rect }, xp: number, color?: string) {
  const c = color || "#2F9E6B";
  const win = Dimensions.get("window");
  const cx = win.width / 2,
    cy = win.height / 2;
  const r = { left: cx, top: cy, width: 0, height: 0 };
  waveAt(r, c);
  const gold = T().goldB || "#E0AE2E";
  const title = xp === 0 ? "Done" : `+${xp} XP`;
  const sub = xp === 0 ? `Daily XP max (${HAB_XP_CAP})` : `+${coinTxt(GRIT.tick)}`;
  pillAt(cx, cy, c, title, sub);
  setTimeout(() => burstAt({ left: cx, top: cy, width: 0, height: 0 }, [c, c, "#FFFFFF", gold], 34, 1.4), 90);
  buzz(15);
}

/** After render: float XP near the check that was just ticked (S.pop path when reduceFX). */
export function popHabitFx(_b: { getBoundingClientRect: () => Rect }, pop: { xp: number }) {
  const win = Dimensions.get("window");
  const text = pop.xp === 0 ? `Daily habit XP max (${HAB_XP_CAP})` : `+${pop.xp} XP · +${coinTxt(GRIT.tick)}`;
  floatAt({ left: win.width / 2 - 40, top: win.height / 2, width: 0, height: 0 }, text);
}

/* ---------- playDayWin: green confetti from the trophy marker ---------- */
export function playDayWin(anchor?: Rect | null) {
  S.dayWinAnim = false;
  if (reduceFX()) return;
  const win = Dimensions.get("window");
  const r = anchor || { left: win.width / 2, top: 180, width: 0, height: 0 };
  const ox = r.left + r.width / 2;
  const oy = r.top + r.height / 2;
  radialBurst({
    x: ox,
    y: oy,
    n: 90,
    cols: ["#8FE3B8", "#2F9E6B", "#1D6B47", "#FFFFFF", "#4CC38A"],
    vMin: 2,
    vRand: 7,
    lift: 3,
    rMin: 2,
    rRand: 3,
    g: 0.22,
    kx: 0.97,
    ky: 1,
    life: 70,
  });
  setTimeout(() => {
    if (S.dayWinAnim === false) render();
  }, 1400);
}

/* ---------- mastery celebration overlay ---------- */
export function celebrate(h: any, again?: boolean) {
  S.cel = { h, again: !!again };
  render();
}

export function CelOverlay() {
  const cel = S.cel;
  if (!cel) return null;
  const { h, again } = cel;
  const t = T();
  const rm = reduceFX();

  React.useEffect(() => {
    if (rm || !cel) return;
    const win = Dimensions.get("window");
    const cols = ["#F9E08B", "#FFFFFF", "#E0AE2E", "#B8860B", h.color, t.accent || "#D85A30"];
    radialBurst({
      x: win.width / 2,
      y: win.height * 0.42,
      n: 220,
      cols,
      vMin: 4,
      vRand: 12,
      lift: 6,
      rMin: 3,
      rRand: 5,
      g: 0.28,
      kx: 0.985,
      ky: 0.985,
      vr: 0,
      vrRand: 0.3,
      life: 260,
      delayRand: 40,
    });
  }, [cel, h.color, rm, t.accent]);

  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 40, backgroundColor: "rgba(20,20,19,.86)", alignItems: "center", justifyContent: "center", paddingHorizontal: 16 }}>
      <Animated.View entering={rm ? undefined : FadeIn.duration(200)} style={{ alignItems: "center", gap: 14, maxWidth: 420 }}>
        <Animated.View
          entering={rm ? undefined : ZoomIn.duration(900).springify().damping(12)}
          style={{
            width: 96,
            height: 96,
            borderRadius: 26,
            alignItems: "center",
            justifyContent: "center",
            backgroundImage: "linear-gradient(140deg, #FBE08A, #E0AE2E 55%, #B8860B)",
            boxShadow: "0px 0px 0px 8px rgba(224,174,46,.3), 0px 0px 60px #E0AE2E",
          }}
        >
          <Icon name={h.icon} size={48} color="#fff" />
        </Animated.View>
        <Animated.View entering={rm ? undefined : FadeInDown.delay(350).duration(500)}>
          <Txt w={700} size={12} caps ls={2.4} color="rgba(244,242,237,.7)" center>
            {again ? "Mastery regained" : `${S.settings.days} check-ins`}
          </Txt>
        </Animated.View>
        <Animated.View entering={rm ? undefined : ZoomIn.delay(450).duration(700)}>
          <Txt d w={900} size={56} caps center style={{ color: "#F2C14E", textShadowColor: "#E0AE2E", textShadowRadius: 30, textShadowOffset: { width: 0, height: 4 } }}>
            MASTERED
          </Txt>
        </Animated.View>
        <Animated.View entering={rm ? undefined : FadeInDown.delay(800).duration(500)}>
          <Txt w={650} size={18} color="#F4F2ED" center>
            {h.name}
          </Txt>
        </Animated.View>
        <Animated.View entering={rm ? undefined : FadeInDown.delay(950).duration(500)}>
          <Txt size={15} color="rgba(244,242,237,.75)" center>
            {again
              ? `You pulled it back. Keep the bar above ${S.settings.floor} to hold on to it.`
              : "This one's automatic now. It moves to a single line, so keep ticking it to hold your mastery."}
          </Txt>
        </Animated.View>
        <Animated.View entering={rm ? undefined : FadeInDown.delay(1150).duration(500)}>
          <PrimaryBtn a="cel-close" label="Keep it going" color="#E0AE2E" style={{ height: 46, paddingHorizontal: 22 }} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** flashHabit: scroll the new habit into view and pulse the card. */
export function flashHabit() {
  const id = S.flash;
  S.flash = null;
  if (!id) return;
  S.flashAnim = id;
  render();
  setTimeout(() => {
    if (S.flashAnim === id) {
      S.flashAnim = null;
      render();
    }
  }, 1800);
}

let celRegistered = false;
export function ensureCelOverlay() {
  if (celRegistered) return;
  celRegistered = true;
  registerOverlay("cel", CelOverlay, 40);
}

/** Custom one-shot overlay helper kept for callers that need addFx directly. */
export function habitCustomFx(renderNode: (remove: () => void) => any, ms: number) {
  return addFx({ kind: "custom", render: renderNode }, ms);
}
