import { Text, View } from 'react-native';
import { GymHeader } from '@/components/GymParts';
import { Icon, Screen } from '@/components/ui';
import { BADGES, GYM_COLOR } from '@/lib/gym';
import { useWorkouts } from '@/store/derived';
import { alpha, useTheme } from '@/theme/theme';

export default function Badges() {
  const T = useTheme();
  const ws = useWorkouts();
  return (
    <Screen>
      <GymHeader title="Badges" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {BADGES.map(b => {
          const on = b.test(ws);
          return (
            <View key={b.id} style={{ width: '31.5%', alignItems: 'center', gap: 6, padding: 12, borderRadius: 16, backgroundColor: on ? alpha(GYM_COLOR, 0.1) : T.surface, borderWidth: 1, borderColor: on ? GYM_COLOR : T.line, opacity: on ? 1 : 0.55 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: on ? GYM_COLOR : T.cell, alignItems: 'center', justifyContent: 'center' }}><Icon name={b.icon} size={22} color={on ? '#fff' : T.muted} /></View>
              <Text style={{ fontWeight: '800', color: T.ink, textAlign: 'center', fontSize: 13 }}>{b.name}</Text>
              <Text style={{ fontSize: 11, color: T.muted, textAlign: 'center' }}>{b.desc}</Text>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}
