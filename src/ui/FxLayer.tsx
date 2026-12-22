import React, { useEffect, useReducer, useRef, useState } from "react";
import { View, StyleSheet, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";
import { Canvas, Picture, Skia, createPicture, PaintStyle } from "@shopify/react-native-skia";
import { fxStore, subscribeFx, type Batch, type FxNode } from "../core/fx";
import { useT } from "../theme/theme";
import { Txt } from "./Txt";
import { EASE, kf, useProgress } from "./anim";

const FRAME = 1000 / 60;
const WOB_D = 0.15;

/* ---------- Skia particle canvas ---------- */

function Particles() {
  const { width, height } = useWindowDimensions();
  const batches = useSharedValue<Batch[]>([]);
  const clock = useSharedValue(Date.now());
  const frame = useFrameCallback(() => {
    clock.value = Date.now();
  }, false);
  const prune = useRef<any>(null);

  useEffect(() => {
    const sync = () => {
      const now = Date.now();
      const live = fxStore.batches.filter((b) => now - b.t0 < b.life + 50 && !(b.fadeAt && now - b.fadeAt > 520));
      if (live.length !== fxStore.batches.length) fxStore.batches = live;
      batches.value = live;
      frame.setActive(live.length > 0);
      clearTimeout(prune.current);
      if (live.length) {
        const end = Math.max(...live.map((b) => b.t0 + b.life + 60));
        prune.current = setTimeout(sync, Math.max(16, end - now));
      }
    };
    const un = subscribeFx(sync);
    sync();
    return () => {
      un();
      clearTimeout(prune.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const picture = useDerivedValue(() => {
    const now = clock.value;
    const list = batches.value;
    return createPicture(
      (canvas) => {
        const paint = Skia.Paint();
        paint.setStyle(PaintStyle.Fill);
        paint.setAntiAlias(true);
        for (let bi = 0; bi < list.length; bi++) {
          const b = list[bi];
          const F = (now - b.t0) / FRAME;
          if (F < 0) continue;
          const groupA = b.fadeAt ? Math.max(0, 1 - (now - b.fadeAt) / 500) : 1;
          if (groupA <= 0) continue;
          for (let pi = 0; pi < b.parts.length; pi++) {
            const q = b.parts[pi];
            const f = F - q.delay;
            if (f < 0) continue;
            const a = Math.max(0, 1 - Math.max(0, f - q.fadeStart) / q.fadeLen) * groupA;
            if (a <= 0) continue;
            const kx = q.kx;
            const sx = kx === 1 ? f : (kx * (1 - Math.pow(kx, f))) / (1 - kx);
            let x = q.x + q.vx * sx;
            if (q.wobA) x += (q.wobA * Math.sin((f * WOB_D) / 2) * Math.sin(q.wob + (WOB_D * (f + 1)) / 2)) / Math.sin(WOB_D / 2);
            const ky = q.ky;
            let y: number;
            if (ky === 1) y = q.y + q.vy * f + (q.g * f * (f + 1)) / 2;
            else {
              const s1 = (ky * (1 - Math.pow(ky, f))) / (1 - ky);
              y = q.y + q.vy * s1 + ((q.g * ky) / (1 - ky)) * (f - s1);
            }
            if (y > height + 40) continue;
            const rot = q.rot + q.vr * f;
            paint.setColor(Skia.Color(q.c));
            paint.setAlphaf(a);
            canvas.save();
            canvas.translate(x, y);
            canvas.rotate((rot * 180) / Math.PI, 0, 0);
            if (q.shape === 1) canvas.drawCircle(0, 0, q.h * 0.6, paint);
            else if (q.shape === 2) {
              const p = Skia.PathBuilder.Make();
              for (let t = 0; t < 5; t++) {
                const A = t * 1.2566 - 1.57;
                const ox = Math.cos(A) * q.w * 0.6,
                  oy = Math.sin(A) * q.w * 0.6;
                if (t === 0) p.moveTo(ox, oy);
                else p.lineTo(ox, oy);
                p.lineTo(Math.cos(A + 0.628) * q.w * 0.25, Math.sin(A + 0.628) * q.w * 0.25);
              }
              p.close();
              canvas.drawPath(p.detach(), paint);
            } else {
              if (q.flip) canvas.scale(1, Math.cos(q.wob + WOB_D * f));
              canvas.drawRect({ x: -q.w / 2, y: -q.h / 2, width: q.w, height: q.h }, paint);
            }
            canvas.restore();
          }
        }
      },
      { width, height },
    );
  });

  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Picture picture={picture} />
    </Canvas>
  );
}

/* ---------- overlay nodes ---------- */

/** Centre a child on (x, y) once its size is known (CSS translate(-50%,-50%)). ay = vertical anchor (0.5 centre, 1 bottom). */
function useAnchor() {
  const w = useSharedValue(0),
    h = useSharedValue(0);
  const onLayout = (e: LayoutChangeEvent) => {
    w.value = e.nativeEvent.layout.width;
    h.value = e.nativeEvent.layout.height;
  };
  return { w, h, onLayout };
}

function FloatNode({ n }: { n: Extract<FxNode, { kind: "float" }> }) {
  const t = useT();
  const p = useProgress(900, { easing: EASE.ease });
  const st = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ translateY: -26 * p.value }] }));
  return (
    <Animated.View style={[{ position: "absolute", left: n.x, top: n.y }, st]}>
      <Txt d w={800} size={13} color={n.color || t.accent} numberOfLines={1}>{n.text}</Txt>
    </Animated.View>
  );
}

