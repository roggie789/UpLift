import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, Pressable, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Confetti } from '@/components/game';
import { ExercisePicker, SetInput, TemplateEditor, draftFromWorkout, type TplDraft } from '@/components/GymParts';
import { Btn, Card, Empty, Icon, Muted, Screen, Sheet, useArm, useToast } from '@/components/ui';
import { fmtDur, fmtKg } from '@/lib/dates';
import { EX_GROUP } from '@/lib/exercises';
import { bestE1, GYM_COLOR, lastSets, workoutCalc, type Badge } from '@/lib/gym';
import type { SetRow, WExercise, Workout } from '@/lib/types';
import { useWorkouts } from '@/store/derived';
import { newExercise, useStore } from '@/store/store';
import { alpha, useTheme } from '@/theme/theme';

const isAutoBlank = (s?: SetRow) => !!s && !!s.auto && !s.done && s.kg === '' && s.reps === '';
function ensureTrailing(x: WExercise) {
  const L = x.sets;
  while (L.length >= 2 && isAutoBlank(L[L.length - 1]) && isAutoBlank(L[L.length - 2])) L.pop();
  if (!isAutoBlank(L[L.length - 1])) L.push({ kg: '', reps: '', done: false, auto: true });
}
const normalise = (w: Workout) => { w.exercises.forEach(ensureTrailing); return w; };

