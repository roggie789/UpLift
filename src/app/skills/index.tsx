import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Spider, type SpiderItem } from '@/components/game';
import { IdentitySheet, ProfileSheet, Tip, TreeSheet, useSkillLog, type TreeDraft } from '@/components/SkillParts';
import { Btn, Card, Empty, Icon, Screen } from '@/components/ui';
import { DAYS, MONTHS, today } from '@/lib/dates';
import { COLORS } from '@/lib/habits';
import { allSessions, kids, lvl, thisWeek, votes, XP_SESSION } from '@/lib/skills';
import { treeList, useStore } from '@/store/store';
import { SEC, useTheme } from '@/theme/theme';

export default function Skills() {
  const T = useTheme();
  const d = today();
  const trees = useStore(s => s.trees);
  const identity = useStore(s => s.identity);
  const profile = useStore(s => s.profile);
  const idHidden = useStore(s => s.prefs.idHidden);
  const setPrefs = useStore(s => s.setPrefs);
  const ts = useMemo(() => treeList(trees), [trees]);
  const [draft, setDraft] = useState<TreeDraft | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [idOpen, setIdOpen] = useState(false);
  const { armed, log } = useSkillLog();
  const all = ts.reduce((s, t) => s + allSessions(t).length, 0), wk = ts.reduce((s, t) => s + thisWeek(t), 0);
  const items: SpiderItem[] = ts.map(t => { const L = lvl(votes(t, null) * XP_SESSION); return { id: t.id, name: t.name, icon: t.icon, color: t.color, pct: L.pct, level: L.L, wk: thisWeek(t), leaf: !kids(t, null).length }; });
  const newSkill = () => setDraft({ name: '', icon: 'sparkles', color: COLORS[(ts.length * 3) % COLORS.length] });

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <View>
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: T.muted, textTransform: 'uppercase' }}>{DAYS[d.getDay()]} {d.getDate()} {MONTHS[d.getMonth()]}</Text>
          <Text style={{ fontSize: 34, fontWeight: '900', color: T.ink }}>Skills</Text>
        </View>
        <Btn icon="plus" label="New skill" color={SEC.skills} onPress={newSkill} />
      </View>

      {idHidden ? (
        <Pressable onPress={() => setPrefs({ idHidden: false })} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: T.line, backgroundColor: T.surface }}>
          <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: SEC.skills, textTransform: 'uppercase' }}>Who I'm becoming</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={{ color: T.muted, fontWeight: '700' }}>Show</Text><Icon name="chevron-down" size={16} color={T.muted} /></View>
        </Pressable>
      ) : (
        <Card style={{ borderColor: SEC.skills + '55' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: SEC.skills, textTransform: 'uppercase' }}>Who I'm becoming</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable onPress={() => setIdOpen(true)} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon name="pencil" size={14} color={T.muted} /><Text style={{ color: T.muted, fontWeight: '700' }}>Edit</Text></Pressable>
              <Pressable onPress={() => setPrefs({ idHidden: true })} style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Icon name="chevron-up" size={14} color={T.muted} /><Text style={{ color: T.muted, fontWeight: '700' }}>Hide</Text></Pressable>
            </View>
          </View>
          {identity
            ? <Text style={{ fontSize: 17, fontWeight: '600', color: T.ink, lineHeight: 24 }}>{identity}</Text>
            : <Pressable onPress={() => setIdOpen(true)}><Text style={{ fontSize: 15, color: T.muted, fontStyle: 'italic' }}>Describe the person you want to become. Then build the skills that person would practise.</Text></Pressable>}
          <Text style={{ fontSize: 12.5, color: T.faint }}>Every session you log is a vote for this person.</Text>
        </Card>
      )}

      <Card style={{ flexDirection: 'row', padding: 0, gap: 0 }}>
        {([[all.toLocaleString('en-GB'), 'Votes cast', SEC.skills], [String(wk), 'This week', T.ink], [String(ts.length), 'Skills', T.ink]] as const).map(([v, l, c], i) => (
          <View key={l} style={{ flex: 1, padding: 12, borderLeftWidth: i ? 1 : 0, borderColor: T.line }}>
            <Text style={{ fontSize: 22, fontWeight: '900', color: c }}>{v}</Text><Text style={{ fontSize: 12, color: T.muted }}>{l}</Text>
          </View>
        ))}
      </Card>

      {!ts.length ? (
        <Empty action={<Btn icon="plus" label="New skill" color={SEC.skills} onPress={newSkill} />}>No skills yet. Start with something the person you're becoming does, like Art, Music or Writing.</Empty>
      ) : (
        <>
          <Spider kind="home" items={items} logArmed={armed?.startsWith('root:') ? armed.slice(5) : null}
            onItem={it => router.push({ pathname: '/skills/[id]', params: { id: it.id } })}
            onLog={it => log(it.id, null)}
            hub={w => (
              <Pressable onPress={() => setProfileOpen(true)} accessibilityLabel="Edit your name and colour" style={{ width: w, height: w, borderRadius: w, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: profile.color, borderWidth: 4, borderColor: profile.color + '44' }} />
                <Text numberOfLines={1} style={{ fontWeight: '800', color: T.ink, fontSize: 13 }}>{profile.name || 'You'}</Text>
              </Pressable>
            )} />
          <Tip>Tap a bubble to open its branches. Bubbles grow as they level up, the ring fills towards the next level, and the number shows sessions this week.</Tip>
        </>
      )}

      <TreeSheet draft={draft} onClose={() => setDraft(null)} onCreated={id => router.push({ pathname: '/skills/[id]', params: { id } })} />
      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
      <IdentitySheet visible={idOpen} onClose={() => setIdOpen(false)} />
    </Screen>
  );
}
