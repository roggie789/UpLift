import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Empty, Field, Icon, IconBtn, Muted, Sheet, Swatches, useToast } from '@/components/ui';
import { DAYS, fmtDur, fmtKg, keyOf, MON, MONTHS, parse, today } from '@/lib/dates';
import { EX_LIB, EX_MULT } from '@/lib/exercises';
import { e1, GYM_COLOR, planFor, tplColor, tSets } from '@/lib/gym';
import { COLORS } from '@/lib/habits';
import type { TargetSet, Template, Workout } from '@/lib/types';
import { useWorkouts } from '@/store/derived';
import { exercisesFromTemplate, templateList, useStore } from '@/store/store';
import { alpha, useTheme } from '@/theme/theme';

export function startFromTemplate(t: Template) {
  useStore.getState().startWorkout(t.name, exercisesFromTemplate(t), t);
  router.push('/gym/workout');
}

// ---------- exercise picker ----------
const GROUPS = ['All', 'Chest', 'Shoulders', 'Triceps', 'Back', 'Biceps', 'Legs'] as const;
export function ExercisePicker({ visible, onClose, onPick }: { visible: boolean; onClose: () => void; onPick: (name: string) => void }) {
  const T = useTheme();
  const ws = useWorkouts();
  const templates = useStore(s => s.templates);
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('All');
  useEffect(() => { if (visible) { setQ(''); setGroup('All'); } }, [visible]);
  const mine = useMemo(() => [...new Set([...ws.flatMap(w => w.exercises.map(x => x.name)), ...Object.values(templates).flatMap(t => t.exercises.map(x => x.name))])].filter(n => !(n in EX_MULT)), [ws, templates]);
  const qq = q.trim().toLowerCase();
  const groups: [string, [string, number][]][] = [['Yours', mine.map(n => [n, 1] as [string, number])], ...(Object.entries(EX_LIB) as [string, [string, number][]][])];
  const exact = [...Object.keys(EX_MULT), ...mine].some(n => n.toLowerCase() === qq);
  return (
    <Sheet visible={visible} onClose={onClose} title="Add exercise">
      <TextInput value={q} onChangeText={setQ} placeholder="Search exercises" placeholderTextColor={T.faint} autoCorrect={false}
        style={{ height: 44, borderRadius: 12, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface2, paddingHorizontal: 12, color: T.ink, fontSize: 15 }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {GROUPS.map(g => (
          <Pressable key={g} onPress={() => setGroup(g)} style={{ paddingHorizontal: 12, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: group === g ? T.ink : T.surface2 }}>
            <Text style={{ color: group === g ? T.bg : T.ink, fontWeight: '700', fontSize: 13 }}>{g}</Text>
          </Pressable>
        ))}
      </View>
      <View>
        {!!qq && !exact && (
          <Pressable onPress={() => onPick(q.trim())} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12, borderBottomWidth: 1, borderColor: T.line }}>
            <Icon name="plus" size={16} color={GYM_COLOR} /><Text style={{ flex: 1, color: GYM_COLOR, fontWeight: '700' }}>Add “{q.trim()}” as a custom exercise</Text><Text style={{ color: T.muted }}>×1.00</Text>
          </Pressable>
        )}
        {groups.filter(([g]) => group === 'All' || group === g).map(([g, l]) => {
          const f = l.filter(([n]) => !qq || n.toLowerCase().includes(qq));
          if (!f.length) return null;
          return (
            <View key={g}>
              <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: T.muted, textTransform: 'uppercase', marginTop: 12, marginBottom: 4 }}>{g}</Text>
              {f.map(([n, m]) => (
                <Pressable key={n} onPress={() => onPick(n)} style={({ pressed }) => ({ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderColor: T.line, opacity: pressed ? 0.6 : 1 })}>
                  <Text style={{ color: T.ink, flex: 1 }}>{n}</Text><Text style={{ color: T.muted }}>×{m.toFixed(2)}</Text>
                </Pressable>
              ))}
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

// ---------- template editor ----------
export type TplDraft = { id?: string; name: string; color: string; exercises: { name: string; sets: TargetSet[] }[] };
export const draftFromTemplate = (t: Template): TplDraft => ({ id: t.id, name: t.name, color: tplColor(t), exercises: t.exercises.map(x => ({ name: x.name, sets: tSets(x).map(s => ({ ...s })) })) });
export const draftFromWorkout = (w: Workout, name = w.name): TplDraft => ({ name, color: w.color || COLORS[0], exercises: w.exercises.map(x => ({ name: x.name, sets: x.sets.filter(s => s.done).map(s => ({ kg: s.kg, reps: s.reps })) })) });
export function TemplateEditor({ draft, onClose }: { draft: TplDraft | null; onClose: () => void }) {
  const T = useTheme();
  const toast = useToast();
  const save = useStore(s => s.saveTemplate);
  const [k, setK] = useState<TplDraft>({ name: '', color: COLORS[0], exercises: [] });
  const [err, setErr] = useState(false);
  const [picker, setPicker] = useState(false);
  useEffect(() => { if (draft) { setK(JSON.parse(JSON.stringify(draft))); setErr(false); } }, [draft]);
  const upd = (fn: (d: TplDraft) => void) => { const d: TplDraft = JSON.parse(JSON.stringify(k)); fn(d); setK(d); };
  const num = (v: string): number | '' => (v.trim() === '' ? '' : Number(v.replace(',', '.')) || 0);
  return (
    <>
      <Sheet visible={!!draft && !picker} onClose={onClose} title={k.id ? 'Edit template' : 'New template'}
        footer={<><Btn kind="ghost" label="Cancel" onPress={onClose} /><Btn label="Save template" color={GYM_COLOR} onPress={() => {
          const name = k.name.trim(); if (!name) { setErr(true); return; }
          save({ name, color: k.color, exercises: k.exercises }, k.id); onClose(); toast(`Saved template ${name}.`);
        }} /></>}>
        <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: T.ink }}>Colour</Text><Swatches colors={COLORS} value={k.color} onChange={color => setK({ ...k, color })} /></View>
        <Field label="Name" value={k.name} maxLength={40} placeholder="e.g. Push day" error={err ? 'Give the template a name.' : undefined} onChangeText={name => { setK({ ...k, name }); setErr(false); }} />
        <View style={{ gap: 10 }}>
          <Text style={{ fontWeight: '700', color: T.ink }}>Exercises</Text>
          <Muted>Set a target weight and reps, or leave them blank. When you start the workout, your last values show first.</Muted>
          {k.exercises.map((x, i) => (
            <View key={i} style={{ borderWidth: 1, borderColor: T.line, borderRadius: 14, padding: 12, gap: 8, backgroundColor: T.surface2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ flex: 1, fontWeight: '800', color: T.ink }}>{x.name}</Text>
                <Pressable onPress={() => upd(d => { d.exercises.splice(i, 1); })} accessibilityLabel={`Remove ${x.name}`} hitSlop={8}><Icon name="trash-2" size={17} color={T.muted} /></Pressable>
              </View>
              {x.sets.map((st, si) => (
                <View key={si} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ width: 22, color: T.muted, fontWeight: '700' }}>{si + 1}</Text>
                  <SetInput value={st.kg} placeholder="kg" decimal onChange={v => upd(d => { d.exercises[i].sets[si].kg = num(v); })} />
                  <SetInput value={st.reps} placeholder="reps" onChange={v => upd(d => { d.exercises[i].sets[si].reps = num(v); })} />
                  <Pressable onPress={() => upd(d => { d.exercises[i].sets.splice(si, 1); if (!d.exercises[i].sets.length) d.exercises[i].sets.push({ kg: '', reps: '' }); })} accessibilityLabel={`Remove set ${si + 1}`} hitSlop={8}><Icon name="x" size={17} color={T.muted} /></Pressable>
                </View>
              ))}
              <Pressable onPress={() => upd(d => { const L = d.exercises[i].sets; const last = L[L.length - 1]; L.push(last ? { ...last } : { kg: '', reps: '' }); })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="plus" size={15} color={GYM_COLOR} /><Text style={{ color: GYM_COLOR, fontWeight: '700' }}>Add set</Text>
              </Pressable>
            </View>
          ))}
          <Btn kind="ghost" icon="plus" label="Add exercise" onPress={() => setPicker(true)} />
        </View>
      </Sheet>
      <ExercisePicker visible={picker} onClose={() => setPicker(false)} onPick={n => { upd(d => { d.exercises.push({ name: n, sets: [{ kg: '', reps: '' }, { kg: '', reps: '' }, { kg: '', reps: '' }] }); }); setPicker(false); }} />
    </>
  );
}
export function SetInput({ value, placeholder, onChange, decimal, readOnly }: { value: number | ''; placeholder: string; onChange: (v: string) => void; decimal?: boolean; readOnly?: boolean }) {
  const T = useTheme();
  const [txt, setTxt] = useState(value === '' ? '' : String(value));
  useEffect(() => { const n = txt.trim() === '' ? '' : Number(txt.replace(',', '.')); if (n !== value) setTxt(value === '' ? '' : String(value)); }, [value]);
  return (
    <TextInput value={txt} editable={!readOnly} placeholder={placeholder} placeholderTextColor={T.faint} keyboardType={decimal ? 'decimal-pad' : 'number-pad'} selectTextOnFocus
      onChangeText={v => { setTxt(v); onChange(v); }}
      style={{ flex: 1, minWidth: 0, height: 40, borderRadius: 10, textAlign: 'center', fontSize: 16, fontWeight: '700', color: T.ink, backgroundColor: readOnly ? 'transparent' : T.surface, borderWidth: 1, borderColor: readOnly ? 'transparent' : T.line }} />
  );
}

