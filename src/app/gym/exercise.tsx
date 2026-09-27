import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { exAgg, GymHeader } from '@/components/GymParts';
import { Card, Screen } from '@/components/ui';
import { DAYS, fmtKg, MON } from '@/lib/dates';
import { useWorkouts } from '@/store/derived';
import { useTheme } from '@/theme/theme';

export default function ExerciseDetail() {
  const T = useTheme();
  const { name } = useLocalSearchParams<{ name: string }>();
  const ws = useWorkouts();
  const o = exAgg(ws).find(x => x.name === name);
  const hist = ws.filter(w => w.exercises.some(x => x.name === name));
  return (
    <Screen>
      <GymHeader title={name || 'Exercise'} />
      {o && (
        <Card style={{ flexDirection: 'row', padding: 0, gap: 0 }}>
          {([[o.sessions, 'Sessions'], [o.bestE ? fmtKg(o.bestE) : '–', 'Best E1RM kg'], [fmtKg(Math.round(o.vol)), 'kg lifted']] as const).map(([v, l], i) => (
            <View key={l} style={{ flex: 1, padding: 12, borderLeftWidth: i ? 1 : 0, borderColor: T.line }}><Text style={{ fontSize: 20, fontWeight: '900', color: T.ink }}>{v}</Text><Text style={{ fontSize: 12, color: T.muted }}>{l}</Text></View>
          ))}
        </Card>
      )}
      {hist.map(w => {
        const d = new Date(w.end!), x = w.exercises.find(x => x.name === name)!;
        return (
          <Card key={w.id} style={{ gap: 4 }}>
            <Text style={{ fontWeight: '800', color: T.ink }}>{DAYS[d.getDay()].slice(0, 3)} {d.getDate()} {MON[d.getMonth()]}</Text>
            <Text style={{ color: T.muted }}>{x.sets.filter(s => s.done).map(s => `${fmtKg(+s.kg)} × ${s.reps}`).join(', ')}</Text>
          </Card>
        );
      })}
    </Screen>
  );
}
