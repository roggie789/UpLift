import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Btn, Card, Empty, Field, Icon, IconBtn, Muted, Screen, Sheet, SubHeader, useArm, useToast } from '@/components/ui';
import { daysLeft, DEFAULT_RULES, habitStats, penaltyFor, PURGE_DAYS, xpAt } from '@/lib/habits';
import type { HabitRules } from '@/lib/types';
import { activeHabits, archivedHabits, deletedHabits, useStore } from '@/store/store';
import { alpha, useTheme } from '@/theme/theme';

type Pane = 'menu' | 'reorder' | 'archived' | 'deleted';

export default function HabitSettings() {
  const T = useTheme();
  const toast = useToast();
  const habits = useStore(s => s.habits);
  const rules = useStore(s => s.rules);
  const st = useStore();
  const [pane, setPane] = useState<Pane>('menu');
  const [rulesOpen, setRulesOpen] = useState(false);
  const { armed, tap } = useArm();
  const act = useMemo(() => activeHabits(habits), [habits]);
  const ar = useMemo(() => archivedHabits(habits), [habits]);
  const dl = useMemo(() => deletedHabits(habits), [habits]);
  const back = pane === 'menu' ? undefined : () => setPane('menu');

  const Row = ({ icon, title, sub, count, onPress }: { icon: string; title: string; sub: string; count?: number; onPress: () => void }) => (
    <Pressable onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: pressed ? T.surface2 : 'transparent' })}>
      <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: T.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={T.ink} /></View>
      <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: T.ink }}>{title}</Text><Muted>{sub}</Muted></View>
      {count != null && <Text style={{ fontWeight: '800', color: T.ink }}>{count}</Text>}
      <Icon name="chevron-right" color={T.muted} />
    </Pressable>
  );

  const move = (i: number, dir: -1 | 1) => {
    const ids = act.map(h => h.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    st.reorderHabits(ids);
  };

  return (
    <Screen>
      <SubHeader title={pane === 'menu' ? 'Settings' : pane === 'reorder' ? 'Reorder' : pane === 'archived' ? 'Archived' : 'Recently deleted'} onBack={back} />
      {pane === 'menu' && (
        <>
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            <Row icon="grip-vertical" title="Reorder habits" sub="Match the order you do them through the day" onPress={() => setPane('reorder')} />
            <View style={{ height: 1, backgroundColor: T.line }} />
            <Row icon="archive" title="Archived" sub="Paused habits. History is kept." count={ar.length} onPress={() => setPane('archived')} />
            <View style={{ height: 1, backgroundColor: T.line }} />
            <Row icon="trash-2" title="Recently deleted" sub={`Removed for good after ${PURGE_DAYS} days`} count={dl.length} onPress={() => setPane('deleted')} />
            <View style={{ height: 1, backgroundColor: T.line }} />
            <Row icon="target" title="Mastery and XP rules" sub={`Master at ${rules.days} · keep above ${rules.floor} · ${rules.start}→${rules.cap} XP`} onPress={() => setRulesOpen(true)} />
          </Card>
          <Muted style={{ textAlign: 'center' }}>To delete a habit, archive it first, then delete it from Archived. It stays in Recently deleted for {PURGE_DAYS} days.</Muted>
        </>
      )}
      {pane === 'reorder' && (act.length ? act.map((h, i) => (
        <Card key={h.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 10 }}>
          <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: alpha(h.color, 0.15), alignItems: 'center', justifyContent: 'center' }}><Icon name={h.icon} color={h.color} /></View>
          <Text style={{ flex: 1, fontWeight: '700', color: T.ink }}>{h.name}</Text>
          <IconBtn size={34} name="chevron-up" label={`Move ${h.name} up`} onPress={() => move(i, -1)} />
          <IconBtn size={34} name="chevron-down" label={`Move ${h.name} down`} onPress={() => move(i, 1)} />
        </Card>
      )) : <Empty>No active habits to reorder.</Empty>)}
      {pane === 'archived' && (ar.length ? ar.map(h => {
        const s = habitStats(h, rules);
        return (
          <Card key={h.id}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: alpha(h.color, 0.15), alignItems: 'center', justifyContent: 'center' }}><Icon name={h.icon} color={h.color} /></View>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: T.ink }}>{h.name}</Text><Muted>{s.P}/{s.T} progress · {s.set.size} check-ins</Muted></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              <Btn small kind="ghost" icon="archive-restore" label="Restore" onPress={() => { st.archiveHabit(h.id, false); toast(`Restored ${h.name}.`); }} />
              <Btn small kind="ghost" color={T.bad} icon="trash-2" label="Delete" onPress={() => { st.softDeleteHabit(h.id, true); toast(`${h.name} moved to Recently deleted.`, { label: 'Undo', run: () => st.softDeleteHabit(h.id, false) }); }} />
            </View>
          </Card>
        );
      }) : <Empty>Nothing archived. Archive a habit from its edit screen to pause it without losing its history.</Empty>)}
      {pane === 'deleted' && (dl.length ? dl.map(h => {
        const n = daysLeft(h);
        return (
          <Card key={h.id}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', opacity: 0.8 }}>
              <View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: T.cell, alignItems: 'center', justifyContent: 'center' }}><Icon name={h.icon} color={T.muted} /></View>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: T.ink }}>{h.name}</Text><Muted>Gone for good in {n} day{n === 1 ? '' : 's'}</Muted></View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              <Btn small kind="ghost" icon="archive-restore" label="Restore" onPress={() => { st.softDeleteHabit(h.id, false); toast(`Restored ${h.name} to your habits.`); }} />
              <Btn small kind={armed === h.id ? 'danger' : 'ghost'} color={armed === h.id ? undefined : T.bad} icon="trash-2" label={armed === h.id ? 'Tap again to delete for good' : 'Delete for good'}
                onPress={() => { if (tap(h.id)) { st.removeHabit(h.id); toast(`Deleted ${h.name}.`); } }} />
            </View>
          </Card>
        );
      }) : <Empty>Nothing here. Habits you delete from Archived wait here for {PURGE_DAYS} days before they're gone for good.</Empty>)}
      <RulesSheet visible={rulesOpen} rules={rules} onClose={() => setRulesOpen(false)} onSave={r => { st.setRules(r); setRulesOpen(false); toast('Rules saved. Progress and XP have been recalculated.'); }} />
    </Screen>
  );
}

