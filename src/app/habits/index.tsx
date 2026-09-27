import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Celebrate } from '@/components/game';
import { HabitCard, HabitEditor, type HabitDraft, type HabitView } from '@/components/HabitParts';
import { Btn, Card, Empty, Icon, IconBtn, Screen, Seg, useToast } from '@/components/ui';
import { addDays, DAYS, keyOf, MON, MONTHS, today } from '@/lib/dates';
import { COLORS, habitStats } from '@/lib/habits';
import type { Habit } from '@/lib/types';
import { activeHabits, useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Habits() {
  const T = useTheme();
  const toast = useToast();
  const habits = useStore(s => s.habits);
  const rules = useStore(s => s.rules);
  const view = useStore(s => s.prefs.habitView) as HabitView;
  const setPrefs = useStore(s => s.setPrefs);
  const toggleDay = useStore(s => s.toggleDay);
  const saveHabit = useStore(s => s.saveHabit);
  const archiveHabit = useStore(s => s.archiveHabit);
  const [period, setPeriod] = useState(0);
  const [draft, setDraft] = useState<HabitDraft | null>(null);
  const [cel, setCel] = useState<{ h: Habit; again: boolean } | null>(null);
  const d = today();
  const act = useMemo(() => activeHabits(habits), [habits]);
  const stats = useMemo(() => Object.fromEntries(Object.values(habits).map(h => [h.id, habitStats(h, rules)])), [habits, rules]);
  let xpToday = 0, xpAll = 0, done = 0;
  Object.values(habits).forEach(h => { if (h.deleted) return; const s = stats[h.id]; xpAll += s.total; if (!h.archived) { xpToday += s.todayXp; if (s.doneToday) done++; } });

  const onToggle = (h: Habit, day: string) => {
    const before = stats[h.id];
    toggleDay(h.id, day);
    const nh = useStore.getState().habits[h.id];
    const after = habitStats(nh, rules);
    const adding = nh.days.includes(day);
    if (adding) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (adding && !before.mastered && after.mastered) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setCel({ h: nh, again: before.ever }); }
  };
  const periodLabel = () => {
    if (view === 'week') {
      if (period === 0) return 'This week';
      const a = addDays(addDays(d, -((d.getDay() + 6) % 7)), period * 7), b = addDays(a, 6);
      return `${a.getDate()} ${a.getMonth() !== b.getMonth() ? MON[a.getMonth()] + ' ' : ''}– ${b.getDate()} ${MON[b.getMonth()]}`;
    }
    const m = new Date(d.getFullYear(), d.getMonth() + period, 1);
    return `${MONTHS[m.getMonth()]} ${m.getFullYear()}`;
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <View>
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.muted, textTransform: 'uppercase' }}>{DAYS[d.getDay()]} {d.getDate()} {MONTHS[d.getMonth()]}</Text>
          <Text style={{ fontSize: 34, fontWeight: '900', color: T.ink }}>Habits</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconBtn name="settings-2" label="Habit settings" onPress={() => router.push('/habits/settings')} />
          <Btn icon="plus" label="Add habit" onPress={() => setDraft({ name: '', desc: '', icon: 'sparkles', color: COLORS[act.length % COLORS.length] })} />
        </View>
      </View>
      <Card style={{ flexDirection: 'row', padding: 0, gap: 0 }}>
        {[[`${done}/${act.length}`, 'Done today', T.ink], [`+${xpToday}`, 'XP today', T.accent], [xpAll.toLocaleString('en-GB'), 'Habit XP all-time', T.ink]].map(([v, l, c], i) => (
          <View key={l} style={{ flex: 1, padding: 12, borderLeftWidth: i ? 1 : 0, borderColor: T.line }}>
            <Text style={{ fontSize: 22, fontWeight: '900', color: c }}>{v}</Text><Text style={{ fontSize: 12, color: T.muted }}>{l}</Text>
          </View>
        ))}
      </Card>
      {act.length === 0 ? (
        <Empty action={<Btn icon="plus" label="Add habit" onPress={() => setDraft({ name: '', desc: '', icon: 'sparkles', color: COLORS[0] })} />}>No habits yet. Add the first thing you want to do every day.</Empty>
      ) : (
        <>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <Seg value={view} onChange={v => { setPrefs({ habitView: v }); setPeriod(0); }} options={[['total', 'Total'], ['week', 'Week'], ['month', 'Month']]} />
            {view !== 'total' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <IconBtn size={32} name="chevron-left" label="Previous" onPress={() => setPeriod(period - 1)} />
                <Text style={{ minWidth: 110, textAlign: 'center', fontWeight: '700', color: T.ink }}>{periodLabel()}</Text>
                <IconBtn size={32} name="chevron-right" label="Next" onPress={() => setPeriod(Math.min(0, period + 1))} />
              </View>
            )}
          </View>
          <View style={{ gap: 10 }}>
            {act.map(h => (
              <HabitCard key={h.id} h={h} s={stats[h.id]} view={view} period={period}
                onToggle={day => onToggle(h, day)}
                onEdit={() => setDraft({ id: h.id, name: h.name, desc: h.desc, icon: h.icon, color: h.color })} />
            ))}
          </View>
        </>
      )}
      <Text style={{ textAlign: 'center', fontSize: 12, color: T.faint }}>Master at {rules.days} · keep above {rules.floor} · XP {rules.start}→{rules.cap}</Text>

      <HabitEditor draft={draft} onClose={() => setDraft(null)}
        onSave={x => { saveHabit({ name: x.name, desc: x.desc, icon: x.icon, color: x.color }, x.id); if (!x.id) toast(`Added ${x.name}.`); setDraft(null); }}
        onArchive={id => { const h = habits[id]; archiveHabit(id, true); setDraft(null); toast(`Archived ${h.name}.`, { label: 'Undo', run: () => archiveHabit(id, false) }); }} />
      <Celebrate visible={!!cel} onClose={() => setCel(null)} kicker={cel?.again ? 'Mastery regained' : `${rules.days} check-ins`} title="MASTERED"
        icon={cel?.h.icon || 'trophy'} iconBg="#D9A521" colors={['#F9E08B', '#FFFFFF', '#E0AE2E', '#B8860B', cel?.h.color || '#D85A30']}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '700' }}>{cel?.h.name}</Text>
        <Text style={{ color: 'rgba(244,242,237,.75)', textAlign: 'center' }}>{cel?.again ? `You pulled it back. Keep the bar above ${rules.floor} to hold on to it.` : "This one's automatic now. Keep ticking it to hold your mastery."}</Text>
      </Celebrate>
    </Screen>
  );
}
