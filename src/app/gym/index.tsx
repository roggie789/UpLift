import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { GymCalendar, PlanSheet, startFromTemplate } from '@/components/GymParts';
import { Card, Icon, Screen, shadow } from '@/components/ui';
import { DAYS, fmtDur, keyOf, MONTHS, today } from '@/lib/dates';
import { GYM_COLOR, planFor, tplColor } from '@/lib/gym';
import { useWorkouts } from '@/store/derived';
import { templateList, useStore } from '@/store/store';
import { alpha, mix, useTheme } from '@/theme/theme';

export default function Gym() {
  const T = useTheme();
  const d = today(), tk = keyOf(d), mk = tk.slice(0, 7);
  const ws = useWorkouts();
  const active = useStore(s => s.active);
  const plan = useStore(s => s.plan);
  const templates = useStore(s => s.templates);
  const [planDay, setPlanDay] = useState<string | null>(null);
  const month = ws.filter(w => keyOf(new Date(w.end!)).slice(0, 7) === mk).length;
  const allXp = ws.reduce((a, w) => a + (w.xp || 0), 0);
  const trainedToday = ws.some(w => keyOf(new Date(w.end!)) === tk);
  const pid = planFor(plan, tk), pt = !trainedToday && pid ? templates[pid] : undefined;

  return (
    <Screen>
      <View>
        <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.muted, textTransform: 'uppercase' }}>{DAYS[d.getDay()]} {d.getDate()} {MONTHS[d.getMonth()]}</Text>
        <Text style={{ fontSize: 34, fontWeight: '900', color: T.ink }}>Gym</Text>
      </View>
      <Card style={{ flexDirection: 'row', padding: 0, gap: 0 }}>
        {([[String(month), 'Workouts this month', T.ink], [`×${(1 + 0.05 * (month + 1)).toFixed(2)}`, 'Next session bonus', GYM_COLOR], [allXp.toLocaleString('en-GB'), 'Gym XP all-time', T.ink]] as const).map(([v, l, c], i) => (
          <View key={l} style={{ flex: 1, padding: 12, borderLeftWidth: i ? 1 : 0, borderColor: T.line }}>
            <Text style={{ fontSize: 22, fontWeight: '900', color: c }}>{v}</Text><Text style={{ fontSize: 12, color: T.muted }}>{l}</Text>
          </View>
        ))}
      </Card>

      {active && (
        <Pressable onPress={() => router.push('/gym/workout')} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: GYM_COLOR }, shadow(T)]}>
          <Icon name="timer" size={22} color="#fff" />
          <View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12 }}>Workout in progress · {fmtDur(Date.now() - new Date(active.start).getTime())}</Text><Text style={{ color: '#fff', fontWeight: '900', fontSize: 17 }}>{active.name}</Text></View>
          <Text style={{ color: '#fff', fontWeight: '800' }}>Resume</Text><Icon name="chevron-right" color="#fff" />
        </Pressable>
      )}
      {!active && pt && (
        <Pressable onPress={() => startFromTemplate(pt)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 2, borderColor: tplColor(pt), backgroundColor: alpha(tplColor(pt), 0.1) }}>
          <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: tplColor(pt) }} />
          <View style={{ flex: 1 }}><Text style={{ color: T.muted, fontSize: 12 }}>Planned for today</Text><Text style={{ color: T.ink, fontWeight: '900', fontSize: 17 }}>{pt.name}</Text></View>
          <Text style={{ color: tplColor(pt), fontWeight: '800' }}>Start</Text><Icon name="chevron-right" color={tplColor(pt)} />
        </Pressable>
      )}

      {/* LIFT button */}
      <View style={{ alignItems: 'center', paddingVertical: 6 }}>
        <Pressable accessibilityLabel="Start a workout" onPress={() => router.push(active ? '/gym/workout' : '/gym/start')} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}>
          <View style={{ width: 200, height: 200, borderRadius: 100, padding: 8, borderWidth: 3, borderColor: alpha(GYM_COLOR, 0.35) }}>
            <LinearGradient colors={[mix(GYM_COLOR, '#ffffff', 0.15), GYM_COLOR, mix(GYM_COLOR, '#000000', 0.25)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={{ flex: 1, borderRadius: 100, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: mix(GYM_COLOR, '#000000', 0.4) }}>
              <Icon name="dumbbell" size={44} color="#fff" stroke={2.4} />
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 34, letterSpacing: 2 }}>LIFT</Text>
              <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12 }}>{active ? 'Resume workout' : 'Start a workout'}</Text>
            </LinearGradient>
          </View>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {([['list-checks', 'Templates', `${templateList(templates).length} saved · create new`, '/gym/templates'], ['network', 'Stats', 'PRs, history, badges', '/gym/stats']] as const).map(([icon, t, sub, href]) => (
          <Pressable key={t} onPress={() => router.push(href)} style={({ pressed }) => [{ flex: 1, padding: 14, borderRadius: 16, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, gap: 6, opacity: pressed ? 0.8 : 1 }, shadow(T)]}>
            <Icon name={icon} size={22} color={GYM_COLOR} />
            <Text style={{ fontWeight: '800', fontSize: 16, color: T.ink }}>{t}</Text>
            <Text style={{ fontSize: 12, color: T.muted }}>{sub}</Text>
          </Pressable>
        ))}
      </View>

      <GymCalendar onPlan={setPlanDay} />
      <PlanSheet day={planDay} onClose={() => setPlanDay(null)} />
    </Screen>
  );
}
