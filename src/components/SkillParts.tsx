import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Btn, Field, Icon, Muted, Sheet, Swatches, IconGrid, useArm, useToast } from '@/components/ui';
import { addDays, DAYS, keyOf, MON, parse, today, weekKey } from '@/lib/dates';
import { COLORS } from '@/lib/habits';
import { descendants, lvl, nodeOf, SKILL_ICONS, votes, XP_SESSION } from '@/lib/skills';
import type { Tree } from '@/lib/types';
import { useStore } from '@/store/store';
import { alpha, useTheme } from '@/theme/theme';

/** Tap-twice logging with level-up toasts. Key: node id, or "root:<treeId>" for the skill itself. */
export function useSkillLog() {
  const toast = useToast();
  const { armed, tap } = useArm();
  const log = (treeId: string, nodeId: string | null) => {
    const key = nodeId || `root:${treeId}`;
    if (!tap(key)) { Haptics.selectionAsync().catch(() => {}); return; }
    const st = useStore.getState();
    const before = st.trees[treeId];
    const bT = lvl(votes(before, null) * XP_SESSION).L, bN = nodeId ? lvl(votes(before, nodeId) * XP_SESSION).L : 0;
    st.logSession(treeId, nodeId);
    const t = useStore.getState().trees[treeId];
    const aT = lvl(votes(t, null) * XP_SESSION).L, aN = nodeId ? lvl(votes(t, nodeId) * XP_SESSION).L : 0;
    const name = nodeId ? nodeOf(t, nodeId)?.name || t.name : t.name;
    const up = aT > bT ? `${t.name} reached Level ${aT}!` : nodeId && aN > bN ? `${name} reached Level ${aN}!` : `+${XP_SESSION} XP · Vote cast: ${name}.`;
    Haptics.notificationAsync(aT > bT || aN > bN ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
    toast(up, { label: 'Undo', run: () => useStore.getState().unlogToday(treeId, nodeId) });
  };
  return { armed, log };
}

export function Tip({ children }: { children: string }) {
  const T = useTheme();
  const hide = useStore(s => s.prefs.hideTips);
  const setPrefs = useStore(s => s.setPrefs);
  if (hide) return (
    <Pressable onPress={() => setPrefs({ hideTips: false })} accessibilityLabel="Show tips" style={{ alignSelf: 'center', width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: T.line, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: T.muted, fontWeight: '800' }}>?</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <Muted style={{ flex: 1, textAlign: 'center', fontSize: 13 }}>{children}</Muted>
      <Pressable onPress={() => setPrefs({ hideTips: true })} accessibilityLabel="Hide tips" hitSlop={8}><Icon name="x" size={15} color={T.muted} /></Pressable>
    </View>
  );
}

export function Heatmap({ list, color }: { list: string[]; color: string }) {
  const T = useTheme();
  const counts: Record<string, number> = {};
  list.forEach(d => { counts[d] = (counts[d] || 0) + 1; });
  const W = 18, start = addDays(parse(weekKey()), -(W - 1) * 7), td = today();
  const shade = (c: number) => (c === 0 ? T.cell : alpha(color, [0, 0.35, 0.55, 0.75, 1][Math.min(c, 4)]));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {Array.from({ length: W }, (_, w) => (
          <View key={w} style={{ gap: 3 }}>
            {Array.from({ length: 7 }, (_, d) => {
              const day = addDays(start, w * 7 + d);
              const fut = day > td;
              return <View key={d} style={{ width: 13, height: 13, borderRadius: 3, backgroundColor: fut ? 'transparent' : shade(counts[keyOf(day)] || 0) }} />;
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function SessionList({ tree, nodeId }: { tree: Tree; nodeId: string | null }) {
  const T = useTheme();
  const del = useStore(s => s.deleteSession);
  const { armed, tap } = useArm();
  const arr = nodeId ? nodeOf(tree, nodeId)?.sessions || [] : tree.sessions || [];
  const rows = arr.map((d, i) => ({ d, i })).sort((a, b) => b.d.localeCompare(a.d) || b.i - a.i);
  if (!rows.length) return <View><Text style={{ fontWeight: '700', color: T.ink }}>Sessions</Text><Muted>No sessions logged here yet.</Muted></View>;
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: '700', color: T.ink }}>Sessions · {rows.length}</Text>
      {rows.map(r => {
        const dt = parse(r.d), key = `${nodeId || 'root'}:${r.i}`, on = armed === key;
        return (
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderColor: T.line }}>
            <Text style={{ color: T.ink }}>{DAYS[dt.getDay()].slice(0, 3)} {dt.getDate()} {MON[dt.getMonth()]} {dt.getFullYear()}</Text>
            <Pressable onPress={() => { if (tap(key)) del(tree.id, nodeId, r.i); }} accessibilityLabel={`Delete session on ${dt.getDate()} ${MON[dt.getMonth()]}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, height: 30, borderRadius: 15, backgroundColor: on ? T.bad : 'transparent' }}>
              {on && <Text style={{ color: '#fff', fontWeight: '700' }}>Delete</Text>}
              <Icon name="trash-2" size={15} color={on ? '#fff' : T.muted} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

export type TreeDraft = { id?: string; name: string; icon: string; color: string };
export function TreeSheet({ draft, onClose, onCreated, onDeleted }: { draft: TreeDraft | null; onClose: () => void; onCreated?: (id: string) => void; onDeleted?: () => void }) {
  const T = useTheme();
  const toast = useToast();
  const trees = useStore(s => s.trees);
  const saveTree = useStore(s => s.saveTree);
  const removeTree = useStore(s => s.removeTree);
  const { armed, tap } = useArm();
  const [k, setK] = useState<TreeDraft>({ name: '', icon: 'sparkles', color: COLORS[0] });
  const [err, setErr] = useState(false);
  useEffect(() => { if (draft) { setK(draft); setErr(false); } }, [draft]);
  const existing = k.id ? trees[k.id] : undefined;
  const save = () => {
    const name = k.name.trim();
    if (!name) { setErr(true); return; }
    const id = saveTree({ name, icon: k.icon, color: k.color }, k.id);
    onClose();
    if (!k.id) onCreated?.(id);
  };
  return (
    <Sheet visible={!!draft} onClose={onClose} title={k.id ? 'Edit skill' : 'New skill'}
      footer={<>
        {k.id && <Btn kind={armed === k.id ? 'danger' : 'ghost'} color={armed === k.id ? undefined : T.bad} icon="trash-2" style={{ marginRight: 'auto' }}
          label={armed === k.id ? `Tap again to delete ${existing?.name} and all its votes` : 'Delete skill'}
          onPress={() => { if (tap(k.id!)) { const n = existing?.name; onClose(); onDeleted?.(); removeTree(k.id!); toast(`Deleted ${n}.`); } }} />}
        <Btn kind="ghost" label="Cancel" onPress={onClose} />
        <Btn label={k.id ? 'Save' : 'Create skill'} color={k.color} onPress={save} />
      </>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: alpha(k.color, 0.15), alignItems: 'center', justifyContent: 'center' }}><Icon name={k.icon} size={24} color={k.color} /></View>
        <View><Text style={{ fontWeight: '800', fontSize: 17, color: T.ink }}>{k.name || 'Skill name'}</Text><Muted>Level 0 · 0 / 100 XP</Muted></View>
      </View>
      <Field label="Name" value={k.name} maxLength={30} placeholder="e.g. Art" autoFocus={!k.id} error={err ? 'Give the skill a name.' : undefined} onChangeText={name => { setK({ ...k, name }); setErr(false); }} />
      {existing && (existing.sessions || []).length > 0 && <SessionList tree={existing} nodeId={null} />}
      <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: T.ink }}>Icon</Text><IconGrid icons={SKILL_ICONS} value={k.icon} color={k.color} onChange={icon => setK({ ...k, icon })} /></View>
      <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: T.ink }}>Colour</Text><Swatches colors={COLORS} value={k.color} onChange={color => setK({ ...k, color })} /></View>
    </Sheet>
  );
}

export type NodeDraft = { tree: string; id?: string; parent: string | null; name: string };
export function NodeSheet({ draft, onClose, onChild, onDeleted }: { draft: NodeDraft | null; onClose: () => void; onChild: (d: NodeDraft) => void; onDeleted: (gone: Set<string>) => void }) {
  const T = useTheme();
  const toast = useToast();
  const trees = useStore(s => s.trees);
  const saveNode = useStore(s => s.saveNode);
  const removeNode = useStore(s => s.removeNode);
  const { armed, tap } = useArm();
  const [name, setName] = useState('');
  const [err, setErr] = useState(false);
  useEffect(() => { if (draft) { setName(draft.name); setErr(false); } }, [draft]);
  const t = draft ? trees[draft.tree] : undefined;
  if (!draft || !t) return <Sheet visible={false} onClose={onClose} title=""><View /></Sheet>;
  const parent = draft.parent ? nodeOf(t, draft.parent) : null;
  const inside = draft.id ? descendants(t, draft.id).length : 0;
  const total = draft.id ? votes(t, draft.id) : 0;
  const kind = parent ? 'step' : 'branch';
  const commit = () => { const n = name.trim(); if (!n) { setErr(true); return null; } return saveNode(t.id, n, draft.parent, draft.id); };
  return (
    <Sheet visible onClose={onClose} eyebrow={parent ? `Inside ${parent.name}` : `In ${t.name}`} title={draft.id ? `Edit ${kind}` : `New ${kind}`}
      footer={<>
        {draft.id && <Btn kind={armed === draft.id ? 'danger' : 'ghost'} color={armed === draft.id ? undefined : T.bad} icon="trash-2"
          label={armed === draft.id ? `Tap again: deletes ${total} vote${total === 1 ? '' : 's'}${inside ? ` and ${inside} step${inside === 1 ? '' : 's'}` : ''}` : 'Delete'}
          onPress={() => { if (tap(draft.id!)) { const gone = new Set([draft.id!, ...descendants(t, draft.id!)]); const nm = nodeOf(t, draft.id!)?.name; onClose(); onDeleted(gone); removeNode(t.id, draft.id!); toast(`Deleted ${nm}.`); } }} />}
        {draft.id && <Btn kind="ghost" icon="plus" label="Add a step inside" onPress={() => { const id = commit(); if (id) onChild({ tree: t.id, parent: id, name: '' }); }} />}
        <Btn kind="ghost" label="Cancel" onPress={onClose} />
        <Btn label={draft.id ? 'Save' : 'Add'} color={t.color} onPress={() => { if (commit()) onClose(); }} />
      </>}>
      <Field label="Name" value={name} maxLength={40} autoFocus={!draft.id} placeholder={parent ? 'e.g. Perspective' : 'e.g. Fundamentals'} error={err ? 'Give it a name.' : undefined} onChangeText={v => { setName(v); setErr(false); }} />
      {draft.id && <SessionList tree={t} nodeId={draft.id} />}
    </Sheet>
  );
}

export function ProfileSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const T = useTheme();
  const profile = useStore(s => s.profile);
  const setProfile = useStore(s => s.setProfile);
  const [name, setName] = useState('');
  const [color, setColor] = useState(profile.color);
  useEffect(() => { if (visible) { setName(profile.name === 'You' ? '' : profile.name); setColor(profile.color); } }, [visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="You"
      footer={<><Btn kind="ghost" label="Cancel" onPress={onClose} /><Btn label="Save" color={color} onPress={() => { setProfile({ name: name.trim() || 'You', color }); onClose(); }} /></>}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: color }} />
        <View><Text style={{ fontWeight: '800', fontSize: 17, color: T.ink }}>{name || 'You'}</Text><Muted>The centre of your skill map</Muted></View>
      </View>
      <Field label="Name" value={name} maxLength={20} placeholder="e.g. Tom" onChangeText={setName} />
      <View style={{ gap: 8 }}><Text style={{ fontWeight: '700', color: T.ink }}>Your colour</Text><Swatches colors={COLORS} value={color} onChange={setColor} /><Muted>This colours your dot in the centre of the skill map.</Muted></View>
    </Sheet>
  );
}

export function IdentitySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const identity = useStore(s => s.identity);
  const setIdentity = useStore(s => s.setIdentity);
  const toast = useToast();
  const [text, setText] = useState('');
  useEffect(() => { if (visible) setText(identity); }, [visible]);
  return (
    <Sheet visible={visible} onClose={onClose} title="Who I'm becoming"
      footer={<><Btn kind="ghost" label="Cancel" onPress={onClose} /><Btn label="Save" onPress={() => { setIdentity(text.trim()); onClose(); toast('Saved.'); }} /></>}>
      <Muted>Picture the person you want to be. What do they do, and how do they live? Your skills are the votes that build this person.</Muted>
      <Field label="Your picture" value={text} multiline maxLength={400} autoFocus placeholder="e.g. A creative, self-sufficient person who works for themselves and has time for what matters" onChangeText={setText} />
    </Sheet>
  );
}
