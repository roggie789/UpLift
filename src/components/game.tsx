import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Line, Path, Polygon, Stop } from 'react-native-svg';
import type { Rank } from '@/lib/player';
import { alpha, useTheme } from '@/theme/theme';
import { Icon } from './ui';

// ---------- rank emblem (hexagon + chevrons) ----------
export function Emblem({ rank, size = 74 }: { rank: Rank; size?: number }) {
  const id = useMemo(() => 'em' + Math.random().toString(36).slice(2, 7), []);
  const shine = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(1800),
      Animated.timing(shine, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [shine]);
  const h = size * 1.1;
  return (
    <View style={{ width: size, height: h, overflow: 'hidden', borderRadius: 4 }}>
      <Svg width={size} height={h} viewBox="0 0 100 110">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={rank.c1} /><Stop offset="1" stopColor={rank.c2} />
          </LinearGradient>
        </Defs>
        <Polygon points="50,4 93,28 93,78 50,104 7,78 7,28" fill={`url(#${id})`} />
        <Polygon points="50,13 85,33 85,73 50,94 15,73 15,33" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth={2} />
        {Array.from({ length: rank.pips }, (_, i) => (
          <Path key={i} d={`M31 ${70 - i * 13} L50 ${53 - i * 13} L69 ${70 - i * 13}`} fill="none" stroke="rgba(255,255,255,.92)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {(rank.tier === 'Diamond' || rank.tier === 'Obsidian') && <Circle cx={50} cy={22} r={4} fill="#fff" opacity={0.9} />}
      </Svg>
      <Animated.View pointerEvents="none" style={{
        position: 'absolute', top: -10, bottom: -10, width: size * 0.35, backgroundColor: 'rgba(255,255,255,.45)',
        transform: [{ translateX: shine.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.6, size * 1.2] }) }, { skewX: '-20deg' }],
      }} />
    </View>
  );
}

// ---------- 66-segment mastery bar ----------
export function SegBar({ P, T, lost, color, gold, doneToday }: { P: number; T: number; lost: number; color: string; gold?: boolean; doneToday?: boolean }) {
  const th = useTheme();
  const [w, setW] = useState(0);
  const n = T;
  const gap = w / n >= 6 ? 2 : 1;
  const sw = Math.max(1, Math.floor((w - gap * (n - 1)) / n));
  const lostW = Math.min(lost, T - P);
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 150 }}>
      <View style={{ flex: 1, height: 24 }} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (n > 120 ? (
          <View style={{ height: 24, borderRadius: 6, backgroundColor: th.cell, overflow: 'hidden' }}>
            <View style={{ width: `${(P / T) * 100}%`, height: '100%', backgroundColor: color }} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap, height: 24 }}>
            {Array.from({ length: n }, (_, i) => (
              <View key={i} style={{
                width: sw, borderRadius: 1.5,
                backgroundColor: i < P ? (gold ? th.goldB : color) : i < P + lostW ? alpha(th.bad, 0.45) : th.cell,
                opacity: i === P - 1 && doneToday ? 1 : 1,
              }} />
            ))}
          </View>
        ))}
      </View>
      <Text style={{ fontSize: 12, color: th.muted, fontVariant: ['tabular-nums'] }}><Text style={{ color: th.ink, fontWeight: '800' }}>{P}</Text>/{T}</Text>
    </View>
  );
}

// ---------- progress ring ----------
export function Ring({ size, pct, color, track, stroke = 8, children }: { size: number; pct: number; color: string; track: string; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={`${c} ${c}`} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, pct)) / 100)} />
      </Svg>
      {children}
    </View>
  );
}

