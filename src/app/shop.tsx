import { Text, View } from 'react-native';
import { Btn, Card, Icon, Muted, Screen, SubHeader, useArm, useToast } from '@/components/ui';
import { fmtNum } from '@/lib/dates';
import { GRIT, SKINS, skinOwned } from '@/lib/player';
import { usePlayer } from '@/store/derived';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Shop() {
  const T = useTheme();
  const toast = useToast();
  const { balance, L } = usePlayer();
  const grit = useStore(s => s.grit);
  const buy = useStore(s => s.buySkin);
  const equip = useStore(s => s.equipSkin);
  const { armed, tap } = useArm();
  return (
    <Screen>
      <SubHeader title="Shop" right={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface }}>
          <Icon name="coins" size={18} color="#E0AE2E" /><Text style={{ fontWeight: '900', color: T.ink }}>{fmtNum(balance)}</Text>
        </View>} />
      <Card style={{ gap: 4 }}>
        <Text style={{ fontWeight: '800', color: T.ink }}>How to earn Grit</Text>
        <Muted>Habit tick +{GRIT.tick} · Skill vote +{GRIT.vote} · Workout +{GRIT.workout} (+{GRIT.pr} per PR) · Level up +{GRIT.level}</Muted>
      </Card>
      <Text style={{ fontSize: 19, fontWeight: '800', color: T.ink }}>Themes</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {SKINS.map(s => {
          const own = skinOwned(s.id, grit, L.L), on = grit.skin === s.id || (s.id === 'default' && !grit.skin);
          const price = s.price || 0;
          return (
            <View key={s.id} style={{ width: '47.5%', borderRadius: 16, overflow: 'hidden', backgroundColor: T.surface, borderWidth: on ? 2 : 1, borderColor: on ? T.accent : T.line }}>
              <View style={{ height: 96, backgroundColor: s.sw[0], alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: '70%', height: '60%', borderRadius: 10, backgroundColor: s.sw[1], padding: 8, justifyContent: 'center', gap: 5 }}>
                  <View style={{ height: 6, width: '50%', borderRadius: 3, backgroundColor: s.sw[2] }} />
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: s.sw[3], opacity: 0.8 }} />
                  <View style={{ height: 6, width: '70%', borderRadius: 3, backgroundColor: s.sw[3], opacity: 0.8 }} />
                </View>
                {!own && <View style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(0,0,0,.55)', alignItems: 'center', justifyContent: 'center' }}><Icon name={s.level ? 'crown' : 'lock'} size={15} color="#fff" /></View>}
              </View>
              <View style={{ padding: 12, gap: 2 }}>
                <Text style={{ fontWeight: '800', color: T.ink }}>{s.name}</Text>
                <Muted style={{ fontSize: 12 }}>{s.desc}</Muted>
                {!own && !s.level && balance < price && <Text style={{ fontSize: 12, fontWeight: '700', color: '#C8930F' }}>{fmtNum(price - balance)} more Grit</Text>}
              </View>
              <View style={{ padding: 12, paddingTop: 0 }}>
                {on ? <Text style={{ fontWeight: '800', color: T.accent }}>✓ Equipped</Text>
                  : own ? <Btn small label="Equip" onPress={() => { equip(s.id); toast('Theme equipped.'); }} />
                  : s.level ? <Text style={{ fontWeight: '700', color: T.muted }}>🔒 Level {s.level}</Text>
                  : <Btn small icon="coins" label={armed === s.id ? `Buy for ${price}?` : fmtNum(price)} color={armed === s.id ? T.good : undefined} disabled={balance < price}
                      onPress={() => { if (tap(s.id)) { buy(s.id, price); toast(`Unlocked ${s.name}. It's on now.`); } }} />}
              </View>
            </View>
          );
        })}
      </View>
      <Muted style={{ textAlign: 'center' }}>Themes are cosmetic only. They change colours, never your XP.</Muted>
    </Screen>
  );
}