// ---------- plan sheet ----------
export function PlanSheet({ day, onClose }: { day: string | null; onClose: () => void }) {
  const T = useTheme();
  const toast = useToast();
  const plan = useStore(s => s.plan);
  const setPlan = useStore(s => s.setPlan);
  const templates = useStore(s => s.templates);
  const ws = useWorkouts();
  const ts = templateList(templates);
  const [pick, setPick] = useState<string | null>(null);
  const [weekly, setWeekly] = useState(false);
  useEffect(() => {
    if (!day) return;
    const dow = String(parse(day).getDay());
    const w = plan.weekly[dow];
    setPick(planFor(plan, day));
    setWeekly(!(day in plan.dates) && !!w && day >= w.from);
  }, [day]);
  if (!day) return <Sheet visible={false} onClose={onClose} title=""><View /></Sheet>;
  const d = parse(day), dow = String(d.getDay()), dayName = DAYS[d.getDay()];
  const done = ws.filter(w => keyOf(new Date(w.end!)) === day);
  const save = () => {
    const p = JSON.parse(JSON.stringify(plan)) as typeof plan;
    if (!pick) return onClose();
    if (weekly) { p.weekly[dow] = { id: pick, from: day }; Object.keys(p.dates).forEach(k => { if (k >= day && parse(k).getDay() === d.getDay()) delete p.dates[k]; }); }
    else {
      p.dates[day] = pick;
      const w = p.weekly[dow];
      if (w && w.from === day) { delete p.weekly[dow]; }
    }
    setPlan(p); onClose(); toast(`Planned ${templates[pick]?.name}${weekly ? ` every ${dayName}` : ''}.`);
  };
  const clear = () => {
    const p = JSON.parse(JSON.stringify(plan)) as typeof plan;
    if (weekly && p.weekly[dow]) delete p.weekly[dow];
    const w = p.weekly[dow];
    if (w && day >= w.from) p.dates[day] = null; else delete p.dates[day];
    setPlan(p); onClose(); toast('Plan removed.');
  };
  return (
    <Sheet visible onClose={onClose} eyebrow={`${dayName} ${d.getDate()} ${MONTHS[d.getMonth()]}`} title="Plan a workout"
      footer={<>
        {planFor(plan, day) && <Btn kind="ghost" color={T.bad} icon="trash-2" label={`Remove${weekly ? ' weekly' : ''} plan`} onPress={clear} style={{ marginRight: 'auto' }} />}
        <Btn kind="ghost" label="Cancel" onPress={onClose} />
        {ts.length > 0 && <Btn label="Save" color={GYM_COLOR} onPress={save} />}
      </>}>
      {done.length > 0 && (
        <Pressable onPress={() => { onClose(); router.push('/gym/history'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: alpha(T.good, 0.12) }}>
          <Icon name="check" color={T.good} /><Text style={{ flex: 1, color: T.ink }}>You've already trained today: {done.map(w => w.name).join(', ')}</Text><Icon name="chevron-right" color={T.muted} />
        </Pressable>
      )}
      {ts.length ? (
        <>
          <View style={{ gap: 8 }}>
            {ts.map(t => (
              <Pressable key={t.id} onPress={() => setPick(t.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: pick === t.id ? 2 : 1, borderColor: pick === t.id ? tplColor(t) : T.line, backgroundColor: pick === t.id ? alpha(tplColor(t), 0.1) : T.surface }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: tplColor(t) }} />
                <Text style={{ flex: 1, fontWeight: '700', color: T.ink }}>{t.name}</Text>
                {pick === t.id && <Icon name="check" color={tplColor(t)} />}
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setWeekly(!weekly)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: weekly ? GYM_COLOR : T.line, backgroundColor: weekly ? GYM_COLOR : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{weekly && <Icon name="check" size={14} color="#fff" stroke={3} />}</View>
            <Text style={{ color: T.ink, fontWeight: '600' }}>Repeat every {dayName}</Text>
          </Pressable>
        </>
      ) : (
        <Empty action={<Btn label="Go to templates" color={GYM_COLOR} onPress={() => { onClose(); router.push('/gym/templates'); }} />}>Make a template first, then you can plan it into your calendar.</Empty>
      )}
    </Sheet>
  );
}

// ---------- calendar ----------
export function GymCalendar({ onPlan }: { onPlan: (k: string) => void }) {
  const T = useTheme();
  const ws = useWorkouts();
  const plan = useStore(s => s.plan);
  const templates = useStore(s => s.templates);
  const [off, setOff] = useState(0);
  const t = today(), tk = keyOf(t), m = new Date(t.getFullYear(), t.getMonth() + off, 1);
  const lead = (m.getDay() + 6) % 7, dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const byDay: Record<string, Workout[]> = {};
  ws.forEach(w => { const k = keyOf(new Date(w.end!)); (byDay[k] = byDay[k] || []).push(w); });
  let n = 0, planned = 0;
  const used = new Set<string>();
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < lead; i++) cells.push(<View key={`b${i}`} style={{ width: '14.2857%', aspectRatio: 1 }} />);
  for (let i = 1; i <= dim; i++) {
    const d = new Date(m.getFullYear(), m.getMonth(), i), k = keyOf(d), dw = byDay[k] || [], fut = k > tk, isT = k === tk;
    const pid = planFor(plan, k), pt = pid ? templates[pid] : undefined;
    if (dw.length) n++;
    let bg = 'transparent', fg = fut ? T.ink : T.muted, border = 'transparent', dashed = false, letter = '', press: (() => void) | null = null;
    if (dw.length) { const w = dw[0]; const c = w.color || (w.tplId && templates[w.tplId] ? tplColor(templates[w.tplId]) : GYM_COLOR); used.add(w.tplId || '_free'); bg = c; fg = '#fff'; press = isT ? () => onPlan(k) : () => router.push('/gym/history'); }
    else if (pt && (fut || isT)) { planned++; used.add(pid!); border = tplColor(pt); dashed = true; fg = tplColor(pt); letter = pt.name.slice(0, 1).toUpperCase(); press = () => onPlan(k); }
    else if (pt && !fut) { used.add(pid!); bg = alpha(tplColor(pt), 0.15); fg = T.faint; }
    else if (fut || isT) press = () => onPlan(k);
    cells.push(
      <View key={k} style={{ width: '14.2857%', aspectRatio: 1, padding: 3 }}>
        <Pressable disabled={!press} onPress={press || undefined} accessibilityLabel={`${i} ${MON[m.getMonth()]}${dw.length ? ': ' + dw.map(w => w.name).join(', ') : pt ? `: ${pt.name} planned` : ''}`}
          style={{ flex: 1, borderRadius: 10, backgroundColor: bg, borderWidth: isT ? 2 : dashed ? 1.5 : 0, borderStyle: dashed ? 'dashed' : 'solid', borderColor: isT ? T.ink : border, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: fg, fontWeight: dw.length || isT ? '800' : '600', fontSize: 13 }}>{i}</Text>
          {!!letter && <Text style={{ position: 'absolute', bottom: 1, fontSize: 8, fontWeight: '900', color: fg }}>{letter}</Text>}
        </Pressable>
      </View>,
    );
  }
  const past = off < 0 ? dim : t.getDate();
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBtn size={32} name="chevron-left" label="Previous month" onPress={() => setOff(off - 1)} />
        <Text style={{ fontWeight: '800', fontSize: 16, color: T.ink }}>{MONTHS[m.getMonth()]} {m.getFullYear()}</Text>
        <IconBtn size={32} name="chevron-right" label="Next month" onPress={() => setOff(off + 1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => <Text key={i} style={{ width: '14.2857%', textAlign: 'center', fontSize: 11, fontWeight: '800', color: T.faint }}>{x}</Text>)}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{cells}</View>
      {used.size > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {[...used].map(id => {
            const tp = templates[id];
            if (id !== '_free' && !tp) return null;
            return <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: id === '_free' ? GYM_COLOR : tplColor(tp) }} /><Text style={{ fontSize: 12, color: T.muted }}>{id === '_free' ? 'Freestyle' : tp!.name}</Text></View>;
          })}
        </View>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: T.muted, fontSize: 13 }}>{off > 0 ? `${planned} planned` : `${n} of ${past} days trained${planned ? ` · ${planned} planned` : ''}`}</Text>
        <Pressable onPress={() => router.push('/gym/history')} style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: GYM_COLOR, fontWeight: '700' }}>History</Text><Icon name="chevron-right" size={16} color={GYM_COLOR} /></Pressable>
      </View>
      <Text style={{ fontSize: 12, color: T.faint, textAlign: 'center' }}>Tap today or a future day to plan a workout.</Text>
    </Card>
  );
}

