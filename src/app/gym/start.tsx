import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { GymHeader, startFromTemplate } from '@/components/GymParts';
import { Btn, Empty, Icon, Screen } from '@/components/ui';
import { GYM_COLOR, tplColor } from '@/lib/gym';
import { templateList, useStore } from '@/store/store';
import { alpha, useTheme } from '@/theme/theme';

export default function Start() {
  const T = useTheme();
  const templates = useStore(s => s.templates);
  const start = useStore(s => s.startWorkout);
  const ts = templateList(templates);
  return (
    <Screen>
      <GymHeader title="Start a workout" />
      <Pressable onPress={() => { start('Freestyle workout', []); router.replace('/gym/workout'); }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, backgroundColor: alpha(GYM_COLOR, 0.1), borderWidth: 2, borderColor: GYM_COLOR }}>
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: GYM_COLOR, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={22} color="#fff" /></View>
        <View style={{ flex: 1 }}><Text style={{ fontWeight: '900', fontSize: 17, color: T.ink }}>Freestyle</Text><Text style={{ color: T.muted }}>Add exercises as you go</Text></View>
        <Icon name="chevron-right" color={T.muted} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontSize: 19, fontWeight: '800', color: T.ink }}>From a template</Text>
        <Btn small kind="ghost" icon="pencil" label="Manage" onPress={() => router.push('/gym/templates')} />
      </View>
      {ts.length ? ts.map(t => (
        <Pressable key={t.id} onPress={() => { router.back(); startFromTemplate(t); }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line }}>
          <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: tplColor(t) }} />
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: T.ink }}>{t.name}</Text><Text numberOfLines={2} style={{ color: T.muted, fontSize: 13 }}>{t.exercises.map(x => x.name).join(' · ') || 'No exercises'}</Text></View>
          <Icon name="chevron-right" color={T.muted} />
        </Pressable>
      )) : <Empty>No templates yet. Finish a workout and save it as a template, or make one in Templates.</Empty>}
    </Screen>
  );
}
