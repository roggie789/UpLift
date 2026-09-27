import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Emblem } from '@/components/game';
import { Momentum } from '@/components/Momentum';
import { Icon, Screen, shadow } from '@/components/ui';
import { DAYS, fmtNum, MONTHS, today } from '@/lib/dates';
import { nextRank, rankFor } from '@/lib/player';
import { usePlayer, useWorkouts } from '@/store/derived';
import { treeList, useStore } from '@/store/store';
import { alpha, mix, SEC, useTheme } from '@/theme/theme';

export default function Home() {
  const T = useTheme();
  const d = today();
  const { xp, L, balance } = usePlayer();
  const profile = useStore(s => s.profile);
  const habits = useStore(s => s.habits);
  const trees = useStore(s => s.trees);
  const workouts = useWorkouts();
  const rk = rankFor(L.L), nx = nextRank(L.L);
  const name = profile.name && profile.name !== 'You' ? profile.name : 'Player';
  const part = (v: number) => (xp.total ? (v / xp.total) * 100 : 0);
  const hList = useMemo(() => Object.values(habits), [habits]);
  const tList = useMemo(() => treeList(trees), [trees]);

  return (
    <Screen fab={false}>
      {/* header */}
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.muted, textTransform: 'uppercase' }}>{DAYS[d.getDay()]} {d.getDate()} {MONTHS[d.getMonth()]}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => router.push('/shop')} accessibilityLabel="Shop" style={[{ height: 38, paddingHorizontal: 12, borderRadius: 19, backgroundColor: T.ink, flexDirection: 'row', alignItems: 'center', gap: 6 }, shadow(T)]}>
              <Icon name="shopping-bag" size={17} color={T.bg} /><Text style={{ color: T.bg, fontWeight: '800' }}>Shop</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/shop')} accessibilityLabel={`${balance} Grit`} style={[{ height: 38, paddingHorizontal: 12, borderRadius: 19, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, flexDirection: 'row', alignItems: 'center', gap: 6 }, shadow(T)]}>
              <Icon name="coins" size={19} color="#E0AE2E" /><Text style={{ color: T.ink, fontWeight: '900', fontSize: 16 }}>{fmtNum(balance)}</Text>
            </Pressable>
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityLabel="Uplift XP">
          <Text style={{ fontSize: 50, fontWeight: '900', color: T.ink, letterSpacing: -1.5 }}>UPLIFT</Text>
          <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, backgroundColor: alpha(T.accent, 0.14) }}>
            <Text style={{ fontSize: 30, fontWeight: '900', color: T.accent }}>XP</Text>
          </View>
        </View>
      </View>

      {/* player card */}
      <LinearGradient colors={[T.hero1, T.hero2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 18, gap: 10, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Emblem rank={rk} size={74} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 2, color: rk.c1, textTransform: 'uppercase' }}>{rk.tier} · {rk.title}</Text>
            <Text numberOfLines={1} style={{ fontSize: 26, fontWeight: '900', color: '#fff' }}>{name}</Text>
            <Text style={{ fontSize: 14, color: 'rgba(244,242,237,.75)' }}>Level <Text style={{ fontSize: 20, fontWeight: '900', color: '#fff' }}>{L.L}</Text></Text>
          </View>
        </View>
        <View style={{ height: 12, borderRadius: 7, backgroundColor: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
          <LinearGradient colors={[T.accent, mix(T.accent, '#ffffff', 0.4)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${L.pct}%`, height: '100%' }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
          <Text style={{ color: 'rgba(244,242,237,.7)', fontSize: 12.5 }}><Text style={{ color: '#fff', fontWeight: '900', fontSize: 17 }}>{fmtNum(xp.total)}</Text> XP</Text>
          <Text style={{ color: 'rgba(244,242,237,.7)', fontSize: 12.5 }}>{fmtNum(L.need - L.into)} to Level {L.L + 1}{nx ? ` · ${nx.title} at ${nx.min}` : ''}</Text>
        </View>
        <View style={{ flexDirection: 'row', height: 4, borderRadius: 3, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,.1)' }}>
          <View style={{ width: `${part(xp.habits)}%`, backgroundColor: SEC.habits }} />
          <View style={{ width: `${part(xp.skills)}%`, backgroundColor: SEC.skills }} />
          <View style={{ width: `${part(xp.gym)}%`, backgroundColor: SEC.gym }} />
        </View>
      </LinearGradient>

      {/* section buttons */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 14, paddingVertical: 8 }}>
        {([['Skills', 'network', SEC.skills, '/skills'], ['Gym', 'dumbbell', SEC.gym, '/gym'], ['Habits', 'list-checks', SEC.habits, '/habits']] as const).map(([label, icon, c, href]) => (
          <Pressable key={label} accessibilityLabel={label} onPress={() => router.push(href)} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 10, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
            <View style={{ width: '100%', maxWidth: 130, aspectRatio: 1, borderRadius: 32, padding: 4, borderWidth: 2.5, borderColor: alpha(c, 0.5) }}>
              <LinearGradient colors={[mix(c, '#ffffff', 0.12), c, mix(c, '#000000', 0.2)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: mix(c, '#000000', 0.45), shadowColor: c, shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 }}>
                <Icon name={icon} size={46} color="#fff" stroke={2.2} />
              </LinearGradient>
            </View>
            <Text style={{ fontWeight: '800', fontSize: 16, color: T.ink }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Momentum habits={hList} trees={tList} workouts={workouts} />
    </Screen>
  );
}