export default function WorkoutScreen() {
  const T = useTheme();
  const toast = useToast();
  const active = useStore(s => s.active);
  const updateActive = useStore(s => s.updateActive);
  const discard = useStore(s => s.discardWorkout);
  const finish = useStore(s => s.finishWorkout);
  const ws = useWorkouts();
  const { armed, tap } = useArm();
  const [picker, setPicker] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState<{ w: Workout; badges: Badge[] } | null>(null);
  const [, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick(t => t + 1), 15000); return () => clearInterval(i); }, []);

  const w = useMemo(() => (active ? normalise(JSON.parse(JSON.stringify(active))) : null), [active]);
  const c = useMemo(() => (w ? workoutCalc(ws, w) : null), [w, ws]);
  const edit = (fn: (w: Workout) => void) => updateActive(a => { normalise(a); fn(a); normalise(a); });

  if (done) return <Complete r={done} onClose={() => { setDone(null); router.dismissTo('/gym'); }} />;
  if (!w || !c) return <Screen><Empty action={<Btn label="Back to the gym" color={GYM_COLOR} onPress={() => router.dismissTo('/gym')} />}>No workout in progress.</Empty></Screen>;

  const anyDone = w.exercises.some(e => e.sets.some(s => s.done));
  const tickSet = (xi: number, si: number) => {
    const x = w.exercises[xi], st = x.sets[si];
    if (st.done) { edit(a => { a.exercises[xi].sets[si].done = false; }); return; }
    const tp = (x.tpl || [])[si];
    const prev = lastSets(ws, x.name)[si] || (tp && tp.reps !== '' ? { kg: +tp.kg || 0, reps: +tp.reps } : null);
    const kg = st.kg === '' && prev ? prev.kg : st.kg, reps = st.reps === '' && prev ? prev.reps : st.reps;
    if (!(+reps > 0)) { toast('Add the reps for this set first.'); return; }
    edit(a => { const s = a.exercises[xi].sets[si]; s.auto = false; s.kg = kg === '' ? 0 : +kg; s.reps = +reps; s.done = true; });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };
  const undone = w.exercises.reduce((a, x) => a + x.sets.filter(s => !s.done && !(s.kg === '' && s.reps === '')).length, 0);
  const liveXp = Math.round(c.raw * c.mult);

  return (
    <Screen fab={false}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <TextInput value={w.name} onChangeText={name => edit(a => { a.name = name; })} accessibilityLabel="Workout name"
            style={{ fontSize: 26, fontWeight: '900', color: T.ink, padding: 0 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="timer" size={14} color={T.muted} />
            <Text style={{ color: T.muted }}>{fmtDur(Date.now() - new Date(w.start).getTime())} · {c.sets} set{c.sets === 1 ? '' : 's'} · <Text style={{ fontWeight: '900', color: GYM_COLOR }}>{liveXp} XP</Text></Text>
          </View>
        </View>
        <Btn small kind={armed === 'discard' ? 'danger' : 'ghost'} color={armed === 'discard' ? undefined : T.bad} label={armed === 'discard' ? 'Tap again to discard' : 'Discard'}
          onPress={() => { if (tap('discard')) { discard(); toast('Workout discarded.'); router.dismissTo('/gym'); } }} />
      </View>

      {!w.exercises.length ? (
        <Pressable onPress={() => setPicker(true)} accessibilityLabel="Add an exercise" style={{ alignItems: 'center', gap: 12, paddingVertical: 40 }}>
          <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: GYM_COLOR, alignItems: 'center', justifyContent: 'center', shadowColor: GYM_COLOR, shadowOpacity: 0.4, shadowRadius: 20, elevation: 8 }}><Icon name="plus" size={54} color="#fff" stroke={2.6} /></View>
          <Text style={{ fontWeight: '900', fontSize: 18, color: T.ink }}>Add exercise</Text>
        </Pressable>
      ) : (
        <>
          {w.exercises.map((x, xi) => {
            const prev = lastSets(ws, x.name), base = bestE1(ws, x.name, w.start, 30), exArmed = armed === `ex${xi}`;
            return (
              <Card key={xi} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '900', fontSize: 17, color: T.ink }}>{x.name}</Text>
                    <Text style={{ fontSize: 12.5, color: T.muted }}>{EX_GROUP[x.name] || 'Custom'} · ×{(x.mult || 1).toFixed(2)}{base ? ` · E1RM ${fmtKg(base)} kg` : ''}{c.per[xi] ? <Text style={{ fontWeight: '800', color: GYM_COLOR }}> · {Math.round(c.per[xi])} XP</Text> : null}</Text>
                  </View>
                  <Pressable onPress={() => { if (tap(`ex${xi}`)) edit(a => { a.exercises.splice(xi, 1); }); }} accessibilityLabel={`Remove ${x.name}`}
                    style={{ height: 32, paddingHorizontal: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: exArmed ? T.bad : 'transparent' }}>
                    {exArmed ? <Text style={{ color: '#fff', fontWeight: '800' }}>Remove?</Text> : <Icon name="trash-2" size={17} color={T.muted} />}
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', gap: 6, paddingTop: 4 }}>
                  {['Set', 'Previous', 'kg', 'Reps', 'Done', ''].map((h, i) => <Text key={i} style={{ ...COL[i], fontSize: 11, fontWeight: '800', color: T.faint, textTransform: 'uppercase' }}>{h}</Text>)}
                </View>
                {x.sets.map((st, si) => {
                  const ghost = isAutoBlank(st) && si === x.sets.length - 1;
                  const tp = (x.tpl || [])[si];
                  const p = prev[si] ? { kg: +prev[si].kg, reps: prev[si].reps } : tp && (tp.kg !== '' || tp.reps !== '') ? { kg: +tp.kg || 0, reps: tp.reps } : null;
                  const ready = st.kg !== '' || st.reps !== '';
                  const sxp = c.setXp[xi]?.[si] || 0;
                  return (
                    <View key={si} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 3, paddingHorizontal: 2, borderRadius: 10, backgroundColor: st.done ? alpha(T.good, 0.12) : 'transparent', opacity: ghost ? 0.55 : 1 }}>
                      <Text style={{ ...COL[0], fontWeight: '800', color: T.muted, textAlign: 'center' }}>{si + 1}</Text>
                      <Text style={{ ...COL[1], fontSize: 12.5, color: T.muted }} numberOfLines={1}>{p ? `${fmtKg(p.kg)} × ${p.reps}` : '–'}</Text>
                      <View style={COL[2]}><SetInput value={st.kg} decimal placeholder={p ? fmtKg(p.kg) : 'kg'} readOnly={st.done} onChange={v => edit(a => { const s = a.exercises[xi].sets[si]; s.kg = v.trim() === '' ? '' : Number(v.replace(',', '.')) || 0; s.auto = false; })} /></View>
                      <View style={COL[3]}><SetInput value={st.reps} placeholder={p ? String(p.reps) : 'reps'} readOnly={st.done} onChange={v => edit(a => { const s = a.exercises[xi].sets[si]; s.reps = v.trim() === '' ? '' : parseInt(v) || 0; s.auto = false; })} /></View>
                      <View style={[COL[4], { alignItems: 'center' }]}>
                        <Pressable onPress={() => tickSet(xi, si)} accessibilityLabel={`${st.done ? 'Undo' : 'Finish'} set ${si + 1}`} accessibilityState={{ checked: st.done }}
                          style={{ width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: st.done ? T.good : ready ? alpha(T.good, 0.18) : T.surface2, borderWidth: 1, borderColor: st.done ? T.good : T.line }}>
                          <Icon name="check" size={18} color={st.done ? '#fff' : ready ? T.good : T.faint} stroke={3} />
                        </Pressable>
                      </View>
                      <View style={[COL[5], { alignItems: 'center' }]}>
                        {!ghost && <Pressable onPress={() => edit(a => { a.exercises[xi].sets.splice(si, 1); })} accessibilityLabel={`Remove set ${si + 1}`} hitSlop={6}><Icon name="x" size={16} color={T.faint} /></Pressable>}
                      </View>
                      {st.done && sxp > 0 && <Text style={{ position: 'absolute', right: 34, top: -4, fontSize: 10, fontWeight: '900', color: GYM_COLOR }}>+{Math.round(sxp)}</Text>}
                    </View>
                  );
                })}
                {xi === 0 && !anyDone && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10, borderRadius: 10, backgroundColor: alpha(T.good, 0.1) }}>
                    <Icon name="check" size={15} color={T.good} /><Text style={{ flex: 1, fontSize: 13, color: T.ink }}>Tick the box when you finish a set. Only ticked sets are saved and earn XP.</Text>
                  </View>
                )}
              </Card>
            );
          })}
          <Btn kind="ghost" icon="plus" label="Add exercise" onPress={() => setPicker(true)} />
        </>
      )}
      <Btn icon="check" label="Finish workout" color={GYM_COLOR} disabled={!w.exercises.length} onPress={() => setConfirm(true)} style={{ height: 54 }} />

      <ExercisePicker visible={picker} onClose={() => setPicker(false)} onPick={n => { edit(a => { a.exercises.push(newExercise(n)); }); setPicker(false); }} />
      <Sheet visible={confirm} onClose={() => setConfirm(false)} title="Finish workout?"
        footer={<><Btn kind="ghost" label="Keep going" onPress={() => setConfirm(false)} /><Btn label="Yes, I'm done" color={GYM_COLOR} onPress={() => {
          setConfirm(false);
          const r = finish();
          if (r) { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); setDone(r); }
        }} /></>}>
        <Muted style={{ fontSize: 15 }}>
          {c.sets ? <>{c.sets} set{c.sets === 1 ? '' : 's'} done for about <Text style={{ fontWeight: '900', color: T.ink }}>{liveXp} XP</Text>.</> : "You haven't finished any sets yet, so this workout won't earn XP."}
          {undone ? ` ${undone} unfinished set${undone === 1 ? '' : 's'} won't be counted.` : ''}
        </Muted>
      </Sheet>
    </Screen>
  );
}

