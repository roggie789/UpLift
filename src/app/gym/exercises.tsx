import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { exAgg, GymHeader } from '@/components/GymParts';
import { Empty, Screen, Seg } from '@/components/ui';
import { fmtKg } from '@/lib/dates';
import { useWorkouts } from '@/store/derived';
import { useTheme } from '@/theme/theme';

type Sort = 'recent' | 'volume' | 'sessions' | 'name';
export default function Exercises() {
  const T = useTheme();
  const ws = useWorkouts();
  const [sort, setSort] = useState<Sort>('recent');
  const L = exAgg(ws).sort((a, b) => (sort === 'recent' ? b.last.localeCompare(a.last) : sort === 'volume' ? b.vol - a.vol : sort === 'sessions' ? b.sessions - a.sessions : a.name.localeCompare(b.name)));
  return (
    <Screen>
      <GymHeader title="By exercise" />
      <Seg value={sort} onChange={setSort} options={[['recent', 'Recent'], ['volume', 'Volume'], ['sessions', 'Sessions'], ['name', 'A–Z']]} />
      {L.length ? L.map(o => (
        <Pressable key={o.name} onPress={() => router.push({ pathname: '/gym/exercise', params: { name: o.name } })}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 16, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line }}>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: T.ink }}>{o.name}</Text><Text style={{ fontSize: 12.5, color: T.muted }}>{o.sessions} session{o.sessions === 1 ? '' : 's'} · {o.sets} sets · {fmtKg(Math.round(o.vol))} kg</Text></View>
          <View style={{ alignItems: 'flex-end' }}><Text style={{ fontWeight: '900', fontSize: 17, color: T.ink }}>{o.bestE ? fmtKg(o.bestE) : '–'}</Text><Text style={{ fontSize: 11, color: T.muted }}>E1RM kg</Text></View>
        </Pressable>
      )) : <Empty>Exercises you've logged show up here.</Empty>}
    </Screen>
  );
}
