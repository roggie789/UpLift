import { useState } from 'react';
import { draftFromWorkout, GymHeader, HistCard, TemplateEditor, type TplDraft } from '@/components/GymParts';
import { Empty, Screen } from '@/components/ui';
import { useWorkouts } from '@/store/derived';

export default function History() {
  const ws = useWorkouts();
  const [draft, setDraft] = useState<TplDraft | null>(null);
  return (
    <Screen>
      <GymHeader title="Workout history" />
      {ws.length ? ws.map(w => <HistCard key={w.id} w={w} onSaveTemplate={x => setDraft(draftFromWorkout(x))} />) : <Empty>Finished workouts show up here.</Empty>}
      <TemplateEditor draft={draft} onClose={() => setDraft(null)} />
    </Screen>
  );
}