// ---------- history card ----------
export function HistCard({ w, onSaveTemplate }: { w: Workout; onSaveTemplate: (w: Workout) => void }) {
  const T = useTheme();
  const [open, setOpen] = useState(false);
  const d = new Date(w.end!);
  return (
    <Card>
      <Pressable onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityState={{ expanded: open }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: alpha(w.color || GYM_COLOR, 0.15), alignItems: 'center', justifyContent: 'center' }}><Icon name="dumbbell" color={w.color || GYM_COLOR} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', color: T.ink }}>{w.name}</Text>
          <Muted style={{ fontSize: 12.5 }}>{DAYS[d.getDay()].slice(0, 3)} {d.getDate()} {MON[d.getMonth()]} · {fmtDur(new Date(w.end!).getTime() - new Date(w.start).getTime())} · {w.sets} sets · {fmtKg(w.volume || 0)} kg</Muted>
        </View>
        <View style={{ alignItems: 'flex-end' }}><Text style={{ fontWeight: '900', fontSize: 18, color: GYM_COLOR }}>{w.xp}</Text><Text style={{ fontSize: 11, color: T.muted }}>XP</Text></View>
      </Pressable>
      {(w.prs || []).length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {w.prs!.map((p, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: alpha('#E0AE2E', 0.15) }}><Icon name="trophy" size={12} color="#B8860B" /><Text style={{ fontSize: 12, color: T.ink }}>{p.name}: {p.label}</Text></View>)}
        </View>
      )}
      {open && (
        <View style={{ gap: 8, borderTopWidth: 1, borderColor: T.line, paddingTop: 10 }}>
          {w.exercises.map((x, i) => (
            <View key={i}><Text style={{ fontWeight: '700', color: T.ink }}>{x.name}</Text><Muted>{x.sets.filter(s => s.done).map(s => `${fmtKg(+s.kg)}×${s.reps}`).join(', ') || 'No sets'}</Muted></View>
          ))}
          <Btn small kind="ghost" icon="list-checks" label="Save as template" onPress={() => onSaveTemplate(w)} style={{ alignSelf: 'flex-start' }} />
        </View>
      )}
    </Card>
  );
}

// ---------- per-exercise aggregate ----------
export type ExAgg = { name: string; sessions: number; sets: number; reps: number; vol: number; bestE: number; last: string };
export function exAgg(ws: Workout[]): ExAgg[] {
  const m: Record<string, ExAgg> = {};
  ws.forEach(w => w.exercises.forEach(x => {
    const o = m[x.name] || (m[x.name] = { name: x.name, sessions: 0, sets: 0, reps: 0, vol: 0, bestE: 0, last: '' });
    o.sessions++; if (w.end! > o.last) o.last = w.end!;
    x.sets.forEach(s => { if (!s.done) return; const kg = +s.kg || 0, r = +s.reps || 0; o.sets++; o.reps += r; o.vol += kg * r; if (r <= 12 && kg > 0) o.bestE = Math.max(o.bestE, e1(kg, r)); });
  }));
  return Object.values(m);
}

export function GymHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  const T = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconBtn name="chevron-left" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/gym'))} />
      <Text numberOfLines={1} style={{ flex: 1, fontSize: 26, fontWeight: '900', color: T.ink }}>{title}</Text>
      {right}
    </View>
  );
}
