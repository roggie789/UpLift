import { useState } from 'react';
import { Text, View } from 'react-native';
import { draftFromTemplate, GymHeader, startFromTemplate, TemplateEditor, type TplDraft } from '@/components/GymParts';
import { Btn, Card, Empty, Screen, useArm, useToast } from '@/components/ui';
import { GYM_COLOR, tplColor, tSets } from '@/lib/gym';
import { COLORS } from '@/lib/habits';
import { templateList, useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function Templates() {
  const T = useTheme();
  const toast = useToast();
  const templates = useStore(s => s.templates);
  const remove = useStore(s => s.removeTemplate);
  const ts = templateList(templates);
  const { armed, tap } = useArm();
  const [draft, setDraft] = useState<TplDraft | null>(null);
  return (
    <Screen>
      <GymHeader title="Templates" right={<Btn icon="plus" label="New" color={GYM_COLOR} onPress={() => setDraft({ name: '', color: COLORS[ts.length % COLORS.length], exercises: [] })} />} />
      {ts.length ? ts.map(t => (
        <Card key={t.id} style={{ borderLeftWidth: 5, borderLeftColor: tplColor(t) }}>
          <Text style={{ fontWeight: '900', fontSize: 17, color: T.ink }}>{t.name}</Text>
          {t.exercises.length ? (
            <View style={{ gap: 4 }}>
              {t.exercises.map((x, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tplColor(t) }} />
                  <Text style={{ flex: 1, color: T.ink }}>{x.name}</Text>
                  <Text style={{ fontSize: 12, color: T.muted }}>{tSets(x).length} set{tSets(x).length === 1 ? '' : 's'}</Text>
                </View>
              ))}
            </View>
          ) : <Text style={{ color: T.muted }}>No exercises</Text>}
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Btn small icon="dumbbell" label="Start" color={tplColor(t)} onPress={() => startFromTemplate(t)} />
            <Btn small kind="ghost" icon="pencil" label="Edit" onPress={() => setDraft(draftFromTemplate(t))} />
            <Btn small kind={armed === t.id ? 'danger' : 'ghost'} color={armed === t.id ? undefined : T.bad} icon="trash-2" label={armed === t.id ? 'Tap again' : ''}
              onPress={() => { if (tap(t.id)) { remove(t.id); toast(`Deleted ${t.name}.`); } }} />
          </View>
        </Card>
      )) : <Empty>No templates yet. Make one here, or save a finished workout as a template.</Empty>}
      <TemplateEditor draft={draft} onClose={() => setDraft(null)} />
    </Screen>
  );
}
