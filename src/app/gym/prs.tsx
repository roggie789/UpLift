import { Text, View } from 'react-native';
import { GymHeader } from '@/components/GymParts';
import { Card, Empty, Icon, Screen } from '@/components/ui';
import { fmtKg, MON } from '@/lib/dates';
import { e1, GYM_COLOR } from '@/lib/gym';
import { useWorkouts } from '@/store/derived';
import { alpha, useTheme } from '@/theme/theme';

export default function PRs() {
  const T = useTheme();
  const ws = useWorkouts();
  const names = [...new Set(ws.flatMap(w => w.exercises.map(x => x.name)))];
  const rows = names.map(n => {
    let bE = 0, bEd = '', bW = 0, bWs = '';
    ws.forEach(w => w.exercises.forEach(x => {
      if (x.name !== n) return;
      x.sets.forEach(s => { if (!s.done) return; const kg = +s.kg, r = +s.reps; if (r <= 12 && kg > 0 && e1(kg, r) > bE) { bE = e1(kg, r); bEd = w.end!; } if (kg > bW) { bW = kg; bWs = `${fmtKg(kg)} kg × ${r}`; } });
    }));
    return { n, bE, bEd, bWs };
  }).filter(r => r.bE || r.bWs).sort((a, b) => b.bEd.localeCompare(a.bEd));
  return (
    <Screen>
      <GymHeader title="Personal records" />
      {rows.length ? rows.map(r => {
        const d = r.bEd ? new Date(r.bEd) : null;
        return (
          <Card key={r.n} style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: alpha(GYM_COLOR, 0.12), alignItems: 'center', justifyContent: 'center' }}><Icon name="trophy" color={GYM_COLOR} /></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: T.ink }}>{r.n}</Text><Text style={{ fontSize: 12.5, color: T.muted }}>Heaviest {r.bWs || '–'}{d ? ` · best on ${d.getDate()} ${MON[d.getMonth()]}` : ''}</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ fontWeight: '900', fontSize: 18, color: T.ink }}>{fmtKg(r.bE)}</Text><Text style={{ fontSize: 11, color: T.muted }}>E1RM kg</Text></View>
          </Card>
        );
      }) : <Empty>Your best lifts appear here once you've finished a workout.</Empty>}
    </Screen>
  );
}
