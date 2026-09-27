import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { addDays, fmtShort, keyOf, MON, parse, today, weekStart } from '@/lib/dates';
import { allSessions } from '@/lib/skills';
import type { Habit, Tree, Workout } from '@/lib/types';
import { SEC, useTheme } from '@/theme/theme';
import { Card, H2, Muted, Seg } from './ui';

/*
 * Momentum: each line is 0–100 so the three sections are comparable.
 *   Habits = % of possible habit ticks done that week.
 *   Skills = votes that week ÷ your best week ever × 100.
 *   Gym    = sessions that week ÷ your best week ever × 100.
 */
type Week = { st: Date; a: string; b: string; h: number | null; s: number | null; g: number | null; hRaw: string; sv: number; gv: number };
function build(habits: Habit[], trees: Tree[], workouts: Workout[]): Week[] {
  const t = today(), tk = keyOf(t), ws0 = weekStart();
  const hs = habits.filter(h => !h.deleted);
  const votes = trees.flatMap(allSessions);
  const gyms = workouts.map(w => keyOf(new Date(w.end!)));
  let first = tk;
  hs.forEach(h => { const a = [h.start, ...h.days].filter(Boolean).sort()[0]; if (a && a < first) first = a; });
  votes.forEach(v => { if (v < first) first = v; });
  gyms.forEach(g => { if (g < first) first = g; });
  const firstW = weekStart(parse(first));
  let n = Math.round((ws0.getTime() - firstW.getTime()) / (7 * 864e5)) + 1;
  n = Math.max(4, Math.min(52, n));
  const weeks: Week[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const st = addDays(ws0, -7 * i);
    const w: Week = { st, a: keyOf(st), b: keyOf(addDays(st, 6)), h: null, s: null, g: null, hRaw: '', sv: 0, gv: 0 };
    let poss = 0, done = 0;
    hs.forEach(h => {
      const set = new Set(h.days);
      for (let d = 0; d < 7; d++) {
        const k = keyOf(addDays(st, d));
        if (k > tk || k < (h.start || k)) continue;
        if (h.archived && h.archivedAt && k > h.archivedAt.slice(0, 10)) continue;
        poss++; if (set.has(k)) done++;
      }
    });
    w.h = poss ? Math.round((done / poss) * 100) : null;
    w.hRaw = `${done}/${poss} ticks`;
    w.sv = votes.filter(v => v >= w.a && v <= w.b).length;
    w.gv = gyms.filter(g => g >= w.a && g <= w.b).length;
    weeks.push(w);
  }
  const bs = Math.max(0, ...weeks.map(w => w.sv)), bg = Math.max(0, ...weeks.map(w => w.gv));
  weeks.forEach(w => { w.s = bs ? Math.round((w.sv / bs) * 100) : null; w.g = bg ? Math.round((w.gv / bg) * 100) : null; });
  return weeks;
}
function curve(pts: [number, number][], lo: number, hi: number) {
  const cl = (v: number) => Math.max(lo, Math.min(hi, v));
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : '';
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, cl(p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, cl(p2[1] - (p3[1] - p1[1]) / 6)];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}
const SERIES: ['h' | 's' | 'g', string, string][] = [['h', 'Habits', SEC.habits], ['s', 'Skills', SEC.skills], ['g', 'Gym', SEC.gym]];