function Pill({ text, sub, cls, fly }: { text: string; sub?: string; cls?: string; fly?: boolean }) {
  const t = useT();
  const pr = !!cls && cls.split(" ").includes("pr"),
    fat = !!cls && cls.split(" ").includes("fat");
  const fs = fly ? (pr ? 46 : 40) : pr ? 28 : 24;
  const ink = pr ? "#4A3508" : "#fff";
  return (
    <View style={{ alignItems: "center" }}>
      <View
        style={{
          paddingVertical: fly ? 12 : 8,
          paddingHorizontal: fly ? 26 : 16,
          borderRadius: 99,
          backgroundColor: fat ? "#D9661F" : t.accent,
          backgroundImage: pr ? "linear-gradient(135deg, #F9E08B, #E0AE2E)" : undefined,
          boxShadow: `0px 0px 0px 3px ${t.surface}, 0px 10px 28px rgba(0,0,0,.35), inset 0px -3px 0px rgba(0,0,0,.2)`,
        }}
      >
        <Txt d w={900} size={fs} lh={fs * 1.05} color={ink} numberOfLines={1} style={{ textShadowColor: "rgba(0,0,0,.18)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 }}>
          {text}
        </Txt>
      </View>
      {sub ? (
        <View style={{ marginTop: fly ? 6 : 3, paddingVertical: 2, paddingHorizontal: 7, borderRadius: 99, backgroundColor: t.surface, backgroundImage: pr ? "linear-gradient(135deg, #F9E08B, #E0AE2E)" : undefined, boxShadow: "0px 2px 8px rgba(0,0,0,.15)" }}>
          <Txt w={900} size={fly ? 13 : 11} caps ls={fly ? 1.3 : 1.1} color={pr ? "#4A3508" : fat ? "#D9661F" : t.ink} numberOfLines={1}>
            {sub}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

function BigFloatNode({ n }: { n: Extract<FxNode, { kind: "bigfloat" }> }) {
  const p = useProgress(1250, { easing: EASE.bz(0.2, 0.9, 0.3, 1) });
  const { w, h, onLayout } = useAnchor();
  const st = useAnimatedStyle(() => {
    const o = [0, 0.18, 0.35, 1];
    return {
      opacity: h.value ? kf(p.value, o, [0, 1, 1, 0]) : 0,
      transform: [{ translateX: -w.value / 2 }, { translateY: (kf(p.value, o, [-60, -110, -115, -230]) / 100) * h.value }, { scale: kf(p.value, o, [0.4, 1.25, 1, 0.95]) }] as const,
    };
  });
  return (
    <Animated.View onLayout={onLayout} style={[{ position: "absolute", left: n.x, top: n.y, zIndex: 81 }, st]}>
      <Pill text={n.text} sub={n.sub} cls={n.cls} />
    </Animated.View>
  );
}

const FLY_E = [EASE.bz(0.8, 0, 0.9, 0.25), EASE.bz(0.3, 1.9, 0.5, 1), null, EASE.bz(0.2, 0.8, 0.3, 1)];
function FlyNode({ n }: { n: Extract<FxNode, { kind: "fly" }> }) {
  const { width, height } = useWindowDimensions();
  const p = useProgress(1500);
  const { w, h, onLayout } = useAnchor();
  const st = useAnimatedStyle(() => {
    const o = [0, 0.33, 0.55, 0.86, 1];
    return {
      opacity: h.value ? kf(p.value, o, [0.9, 1, 1, 1, 0], FLY_E) : 0,
      transform: [{ translateX: -w.value / 2 }, { translateY: -h.value / 2 }, { scale: kf(p.value, o, [0.04, 1.9, 1.1, 1.1, 1.7], FLY_E) }] as const,
    };
  });
  return (
    <Animated.View onLayout={onLayout} style={[{ position: "absolute", left: width / 2, top: height * 0.42, zIndex: 81 }, st]}>
      <Pill text={n.text} sub={n.sub} cls={n.cls} fly />
    </Animated.View>
  );
}

function WaveNode({ n }: { n: Extract<FxNode, { kind: "wave" }> }) {
  const p = useProgress(650, { easing: EASE.bz(0.1, 0.7, 0.3, 1) });
  const st = useAnimatedStyle(() => ({ opacity: 0.9 * (1 - p.value), borderWidth: 4 - 3 * p.value, transform: [{ scale: 1 + 1.6 * p.value }] }));
  return <Animated.View style={[{ position: "absolute", left: n.x - n.size / 2, top: n.y - n.size / 2, width: n.size, height: n.size, borderRadius: n.size, borderColor: n.color, zIndex: 79 }, st]} />;
}

const PILL_E = [EASE.bz(0.2, 1.8, 0.4, 1), null, null, EASE.easeIn];
function PillNode({ n }: { n: Extract<FxNode, { kind: "pill" }> }) {
  const t = useT();
  const p = useProgress(1300);
  const { w, h, onLayout } = useAnchor();
  const st = useAnimatedStyle(() => {
    const o = [0, 0.22, 0.36, 0.72, 1];
    return {
      opacity: h.value ? kf(p.value, o, [0, 1, 1, 1, 0], PILL_E) : 0,
      transform: [{ translateX: -w.value / 2 }, { translateY: -h.value / 2 + kf(p.value, o, [0, 0, 0, 0, -50], PILL_E) }, { scale: kf(p.value, o, [0.2, 1.18, 1, 1, 0.95], PILL_E) }] as const,
    };
  });
  return (
    <Animated.View onLayout={onLayout} style={[{ position: "absolute", left: n.x, top: n.y, zIndex: 82 }, st]}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 99, backgroundColor: n.color, boxShadow: `0px 0px 0px 2px ${t.surface}, 0px 8px 20px rgba(0,0,0,.28), inset 0px -3px 0px rgba(0,0,0,.18)` }}>
        <Txt d w={900} size={28} color="#fff" numberOfLines={1} style={{ textShadowColor: "rgba(0,0,0,.2)", textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 0 }}>{n.title}</Txt>
        {n.sub ? <Txt w={800} size={15} color="#fff" numberOfLines={1} style={{ opacity: 0.9 }}>{n.sub}</Txt> : null}
      </View>
    </Animated.View>
  );
}

function CustomNode({ n }: { n: Extract<FxNode, { kind: "custom" }> }) {
  const remove = () => {
    fxStore.nodes = fxStore.nodes.filter((x) => x.id !== n.id);
    fxStore.emit();
  };
  return <>{n.render(remove)}</>;
}

function Node({ n }: { n: FxNode }) {
  switch (n.kind) {
    case "float": return <FloatNode n={n} />;
    case "bigfloat": return <BigFloatNode n={n} />;
    case "fly": return <FlyNode n={n} />;
    case "wave": return <WaveNode n={n} />;
    case "pill": return <PillNode n={n} />;
    case "custom": return <CustomNode n={n} />;
  }
}

/**
 * Full-screen effects layer above everything (confetti canvas + floating XP, pills, shockwaves, custom overlays).
 * Custom nodes decide their own pointerEvents (celebration overlays take taps; most effects pass them through).
 */
export function FxLayer() {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [nodes, setNodes] = useState<FxNode[]>(fxStore.nodes);
  useEffect(() => subscribeFx(() => {
    setNodes(fxStore.nodes);
    bump();
  }), []);
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 80 }]}>
      {nodes.filter((n) => n.kind === "custom").map((n) => <Node key={n.id} n={n} />)}
      <Particles />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {nodes.filter((n) => n.kind !== "custom").map((n) => <Node key={n.id} n={n} />)}
      </View>
    </View>
  );
}

export type { SharedValue };
