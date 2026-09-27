import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { exAgg, GymHeader } from '@/components/GymParts';
import { Ring } from '@/components/game';
import { Card, Icon, Screen } from '@/components/ui';
import { fmtDur, fmtKg, keyOf, MON, MONTHS, pad, parse, today } from '@/lib/dates';
import { BADGES, GYM_COLOR, longestStreak, statsFor } from '@/lib/gym';
import { useWorkouts } from '@/store/derived';
import { useStore } from '@/store/store';
import { alpha, useTheme } from '@/theme/theme';

export default function Stats() {
  const T = useTheme();
  const ws = useWorkouts();
  const bwList = useStore(s => s.bw);
  const a = statsFor(ws), streak = longestStreak(ws);
  const bw = bwList.slice().sort((x, y) => y.d.localeCompare(x.d))[0];
  const prCount = ws.reduce((n, w) => n + (w.prs || []).length, 0), earned = BADGES.filter(b => b.test(ws)).length, exN = exAgg(ws).length;

  const t = today(), mk = keyOf(t).slice(0, 7), lm = new Date(t.getFullYear(), t.getMonth() - 1, 1), lk = `${lm.getFullYear()}-${pad(lm.getMonth() + 1)}`;
  const inM = (k: string) => ws.filter(w => keyOf(new Date(w.end!)).slice(0, 7) === k);
  const cur = statsFor(inM(mk)), last = statsFor(inM(lk));
  const num = (v: number) => { v = Math.round(v); return v >= 10000 ? `${(Math.round(v / 100) / 10).toLocaleString('en-GB')}k` : v.toLocaleString('en-GB'); };
  const hrs = (ms: number) => { const m = Math.round(ms / 60000); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ''}`; };
  const rows: [string, keyof typeof cur, (v: number) => string, string, string][] = [['Reps', 'reps', num, '', 'chevron-up'], ['Weight', 'vol', num, 'kg', 'dumbbell'], ['Time', 'time', hrs, '', 'timer'], ['Sessions', 'sessions', num, '', 'calendar-days'], ['Sets', 'sets', num, '', 'list-checks']];
  let beaten = 0;
  rows.forEach(([, k]) => { if (last[k] > 0 && cur[k] > last[k]) beaten++; });

  const menu: [string, string, string, string][] = [
    ['/gym/prs', 'trophy', 'PRs', `${prCount} set`],
    ['/gym/exercises', 'list-checks', 'By exercise', `${exN} exercise${exN === 1 ? '' : 's'}`],
    ['/gym/history', 'calendar-days', 'Workout history', `${ws.length} workout${ws.length === 1 ? '' : 's'}`],
    ['/gym/bodyweight', 'person-standing', 'Bodyweight', bw ? `${fmtKg(bw.kg)} kg on ${parse(bw.d).getDate()} ${MON[parse(bw.d).getMonth()]}` : 'Not logged yet'],
    ['/gym/badges', 'sparkles', 'Badges', `${earned} / ${BADGES.length} earned`],
  ];
  return (
    <Screen>
      <GymHeader title="Stats" />
      <Text style={{ fontSize: 19, fontWeight: '800', color: T.ink }}>All-time</Text>
      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 0, gap: 0 }}>
        {([[a.sessions, 'Sessions'], [a.sets.toLocaleString('en-GB'), 'Sets'], [a.reps.toLocaleString('en-GB'), 'Reps'], [fmtKg(Math.round(a.vol)), 'kg lifted'], [fmtDur(a.time), 'Time training'], [streak, 'Longest streak (days)']] as const).map(([v, l], i) => (
          <View key={l} style={{ width: '33.33%', padding: 12, borderLeftWidth: i % 3 ? 1 : 0, borderTopWidth: i >= 3 ? 1 : 0, borderColor: T.line }}>
            <Text style={{ fontSize: 20, fontWeight: '900', color: T.ink }}>{v}</Text><Text style={{ fontSize: 12, color: T.muted }}>{l}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: GYM_COLOR, textTransform: 'uppercase' }}>Monthly challenge</Text>
            <Text style={{ fontSize: 22, fontWeight: '900', color: T.ink }}>Beat {MONTHS[lm.getMonth()]}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ fontSize: 18, letterSpacing: 2 }}>{Array.from({ length: 5 }, (_, i) => <Text key={i} style={{ color: i < beaten ? '#E0AE2E' : T.cell }}>★</Text>)}</Text>
            <Text style={{ fontSize: 12, color: T.muted }}>{beaten} / 5 beaten</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {rows.map(([lbl, k, f, u, icon]) => {
            const c = cur[k], l = last[k], pct = l ? Math.min(100, (c / l) * 100) : 0, beat = l > 0 && c > l;
            return (
              <View key={lbl} style={{ alignItems: 'center', width: '19%', gap: 4 }}>
                <Ring size={58} pct={pct} color={beat ? '#E0AE2E' : GYM_COLOR} track={alpha(GYM_COLOR, 0.14)} stroke={6}>
                  <View style={{ alignItems: 'center' }}>
                    <Icon name={beat ? 'trophy' : icon} size={14} color={beat ? '#E0AE2E' : T.muted} />
                    <Text style={{ fontSize: 11, fontWeight: '900', color: T.ink }}>{l ? `${Math.round((c / l) * 100)}%` : '–'}</Text>
                  </View>
                </Ring>
                <Text style={{ fontSize: 12, fontWeight: '700', color: T.ink }}>{lbl}</Text>
                <Text style={{ fontSize: 10, color: T.muted, textAlign: 'center' }}>{f(c)}{u ? ` ${u}` : ''} / {l ? f(l) : '–'}</Text>
              </View>
            );
          })}
        </View>
        <Text style={{ fontSize: 12, color: T.faint, textAlign: 'center' }}>{MONTHS[t.getMonth()]} so far against {MONTHS[lm.getMonth()]}'s total. Fill a ring to beat it.</Text>
      </Card>

      <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
        {menu.map(([href, icon, title, sub], i) => (
          <Pressable key={href} onPress={() => router.push(href as never)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderColor: T.line, backgroundColor: pressed ? T.surface2 : 'transparent' })}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: alpha(GYM_COLOR, 0.12), alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={GYM_COLOR} /></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: T.ink }}>{title}</Text><Text style={{ fontSize: 12.5, color: T.muted }}>{sub}</Text></View>
            <Icon name="chevron-right" color={T.muted} />
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}