export function Momentum({ habits, trees, workouts }: { habits: Habit[]; trees: Tree[]; workouts: Workout[] }) {
  const T = useTheme();
  const [range, setRange] = useState<'4' | '12' | 'all'>('12');
  const [sel, setSel] = useState<number | null>(null);
  const [w, setW] = useState(0);
  const all = useMemo(() => build(habits, trees, workouts), [habits, trees, workouts]);
  const W = range === 'all' ? all : all.slice(-+range);
  const has = SERIES.filter(([k]) => W.some(x => x[k] != null));
  const VW = 340, VH = 170, L = 26, Rt = 38, Tp = 10, B = 24, iw = VW - L - Rt, ih = VH - Tp - B;
  const X = (i: number) => L + (W.length === 1 ? iw / 2 : (i * iw) / (W.length - 1));
  const Y = (v: number) => Tp + ih * (1 - v / 100);
  const ends: { k: string; c: string; x: number; y: number; ly: number; v: number }[] = [];
  const paths = has.map(([k, , c]) => {
    const pts: [number, number][] = [];
    W.forEach((x, i) => { if (x[k] != null) pts.push([X(i), Y(x[k]!)]); });
    const lp = pts[pts.length - 1];
    if (lp) ends.push({ k, c, x: lp[0], y: lp[1], ly: lp[1], v: W.filter(x => x[k] != null).pop()![k]! });
    return { k, c, d: curve(pts, Tp, Tp + ih) };
  });
  ends.sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].ly - ends[i - 1].ly < 12) ends[i].ly = ends[i - 1].ly + 12;
  const cur = W[W.length - 1], prev = W[W.length - 2];
  const scored = W.map((x, i) => { const v = has.map(([k]) => x[k]).filter((y): y is number => y != null); return { i, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : -1 }; });
  const best = scored.reduce((a, b) => (b.avg > a.avg ? b : a), { i: 0, avg: -1 });
  const scale = w / VW;
  const onTouch = (x: number) => {
    const vx = x / scale;
    let bi = 0, bd = 1e9;
    W.forEach((_, i) => { const d = Math.abs(X(i) - vx); if (d < bd) { bd = d; bi = i; } });
    setSel(bi);
  };
  const s = sel != null ? W[sel] : null;
  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}><H2>Momentum</H2><Muted style={{ fontSize: 12 }}>Each line scores that week out of 100</Muted></View>
        <Seg value={range} onChange={v => { setRange(v); setSel(null); }} options={[['4', '4W'], ['12', '12W'], ['all', 'All']]} />
      </View>
      <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
        {has.length ? has.map(([k, n, c]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, height: 4, borderRadius: 2, backgroundColor: c }} /><Text style={{ fontSize: 12.5, fontWeight: '700', color: T.ink }}>{n}</Text></View>
        )) : <Muted>Log some habits, skills or workouts to start your lines.</Muted>}
      </View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
        onResponderGrant={e => onTouch(e.nativeEvent.locationX)} onResponderMove={e => onTouch(e.nativeEvent.locationX)}>
        {w > 0 && (
          <Svg width={w} height={(w * VH) / VW} viewBox={`0 0 ${VW} ${VH}`}>
            {[0, 50, 100].map(v => (
              <React.Fragment key={v}>
                <Line x1={L} x2={VW - Rt} y1={Y(v)} y2={Y(v)} stroke={T.line} strokeWidth={1} />
                <SvgText x={L - 6} y={Y(v) + 3.5} fontSize={9.5} fill={T.muted} textAnchor="end">{v}</SvgText>
              </React.Fragment>
            ))}
            {best.avg > 0 && W.length > 1 && <Rect x={X(best.i) - 6} y={Tp} width={12} height={ih} fill="#E0AE2E" opacity={0.13} />}
            {paths.map(p => <Path key={p.k} d={p.d} stroke={p.c} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />)}
            {ends.map(e => (
              <React.Fragment key={e.k}>
                <Circle cx={e.x} cy={e.y} r={4.5} fill={e.c} stroke={T.surface} strokeWidth={2} />
                <SvgText x={VW - Rt + 6} y={e.ly + 3.5} fontSize={11} fontWeight="700" fill={T.ink}>{e.v}</SvgText>
              </React.Fragment>
            ))}
            {[0, Math.floor((W.length - 1) / 2), W.length - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => (
              <SvgText key={i} x={X(i)} y={VH - 6} fontSize={9.5} fill={T.muted} textAnchor={i === 0 ? 'start' : i === W.length - 1 ? 'end' : 'middle'}>
                {i === W.length - 1 ? 'This week' : fmtShort(W[i].st)}
              </SvgText>
            ))}
            {sel != null && <Line x1={X(sel)} x2={X(sel)} y1={Tp} y2={Tp + ih} stroke={T.faint} strokeWidth={1} strokeDasharray="3 3" />}
          </Svg>
        )}
      </View>
      {s && (
        <Pressable onPress={() => setSel(null)} style={{ backgroundColor: T.ink, borderRadius: 10, padding: 10, gap: 3 }}>
          <Text style={{ color: T.bg, fontWeight: '800' }}>{sel === W.length - 1 ? 'This week' : `w/c ${fmtShort(s.st)}`}</Text>
          {has.map(([k, n, c]) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
              <Text style={{ color: T.bg, flex: 1 }}>{n}</Text><Text style={{ color: T.bg, fontWeight: '800' }}>{s[k] ?? '–'}</Text>
            </View>
          ))}
          <Text style={{ color: T.bg, opacity: 0.7, fontSize: 11 }}>{s.hRaw} · {s.sv} vote{s.sv === 1 ? '' : 's'} · {s.gv} workout{s.gv === 1 ? '' : 's'}</Text>
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {prev && <Text style={{ fontSize: 10.5, fontWeight: '800', color: T.faint, letterSpacing: 0.6 }}>VS LAST WEEK</Text>}
        {prev && has.map(([k, n, c]) => {
          if (cur[k] == null || prev[k] == null) return null;
          const d = cur[k]! - prev[k]!;
          return (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: T.ink }}>{n} {Math.abs(d) < 5 ? 'steady' : `${d > 0 ? '↑' : '↓'} ${Math.abs(d)}`}</Text>
            </View>
          );
        })}
        {best.avg > 0 && W.length > 1 && <Text style={{ marginLeft: 'auto', fontSize: 12.5, fontWeight: '800', color: '#B8860B' }}>Best week: w/c {W[best.i].st.getDate()} {MON[W[best.i].st.getMonth()]}</Text>}
      </View>
    </Card>
  );
}