function RulesSheet({ visible, rules, onClose, onSave }: { visible: boolean; rules: HabitRules; onClose: () => void; onSave: (r: HabitRules) => void }) {
  const T = useTheme();
  const [r, setR] = useState<Record<keyof HabitRules, string>>({ start: '', cap: '', days: '', floor: '' });
  const load = (x: HabitRules) => setR({ start: String(x.start), cap: String(x.cap), days: String(x.days), floor: String(x.floor) });
  const parsed = (): HabitRules => {
    const n = (v: string, lo: number, hi: number, d: number) => Math.max(lo, Math.min(hi, parseInt(v) || d));
    const days = n(r.days, 2, 365, 66);
    return { start: n(r.start, 1, 100, 5), cap: n(r.cap, 1, 100, 10), days, floor: Math.min(days, n(r.floor, 1, 365, 55)) };
  };
  const p = parsed();
  const lossAfter = (k: number) => { let c = 0; for (let i = 1; i <= k; i++) c += penaltyFor(i); return c; };
  let lose = 0, bar = p.days;
  while (bar >= p.floor && lose < 400) { lose++; bar -= penaltyFor(lose); }
  return (
    <Sheet visible={visible} onClose={onClose} title="Mastery and XP rules"
      footer={<><Btn kind="ghost" label="Reset" onPress={() => load(DEFAULT_RULES)} style={{ marginRight: 'auto' }} /><Btn kind="ghost" label="Cancel" onPress={onClose} /><Btn label="Save rules" onPress={() => onSave(p)} /></>}>
      <View onLayout={() => { if (!r.days) load(rules); }} />
      <Muted>Every check-in pulls the bar forward by 1. The first missed day is held: it doesn't add or take away. Miss a second day in a row and you lose 2, then 1 for every day after that.</Muted>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field numeric label="Check-ins to master" value={r.days} onChangeText={days => setR({ ...r, days })} /></View>
        <View style={{ flex: 1 }}><Field numeric label="Keep mastery above" value={r.floor} onChangeText={floor => setR({ ...r, floor })} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field numeric label="First check-in XP" value={r.start} onChangeText={start => setR({ ...r, start })} /></View>
        <View style={{ flex: 1 }}><Field numeric label="Max XP per check-in" value={r.cap} onChangeText={cap => setR({ ...r, cap })} /></View>
      </View>
      <View style={{ backgroundColor: T.surface2, borderRadius: 12, padding: 12, gap: 4 }}>
        <Text style={{ fontWeight: '700', color: T.ink }}>Missed days in a row</Text>
        <Muted>1 day: no loss · 2 days: −{lossAfter(2)} · 3 days: −{lossAfter(3)} · a week: −{lossAfter(7)}</Muted>
        <Muted>A mastered habit is lost after {lose} missed days in a row.</Muted>
        <Text style={{ fontWeight: '700', color: T.ink, marginTop: 6 }}>XP per check-in</Text>
        <Muted>Grows from {xpAt(1, p)} XP to {xpAt(p.days, p)} XP at mastery.</Muted>
      </View>
    </Sheet>
  );
}