// ---------- confetti + celebration ----------
export function Confetti({ colors }: { colors: string[] }) {
  const { width, height } = useWindowDimensions();
  const parts = useMemo(() => Array.from({ length: 70 }, (_, i) => ({
    x: Math.random() * width, delay: Math.random() * 400, rot: Math.random() * 360, c: colors[i % colors.length], w: 6 + Math.random() * 6,
    drift: (Math.random() - 0.5) * 120,
  })), [width, colors]);
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(t, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(); }, [t]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0 } as any}>
      {parts.map((p, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: p.x, top: -20, width: p.w, height: p.w / 2, backgroundColor: p.c,
          opacity: t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, height * 0.9] }) },
            { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
            { rotate: t.interpolate({ inputRange: [0, 1], outputRange: [`${p.rot}deg`, `${p.rot + 540}deg`] }) },
          ],
        }} />
      ))}
    </View>
  );
}
export function Celebrate({ visible, onClose, kicker, title, icon, iconBg, children, button = 'Keep it going', colors }: {
  visible: boolean; onClose: () => void; kicker: string; title: string; icon: string; iconBg: string; children?: React.ReactNode; button?: string; colors: string[];
}) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible) { pop.setValue(0); Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start(); }
  }, [visible, pop]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(20,20,19,.9)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        {visible && <Confetti colors={colors} />}
        <Animated.View style={{ alignItems: 'center', gap: 14, maxWidth: 420, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }], opacity: pop }}>
          <View style={{ width: 92, height: 92, borderRadius: 26, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center', shadowColor: iconBg, shadowOpacity: 0.8, shadowRadius: 30, elevation: 10 }}>
            <Icon name={icon} size={46} color="#fff" stroke={2.6} />
          </View>
          <Text style={{ fontSize: 12, letterSpacing: 2.4, fontWeight: '800', color: 'rgba(244,242,237,.75)', textTransform: 'uppercase' }}>{kicker}</Text>
          <Text style={{ fontSize: 48, fontWeight: '900', color: '#fff', textAlign: 'center', lineHeight: 50 }}>{title}</Text>
          {children}
          <Pressable onPress={onClose} style={{ marginTop: 6, height: 48, paddingHorizontal: 30, borderRadius: 14, backgroundColor: iconBg, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{button}</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ---------- spider map ----------
export type SpiderItem = { id: string; name: string; icon?: string; color: string; pct: number; level: number; wk: number; leaf?: boolean; steps?: number };
export function Spider({ items, hub, onItem, onLog, logArmed, kind, hubSize = 24 }: {
  items: SpiderItem[]; hub: (w: number) => React.ReactNode; onItem: (it: SpiderItem) => void; onLog?: (it: SpiderItem) => void; logArmed?: string | null; kind: 'home' | 'tree'; hubSize?: number;
}) {
  const th = useTheme();
  const [W, setW] = useState(0);
  const tree = kind === 'tree';
  const N = items.length;
  const base = N <= 3 ? (tree ? 26 : 27) : N <= 5 ? (tree ? 23 : 24) : N <= 7 ? 20 : 17;
  let R = N === 0 ? 0 : N === 1 ? (tree ? 38 : 30) : tree ? 36 : 33;
  if (hubSize > 30) R = Math.max(R, hubSize / 2 + 14);
  const pos = items.map((o, i) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(N, 1);
    return { o, x: 50 + R * Math.cos(ang), y: 50 + R * Math.sin(ang), size: base + Math.min(o.level, 4) };
  });
  let top = 50 - Math.max(6, hubSize / 2), bot = 50 + Math.max(8, hubSize / 2) + 2;
  pos.forEach(p => { top = Math.min(top, p.y - p.size / 2); bot = Math.max(bot, p.y + p.size / 2); });
  top -= 4; bot += 7;
  const H = bot - top;
  const px = (v: number) => (v / 100) * W;
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ width: '100%', height: W ? (W * H) / 100 : 300 }}>
      {W > 0 && (
        <>
          <Svg width={W} height={(W * H) / 100} viewBox={`0 ${top} 100 ${H}`} style={{ position: 'absolute' }}>
            {N > 1 && <Circle cx={50} cy={50} r={R} fill="none" stroke={th.line} strokeWidth={0.35} strokeDasharray="1 1.4" />}
            {pos.map(p => (
              <Line key={p.o.id} x1={50} y1={50} x2={p.x} y2={p.y} stroke={p.o.color} strokeWidth={0.5 + Math.min(p.o.wk, 7) * 0.12} strokeDasharray="1.2 1.6" strokeLinecap="round" opacity={p.o.wk ? 0.85 : 0.45} />
            ))}
          </Svg>
          {(() => { const hw = Math.max(px(hubSize), 64); return (
            <View style={{ position: 'absolute', left: px(50) - hw / 2, top: px(50 - top) - hw / 2, width: hw, height: hw, alignItems: 'center', justifyContent: 'center' }} pointerEvents="box-none">
              {hub(hw)}
            </View>); })()}
          {pos.map(p => {
            const s = Math.max(px(p.size), 92);
            const armed = logArmed === p.o.id;
            return (
              <View key={p.o.id} style={{ position: 'absolute', left: px(p.x) - s / 2, top: px(p.y - top) - s / 2, width: s, height: s }}>
                <Pressable accessibilityLabel={`${p.o.name}, level ${p.o.level}`} onPress={() => onItem(p.o)} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                  <Ring size={s} pct={p.o.pct} color={p.o.color} track={alpha(p.o.color, 0.18)} stroke={Math.max(5, s * 0.06)}>
                    <View style={{ width: s * 0.84, height: s * 0.84, borderRadius: s, backgroundColor: th.surface, alignItems: 'center', justifyContent: 'center', padding: 4 }}>
                      {p.o.icon ? <Icon name={p.o.icon} size={Math.min(26, s * 0.22)} color={p.o.color} /> : null}
                      <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontWeight: '800', fontSize: p.o.name.length > 9 ? 11 : 13, color: th.ink, textAlign: 'center' }}>{p.o.name}</Text>
                      <Text style={{ fontWeight: '900', fontSize: 12, color: p.o.color }}>Lv {p.o.level}</Text>
                      {tree && !p.o.leaf && <Text style={{ fontSize: 10, color: th.muted }}>{p.o.steps} steps ›</Text>}
                    </View>
                  </Ring>
                </Pressable>
                {p.o.wk > 0 && (
                  <View style={{ position: 'absolute', top: 0, right: 0, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: p.o.color, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: th.bg }}>
                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{p.o.wk}</Text>
                  </View>
                )}
                {p.o.leaf && onLog && (
                  <Pressable accessibilityLabel={armed ? `Confirm: log ${p.o.name}` : `Log a ${p.o.name} session`} onPress={() => onLog(p.o)}
                    style={{ position: 'absolute', bottom: -12, alignSelf: 'center', height: 30, minWidth: 52, paddingHorizontal: 10, borderRadius: 15, backgroundColor: armed ? th.ink : p.o.color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, borderWidth: 3, borderColor: th.bg }}>
                    <Icon name={armed ? 'check' : 'plus'} size={13} color={armed ? th.bg : '#fff'} stroke={3} />
                    <Text style={{ color: armed ? th.bg : '#fff', fontWeight: '900' }}>{armed ? 'Log' : '1'}</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </>
      )}
    </View>
  );
}