const COL = [{ width: 26 }, { flex: 1.3 }, { flex: 1 }, { flex: 1 }, { width: 44 }, { width: 22 }] as const;

function Complete({ r, onClose }: { r: { w: Workout; badges: Badge[] }; onClose: () => void }) {
  const toast = useToast();
  const { w } = r;
  const [xp, setXp] = useState(0);
  const [tpl, setTpl] = useState<TplDraft | null>(null);
  const [saved, setSaved] = useState(false);
  const pop = useRef(new Animated.Value(0)).current;
  const templates = useStore(s => s.templates);
  const before = useRef(Object.keys(templates).length);
  useEffect(() => { if (Object.keys(templates).length > before.current) setSaved(true); }, [templates]);
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start();
    const t0 = Date.now() + 400, target = w.xp || 0;
    const i = setInterval(() => { const k = Math.min(1, Math.max(0, (Date.now() - t0) / 1200)); setXp(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k >= 1) clearInterval(i); }, 30);
    return () => clearInterval(i);
  }, []);
  const lbl = { color: 'rgba(244,242,237,.7)', fontSize: 13 } as const;
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#1B1A18', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Confetti colors={['#D85A30', '#F29B76', '#FFFFFF', '#2C2C2A', '#F2C14E']} />
        <Animated.View style={{ alignItems: 'center', gap: 12, maxWidth: 420, width: '100%', opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
          <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: GYM_COLOR, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={44} color="#fff" stroke={3} /></View>
          <Text style={{ ...lbl, letterSpacing: 2, fontWeight: '800', textTransform: 'uppercase', fontSize: 12 }}>{w.name} · {fmtDur(new Date(w.end!).getTime() - new Date(w.start).getTime())}</Text>
          <Text style={{ fontSize: 44, lineHeight: 46, fontWeight: '900', color: '#fff', textAlign: 'center' }}>WORKOUT{'\n'}COMPLETE</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><Text style={{ fontSize: 56, fontWeight: '900', color: '#F29B76' }}>{xp.toLocaleString('en-GB')}</Text><Text style={{ fontSize: 20, fontWeight: '900', color: '#F29B76' }}>XP</Text></View>
          <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Text style={lbl}><Text style={{ color: '#fff', fontWeight: '900' }}>{w.sets}</Text> sets</Text>
            <Text style={lbl}><Text style={{ color: '#fff', fontWeight: '900' }}>{fmtKg(w.volume || 0)}</Text> kg lifted</Text>
            <Text style={lbl}><Text style={{ color: '#fff', fontWeight: '900' }}>×{(w.mult || 1).toFixed(2)}</Text> month bonus</Text>
          </View>
          {(w.prs || []).length > 0 && (
            <View style={{ alignSelf: 'stretch', padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.07)', gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="trophy" size={15} color="#F2C14E" /><Text style={{ color: '#F2C14E', fontWeight: '800' }}>New PRs</Text></View>
              {w.prs!.map((p, i) => <Text key={i} style={{ color: '#fff' }}>{p.name} · {p.label}</Text>)}
            </View>
          )}
          {r.badges.length > 0 && (
            <View style={{ alignSelf: 'stretch', padding: 12, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.07)', gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="sparkles" size={15} color="#F2C14E" /><Text style={{ color: '#F2C14E', fontWeight: '800' }}>Badges earned</Text></View>
              {r.badges.map(b => <Text key={b.id} style={{ color: '#fff' }}>{b.name} · {b.desc}</Text>)}
            </View>
          )}
          {saved
            ? <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="check" size={15} color="#8FD6B0" /><Text style={{ color: '#8FD6B0', fontWeight: '700' }}>Saved as a template</Text></View>
            : <Pressable onPress={() => setTpl(draftFromWorkout(w))} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', padding: 10 }}><Icon name="list-checks" size={16} color="#fff" /><Text style={{ color: '#fff', fontWeight: '700' }}>Save as template</Text></Pressable>}
          <Pressable onPress={() => { onClose(); if (saved) toast('Nice work.'); }} style={{ height: 50, alignSelf: 'stretch', borderRadius: 14, backgroundColor: GYM_COLOR, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 17 }}>Done</Text>
          </Pressable>
        </Animated.View>
      </View>
      <TemplateEditor draft={tpl} onClose={() => setTpl(null)} />
    </Modal>
  );
}
