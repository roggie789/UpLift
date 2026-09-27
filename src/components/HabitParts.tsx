import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { addDays, DAYS, keyOf, MON, parse, today } from '@/lib/dates';
import { COLORS, HABIT_ICONS, type HabitStats } from '@/lib/habits';
import type { Habit } from '@/lib/types';
import { alpha, useTheme } from '@/theme/theme';
import { SegBar } from './game';
import { Btn, Chip, Field, Icon, IconGrid, Sheet, shadow, Swatches } from './ui';

export type HabitView = 'total' | 'week' | 'month';

// ---------- one habit card ----------
export function HabitCard({ h, s, view, period, onToggle, onEdit }: {
  h: Habit; s: HabitStats; view: HabitView; period: number; onToggle: (day: string) => void; onEdit: () => void;
}) {
  const T = useTheme();
  const tk = keyOf(today());
  const gold = s.mastered;
  const risk = s.mastered && s.P < s.T;
  const c = h.color;
  const inner = (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: gold ? T.goldB : alpha(c, 0.15) }}>
          <Icon name={h.icon} size={21} color={gold ? '#fff' : c} />
        </View>
        <Pressable onPress={onEdit} style={{ flex: 1, gap: 2 }} accessibilityLabel={`Edit ${h.name}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: T.ink }}>{h.name}</Text>
            {gold && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99, backgroundColor: risk ? T.bad : T.goldC }}>
              <Icon name="trophy" size={12} color="#fff" /><Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{risk ? 'AT RISK' : 'MASTERED'}</Text></View>}
          </View>
          {!!h.desc && <Text style={{ fontSize: 13, color: T.muted }}>{h.desc}</Text>}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 5, alignItems: 'center' }}>
            <Chip icon="flame" label={`${s.cur} day${s.cur === 1 ? '' : 's'}${s.holding ? ' · held' : ''}`}
              color={s.holding ? T.warn : s.cur ? T.accentInk : T.muted} bg={s.holding ? alpha(T.warn, 0.14) : s.cur ? T.accentSoft : T.surface2} border={s.holding ? alpha(T.warn, 0.4) : 'transparent'} />
            {!gold && <SegBar P={s.P} T={s.T} lost={s.lost} color={c} doneToday={s.doneToday} />}
          </View>
          {risk && <Text style={{ fontSize: 12.5, color: T.bad, marginTop: 4 }}>{s.P - s.floor + 1} away from losing mastery.</Text>}
        </Pressable>
        <Pressable accessibilityLabel={`${s.doneToday ? 'Undo' : 'Complete'} ${h.name} today`} onPress={() => onToggle(tk)}
          style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
            borderColor: s.doneToday ? (gold ? T.goldC : c) : alpha(gold ? T.goldB : c, 0.55), backgroundColor: s.doneToday ? (gold ? T.goldB : c) : 'transparent', transform: [{ scale: pressed ? 0.92 : 1 }] })}>
          {s.doneToday && <Icon name="check" size={22} color="#fff" stroke={3} />}
        </Pressable>
      </View>
      {view === 'total' && <TotalGrid h={h} s={s} gold={gold} onToggle={onToggle} />}
      {view === 'week' && <WeekGrid h={h} s={s} gold={gold} offset={period} onToggle={onToggle} />}
      {view === 'month' && <MonthGrid h={h} s={s} gold={gold} offset={period} onToggle={onToggle} />}
    </View>
  );
  if (gold) {
    return (
      <LinearGradient colors={[T.goldA, T.goldB, T.goldA, T.goldC]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ borderRadius: 17, padding: 1.5 }, shadow(T)]}>
        <LinearGradient colors={T.dark ? ['#3A2F12', '#2A2412'] : ['#FFF9E6', '#FBECBC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 16, padding: 14, opacity: risk ? 0.85 : 1 }}>
          {inner}
        </LinearGradient>
      </LinearGradient>
    );
  }
  return <View style={[{ backgroundColor: T.surface, borderWidth: 1, borderColor: s.doneToday ? alpha(c, 0.45) : T.line, borderRadius: 16, padding: 14 }, shadow(T)]}>{inner}</View>;
}

function cellColors(T: ReturnType<typeof useTheme>, c: string, gold: boolean, on: boolean, held: boolean) {
  if (on) return { backgroundColor: gold ? T.goldB : c };
  if (held) return { backgroundColor: T.cell, borderWidth: 2, borderStyle: 'dashed' as const, borderColor: alpha(gold ? T.goldB : c, 0.7) };
  return { backgroundColor: T.cell };
}

function TotalGrid({ h, s, gold, onToggle }: { h: Habit; s: HabitStats; gold: boolean; onToggle: (d: string) => void }) {
  const T = useTheme();
  const t = today(), tk = keyOf(t);
  const [w, setW] = useState(0);
  const ref = useRef<ScrollView>(null);
  let start = parse(h.start || tk);
  const earliest = [...s.set].sort()[0];
  if (earliest && earliest < keyOf(start)) start = parse(earliest);
  const n = Math.round((t.getTime() - start.getTime()) / 864e5) + 1;
  const fit = Math.max(12, Math.floor((w + 3) / 18));
  const cols = Math.max(fit, Math.ceil(n / 5));
  useEffect(() => { setTimeout(() => ref.current?.scrollToEnd({ animated: false }), 0); }, [w, n]);
  const columns = Array.from({ length: cols }, (_, ci) => Array.from({ length: 5 }, (_, ri) => ci * 5 + ri));
  return (
    <View style={{ gap: 6 }} onLayout={e => setW(e.nativeEvent.layout.width)}>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {columns.map((col, ci) => (
            <View key={ci} style={{ gap: 3 }}>
              {col.map(i => {
                if (i >= n) return <View key={i} style={{ width: 15, height: 15, borderRadius: 4, borderWidth: 1.5, borderColor: T.cell }} />;
                const d = addDays(start, i), k = keyOf(d), on = s.set.has(k), held = s.held.has(k);
                return (
                  <Pressable key={i} accessibilityLabel={`${d.getDate()} ${MON[d.getMonth()]}, ${on ? 'done' : 'not done'}`} onPress={() => onToggle(k)}
                    style={[{ width: 15, height: 15, borderRadius: 4 }, cellColors(T, h.color, gold, on, held), k === tk && { borderWidth: 2, borderColor: T.ink }]} />
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Text style={{ fontSize: 12, color: T.muted }}>{s.set.size} of {n} day{n === 1 ? '' : 's'} since {start.getDate()} {MON[start.getMonth()]}</Text>
        <Text style={{ fontSize: 12, color: T.muted }}>Best streak {s.best} · {s.total.toLocaleString('en-GB')} XP</Text>
      </View>
    </View>
  );
}
function WeekGrid({ h, s, gold, offset, onToggle }: { h: Habit; s: HabitStats; gold: boolean; offset: number; onToggle: (d: string) => void }) {
  const T = useTheme();
  const t = today(), tk = keyOf(t);
  const ws = addDays(addDays(t, -((t.getDay() + 6) % 7)), offset * 7);
  let c = 0;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const d = addDays(ws, i), k = keyOf(d), on = s.set.has(k), fut = d > t, held = s.held.has(k);
          if (on) c++;
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 11, color: T.muted, fontWeight: '700' }}>{'MTWTFSS'[i]}</Text>
              <Pressable disabled={fut} onPress={() => onToggle(k)} accessibilityLabel={`${DAYS[d.getDay()]} ${d.getDate()}`}
                style={[{ width: '100%', maxWidth: 40, aspectRatio: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
                  fut ? { borderWidth: 1.5, borderColor: T.cell } : cellColors(T, h.color, gold, on, held), k === tk && { borderWidth: 2, borderColor: T.ink }]}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: on ? '#fff' : T.muted }}>{d.getDate()}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      <Text style={{ fontSize: 12, color: T.muted }}>{c} of 7 this week</Text>
    </View>
  );
}
function MonthGrid({ h, s, gold, offset, onToggle }: { h: Habit; s: HabitStats; gold: boolean; offset: number; onToggle: (d: string) => void }) {
  const T = useTheme();
  const t = today(), tk = keyOf(t);
  const m = new Date(t.getFullYear(), t.getMonth() + offset, 1);
  const lead = (m.getDay() + 6) % 7, dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const cells: React.ReactNode[] = [];
  let c = 0, elig = 0;
  for (let i = 0; i < lead; i++) cells.push(<View key={'b' + i} style={{ width: '12.4%', aspectRatio: 1 }} />);
  for (let i = 1; i <= dim; i++) {
    const d = new Date(m.getFullYear(), m.getMonth(), i), k = keyOf(d), on = s.set.has(k), fut = d > t, held = s.held.has(k);
    if (on) c++;
    if (!fut) elig++;
    cells.push(
      <Pressable key={k} disabled={fut} onPress={() => onToggle(k)} accessibilityLabel={`${i} ${MON[m.getMonth()]}`}
        style={[{ width: '12.4%', aspectRatio: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
          fut ? { borderWidth: 1.5, borderColor: T.cell } : cellColors(T, h.color, gold, on, held), k === tk && { borderWidth: 2, borderColor: T.ink }]}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: on ? '#fff' : T.muted }}>{i}</Text>
      </Pressable>,
    );
  }
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: '2%' as any, rowGap: 5 }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <Text key={i} style={{ width: '12.4%', textAlign: 'center', fontSize: 10, color: T.faint, fontWeight: '700' }}>{x}</Text>)}
        {cells}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, color: T.muted }}>{c} of {elig} days</Text>
        <Text style={{ fontSize: 12, color: T.muted }}>{elig ? Math.round((c / elig) * 100) : 0}%</Text>
      </View>
    </View>
  );
}

// ---------- editor sheet ----------
export type HabitDraft = { id?: string; name: string; desc: string; icon: string; color: string };
export function HabitEditor({ draft, onClose, onSave, onArchive }: { draft: HabitDraft | null; onClose: () => void; onSave: (d: HabitDraft) => void; onArchive?: (id: string) => void }) {
  const T = useTheme();
  const [d, setD] = useState<HabitDraft | null>(draft);
  const [err, setErr] = useState('');
  useEffect(() => { setD(draft); setErr(''); }, [draft]);
  if (!d) return null;
  return (
    <Sheet visible={!!draft} onClose={onClose} title={d.id ? 'Edit habit' : 'New habit'}
      footer={<>
        {d.id && onArchive && <Btn kind="ghost" icon="archive" label="Archive" onPress={() => onArchive(d.id!)} style={{ marginRight: 'auto' }} />}
        <Btn kind="ghost" label="Cancel" onPress={onClose} />
        <Btn label={d.id ? 'Save' : 'Add habit'} color={d.color} onPress={() => { if (!d.name.trim()) { setErr('Give the habit a name so you can spot it in the list.'); return; } onSave({ ...d, name: d.name.trim(), desc: d.desc.trim() }); }} />
      </>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: T.surface2 }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(d.color, 0.15) }}><Icon name={d.icon} size={21} color={d.color} /></View>
        <View><Text style={{ fontWeight: '700', color: T.ink }}>{d.name || 'Habit name'}</Text><Text style={{ color: T.muted, fontSize: 13 }}>{d.desc || 'Short description'}</Text></View>
      </View>
      <Field label="Name" value={d.name} onChangeText={name => setD({ ...d, name })} placeholder="e.g. Read 10 pages" error={err} maxLength={40} autoFocus={!d.id} />
      <Field label="Description" value={d.desc} onChangeText={desc => setD({ ...d, desc })} placeholder="e.g. Before bed, phone in the other room" maxLength={80} />
      <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.muted }}>ICON</Text>
      <IconGrid icons={HABIT_ICONS} value={d.icon} color={d.color} onChange={icon => setD({ ...d, icon })} />
      <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.muted }}>COLOUR</Text>
      <Swatches colors={COLORS} value={d.color} onChange={color => setD({ ...d, color })} />
    </Sheet>
  );
}
