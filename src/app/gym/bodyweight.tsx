import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { GymHeader } from '@/components/GymParts';
import { Btn, Card, Icon, Muted, Screen, useToast } from '@/components/ui';
import { DAYS, fmtKg, MON, parse } from '@/lib/dates';
import { GYM_COLOR } from '@/lib/gym';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Bodyweight() {
  const T = useTheme();
  const toast = useToast();
  const bw = useStore(s => s.bw);
  const log = useStore(s => s.logBodyweight);
  const del = useStore(s => s.deleteBodyweight);
  const [v, setV] = useState('');
  const L = bw.slice().sort((a, b) => b.d.localeCompare(a.d));
  const add = () => { const kg = parseFloat(v.replace(',', '.')); if (!(kg > 0)) { toast('Enter your bodyweight in kg.'); return; } log(kg); setV(''); toast(`Logged ${fmtKg(kg)} kg.`); };
  return (
    <Screen>
      <GymHeader title="Bodyweight" />
      <Card>
        <Text style={{ fontWeight: '700', color: T.ink }}>Today's bodyweight (kg)</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={v} onChangeText={setV} keyboardType="decimal-pad" placeholder={L[0] ? fmtKg(L[0].kg) : 'e.g. 80'} placeholderTextColor={T.faint} onSubmitEditing={add}
            style={{ flex: 1, height: 44, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface2, paddingHorizontal: 12, color: T.ink, fontSize: 16 }} />
          <Btn label="Log" color={GYM_COLOR} onPress={add} />
        </View>
        <Muted style={{ fontSize: 12.5 }}>Lift-offs and friend rankings will use your bodyweight to level the playing field.</Muted>
      </Card>
      {L.map((e, i) => {
        const d = parse(e.d), prev = L[i + 1], diff = prev ? e.kg - prev.kg : 0;
        return (
          <Card key={e.d} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
            <Text style={{ flex: 1, color: T.ink }}>{DAYS[d.getDay()].slice(0, 3)} {d.getDate()} {MON[d.getMonth()]} {d.getFullYear()}</Text>
            <Text style={{ fontWeight: '900', color: T.ink }}>{fmtKg(e.kg)} kg</Text>
            {!!(prev && diff) && <Text style={{ fontSize: 12, fontWeight: '700', color: diff > 0 ? T.warn : T.good }}>{diff > 0 ? '+' : ''}{fmtKg(diff)}</Text>}
            <Pressable onPress={() => del(e.d)} accessibilityLabel="Delete entry" hitSlop={8}><Icon name="x" size={16} color={T.muted} /></Pressable>
          </Card>
        );
      })}
    </Screen>
  );
}
