import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Ring, Spider, type SpiderItem } from '@/components/game';
import { Heatmap, NodeSheet, Tip, TreeSheet, useSkillLog, type NodeDraft, type TreeDraft } from '@/components/SkillParts';
import { Bar, Btn, Empty, Icon, IconBtn, Screen, Seg } from '@/components/ui';
import { weekKey } from '@/lib/dates';
import { kids, lvl, nodeOf, subSessions, votes, XP_SESSION } from '@/lib/skills';
import type { Tree } from '@/lib/types';
import { useStore } from '@/store/store';
import { alpha, mix, useTheme } from '@/theme/theme';

export default function SkillTree() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useStore(s => s.trees[id]);
  if (!t) return <Screen><Empty action={<Btn label="Back to skills" onPress={() => router.back()} />}>This skill no longer exists.</Empty></Screen>;
  return <TreeView t={t} />;
}

function TreeView({ t }: { t: Tree }) {
  const T = useTheme();
  const layout = useStore(s => s.prefs.skLayout);
  const setPrefs = useStore(s => s.setPrefs);
  const [rawPath, setPath] = useState<string[]>([]);
  const [heat, setHeat] = useState(false);
  const [treeDraft, setTreeDraft] = useState<TreeDraft | null>(null);
  const [nodeDraft, setNodeDraft] = useState<NodeDraft | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const { armed, log } = useSkillLog();
  const path = rawPath.filter(p => nodeOf(t, p));
  const focus = path.length ? path[path.length - 1] : null;
  const fn = focus ? nodeOf(t, focus) : undefined;
  const v = votes(t, focus), L = lvl(v * XP_SESSION), top = kids(t, focus), own = focus ? 0 : (t.sessions || []).length;
  const list = subSessions(t, focus), wkK = weekKey(), wk = list.filter(d => d >= wkK).length;
  const title = fn ? fn.name : t.name;
  const back = () => (path.length ? setPath(path.slice(0, -1)) : router.back());
  const editTree = () => setTreeDraft({ id: t.id, name: t.name, icon: t.icon, color: t.color });
  const editNode = (nid: string) => { const n = nodeOf(t, nid); if (n) setNodeDraft({ tree: t.id, id: nid, parent: n.parent || null, name: n.name }); };
  const editTitle = () => (fn ? editNode(fn.id) : editTree());
  const addNode = () => setNodeDraft({ tree: t.id, parent: focus, name: '' });

  const items: SpiderItem[] = top.map(n => {
    const nv = votes(t, n.id), ks = kids(t, n.id), NL = lvl(nv * XP_SESSION);
    return { id: n.id, name: n.name, color: t.color, pct: NL.pct, level: NL.L, wk: subSessions(t, n.id).filter(d => d >= wkK).length, leaf: !ks.length, steps: ks.length };
  });

  return (
    <Screen>
      {/* header + breadcrumbs */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBtn name="chevron-left" label="Back" onPress={back} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontSize: 26, fontWeight: '900', color: T.ink }}>{title}</Text>
          {path.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
              <Pressable onPress={() => setPath([])}><Text style={{ color: T.muted, fontWeight: '600' }}>{t.name}</Text></Pressable>
              {path.map((p, i) => (
                <View key={p} style={{ flexDirection: 'row', gap: 4 }}>
                  <Text style={{ color: T.faint }}>›</Text>
                  <Pressable onPress={() => setPath(path.slice(0, i + 1))}><Text style={{ color: i === path.length - 1 ? t.color : T.muted, fontWeight: '700' }}>{nodeOf(t, p)?.name}</Text></Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
        <IconBtn name="ellipsis" label={`Edit ${title}`} onPress={editTitle} />
      </View>

      {/* hero */}
      <LinearGradient colors={[alpha(t.color, 0.16), alpha(t.color, 0.05)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 16, gap: 10, borderWidth: 1, borderColor: alpha(t.color, 0.3) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: t.color, alignItems: 'center', justifyContent: 'center' }}><Icon name={t.icon} size={26} color="#fff" /></View>
          <View><Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: mix(t.color, T.ink, 0.3), textTransform: 'uppercase' }}>Level</Text><Text style={{ fontSize: 36, fontWeight: '900', color: T.ink, lineHeight: 40 }}>{L.L}</Text></View>
          <View style={{ marginLeft: 'auto', alignItems: 'flex-end' }}>
            <Text style={{ color: T.muted }}><Text style={{ fontWeight: '900', color: T.ink }}>{v}</Text> votes</Text>
            <Text style={{ color: T.muted }}><Text style={{ fontWeight: '900', color: T.ink }}>{wk}</Text> this week</Text>
          </View>
        </View>
        <Bar pct={L.pct} color={t.color} height={12} bg={alpha(t.color, 0.15)} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 12.5, color: T.muted }}>{L.into} / {L.need} XP</Text>
          <Text style={{ fontSize: 12.5, color: T.muted }}>{L.need - L.into} XP to Level {L.L + 1}</Text>
        </View>
        <Pressable onPress={() => setHeat(!heat)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name={heat ? 'chevron-down' : 'chevron-right'} size={14} color={T.muted} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: T.muted, letterSpacing: 0.5, textTransform: 'uppercase' }}>Sessions, last 18 weeks</Text>
        </Pressable>
        {heat && <Heatmap list={list} color={t.color} />}
      </LinearGradient>

      {/* section head */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontSize: 19, fontWeight: '800', color: T.ink, marginRight: 'auto' }}>{focus ? 'Steps' : 'Branches'}</Text>
        <Btn small kind="ghost" icon="plus" label={`Add ${focus ? 'step' : 'branch'}`} onPress={addNode} />
        {top.length > 0 && <Seg value={layout} onChange={skLayout => setPrefs({ skLayout })} options={[['map', 'Map'], ['list', 'List']]} />}
      </View>

      {!top.length ? (
        <>
          <Spider kind="tree" items={[]} onItem={() => {}} hubSize={52} hub={w => (
            <View style={{ alignItems: 'center' }}>
              <Pressable onPress={editTitle} accessibilityLabel={`Edit ${title}`}>
                <Ring size={w} pct={L.pct} color={t.color} track={alpha(t.color, 0.18)} stroke={Math.max(7, w * 0.05)}>
                  <View style={{ width: w * 0.86, height: w * 0.86, borderRadius: w, backgroundColor: T.surface, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                    {!fn && <Icon name={t.icon} size={34} color={t.color} />}
                    <Text numberOfLines={2} style={{ fontSize: 20, fontWeight: '900', color: T.ink, textAlign: 'center', paddingHorizontal: 8 }}>{title}</Text>
                    <Text style={{ fontWeight: '900', color: t.color, fontSize: 16 }}>Lv {L.L}</Text>
                  </View>
                </Ring>
              </Pressable>
              <LogPill armed={armed === (focus || `root:${t.id}`)} color={t.color} onPress={() => log(t.id, focus)} />
            </View>
          )} />
          <Tip>{`Tap +1 to log a ${title} session. Use Add ${focus ? 'step' : 'branch'} when you want to split it into areas to practise.`}</Tip>
        </>
      ) : layout === 'list' ? (
        <View style={{ gap: 8 }}>
          {top.map(n => <NodeRow key={n.id} t={t} id={n.id} depth={0} collapsed={collapsed} setCollapsed={setCollapsed} onEdit={editNode} armed={armed} onLog={nid => log(t.id, nid)} onAddStep={pid => setNodeDraft({ tree: t.id, parent: pid, name: '' })} />)}
        </View>
      ) : (
        <>
          <Spider kind="tree" items={items} hubSize={24} logArmed={armed}
            onItem={it => (it.leaf ? editNode(it.id) : setPath([...path, it.id]))}
            onLog={it => log(t.id, it.id)}
            hub={w => (
              <Pressable onPress={editTitle} accessibilityLabel={`Edit ${title}`}>
                <Ring size={w} pct={L.pct} color={t.color} track={alpha(t.color, 0.18)} stroke={Math.max(5, w * 0.06)}>
                  <View style={{ width: w * 0.84, height: w * 0.84, borderRadius: w, backgroundColor: t.color, alignItems: 'center', justifyContent: 'center', padding: 4 }}>
                    {!fn && <Icon name={t.icon} size={Math.min(24, w * 0.2)} color="#fff" />}
                    <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontWeight: '900', color: '#fff', fontSize: 13, textAlign: 'center' }}>{title}</Text>
                    <Text style={{ fontWeight: '900', color: '#fff', fontSize: 12, opacity: 0.85 }}>Lv {L.L}</Text>
                  </View>
                </Ring>
              </Pressable>
            )} />
          <Tip>Tap a bubble with steps to go inside it. Tap +1 to log a session, or tap a bubble to edit it.</Tip>
        </>
      )}
      {own > 0 && top.length > 0 && <Text style={{ textAlign: 'center', fontSize: 13, color: T.muted }}>Plus {own} session{own === 1 ? '' : 's'} logged against {t.name} before it had branches.</Text>}

      <TreeSheet draft={treeDraft} onClose={() => setTreeDraft(null)} onDeleted={() => router.back()} />
      <NodeSheet draft={nodeDraft} onClose={() => setNodeDraft(null)} onChild={d => setNodeDraft(d)} onDeleted={gone => setPath(path.filter(p => !gone.has(p)))} />
    </Screen>
  );
}

function LogPill({ armed, color, onPress }: { armed: boolean; color: string; onPress: () => void }) {
  const T = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityLabel={armed ? 'Confirm: log a session' : 'Log a session'}
      style={{ marginTop: -18, height: 40, minWidth: 76, paddingHorizontal: 16, borderRadius: 20, backgroundColor: armed ? T.ink : color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 4, borderColor: T.bg }}>
      <Icon name={armed ? 'check' : 'plus'} size={16} color={armed ? T.bg : '#fff'} stroke={3} />
      <Text style={{ color: armed ? T.bg : '#fff', fontWeight: '900', fontSize: 16 }}>{armed ? 'Log' : '1'}</Text>
    </Pressable>
  );
}

function NodeRow({ t, id, depth, collapsed, setCollapsed, onEdit, armed, onLog, onAddStep }: {
  t: Tree; id: string; depth: number; collapsed: Record<string, boolean>; setCollapsed: (c: Record<string, boolean>) => void;
  onEdit: (id: string) => void; armed: string | null; onLog: (id: string) => void; onAddStep: (pid: string) => void;
}) {
  const T = useTheme();
  const n = nodeOf(t, id)!;
  const ch = kids(t, id), v = votes(t, id), L = lvl(v * XP_SESSION), col = collapsed[id];
  return (
    <View style={{ marginLeft: depth ? 14 : 0, borderLeftWidth: depth ? 2 : 0, borderColor: alpha(t.color, 0.25), paddingLeft: depth ? 10 : 0, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: T.surface, borderWidth: 1, borderColor: T.line }}>
        {ch.length
          ? <Pressable onPress={() => setCollapsed({ ...collapsed, [id]: !col })} accessibilityLabel={`${col ? 'Show' : 'Hide'} steps in ${n.name}`} hitSlop={8}><Icon name={col ? 'chevron-right' : 'chevron-down'} color={T.muted} /></Pressable>
          : <View style={{ width: 18, alignItems: 'center' }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.color }} /></View>}
        <Pressable onPress={() => onEdit(id)} style={{ flex: 1, gap: 4 }} accessibilityLabel={`Edit ${n.name}`}>
          <Text style={{ fontWeight: '700', color: T.ink }}>{n.name}</Text>
          <Text style={{ fontSize: 12.5, color: T.muted }}><Text style={{ fontWeight: '800', color: t.color }}>Lv {L.L}</Text> · {v} vote{v === 1 ? '' : 's'}{ch.length ? ` · ${ch.length} step${ch.length === 1 ? '' : 's'}` : ''}</Text>
          <Bar pct={L.pct} color={t.color} height={5} />
        </Pressable>
        {ch.length ? <Text style={{ fontSize: 12, color: T.muted }}>{L.into}/{L.need}</Text> : (
          <Pressable onPress={() => onLog(id)} accessibilityLabel={armed === id ? `Confirm: log ${n.name}` : `Log a ${n.name} session`}
            style={{ height: 34, minWidth: 56, paddingHorizontal: 10, borderRadius: 17, backgroundColor: armed === id ? T.ink : t.color, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <Icon name={armed === id ? 'check' : 'plus'} size={13} color={armed === id ? T.bg : '#fff'} stroke={3} />
            <Text style={{ color: armed === id ? T.bg : '#fff', fontWeight: '900' }}>{armed === id ? 'Log' : '1'}</Text>
          </Pressable>
        )}
      </View>
      {ch.length > 0 && !col && (
        <>
          {ch.map(c => <NodeRow key={c.id} t={t} id={c.id} depth={depth + 1} collapsed={collapsed} setCollapsed={setCollapsed} onEdit={onEdit} armed={armed} onLog={onLog} onAddStep={onAddStep} />)}
          <Pressable onPress={() => onAddStep(id)} style={{ marginLeft: 24, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 }}>
            <Icon name="plus" size={15} color={t.color} /><Text style={{ color: t.color, fontWeight: '700' }}>Add a step to {n.name}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
