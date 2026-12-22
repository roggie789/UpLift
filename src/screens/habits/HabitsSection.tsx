/* Habits section — prototype renderInner habits branch 4371–4417 + reorder drag. */
import React, { useEffect, useRef } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS } from "react-native-reanimated";
import { Page, usePage } from "../../app/Page";
import { Dimensions } from "react-native";
import { S, useApp } from "../../core/state";
import { today, keyOf } from "../../core/dates";
import { buzz } from "../../core/haptics";
import { reduceFX } from "../../core/settings";
import { mix } from "../../theme/color";
import { useT } from "../../theme/theme";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { BigHead, SubHead } from "../../ui/chrome";
import { PrimaryBtn, IconBtn, Seg, Menu, MRow, Hint, Empty } from "../../ui/kit";
import {
  active,
  archived,
  deleted,
  stats,
  PURGE_DAYS,
  periodLabel,
  orderAll,
} from "../../logic/habits";
import { HabitCard, MasteredCard, ReorderRow, ArchCard, DelCard } from "./cards";
import { TodayCard } from "./TodayCard";
import { habitWin, popHabitFx, scrollGrids, flashHabit } from "./fx";
import { TourSpot } from "../../ui/tourSpot";

function HabitActs() {
  return (
    <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
      <TourSpot sel=".hb-acts .icon-btn" radius={12}>
        <IconBtn icon="settings-2" a="screen" v="settings" label="Settings" />
      </TourSpot>
      <TourSpot sel=".hb-acts .btn-primary" radius={12}>
        <PrimaryBtn a="add" icon="plus" accessibilityLabel="Add habit" style={{ width: 40, paddingHorizontal: 0 }} />
      </TourSpot>
    </View>
  );
}

function HabitList({ act, st, tk }: { act: any[]; st: Record<string, any>; tk: string }) {
  const ghost = usePage().ghost;
  const ids = act.map((h) => h.id);
  return (
    <View style={{ gap: 10 }}>
      {act.map((h, i) => (
        <DraggableHabit key={h.id} h={h} s={st[h.id]} tk={tk} ids={ids} ghost={ghost} tourFirst={i === 0} />
      ))}
    </View>
  );
}

function applyReorder(ids: string[], from: number, to: number) {
  if (to === from) return;
  const next = [...ids];
  const [m] = next.splice(from, 1);
  next.splice(to, 0, m);
  orderAll(next);
}

function DraggableHabit({ h, s, tk, ids, ghost, tourFirst }: { h: any; s: any; tk: string; ids: string[]; ghost: boolean; tourFirst?: boolean }) {
  const ty = useSharedValue(0);
  const activeDrag = useSharedValue(0);
  // Primitives only in gesture callbacks — never capture `S` or habit objects (Reanimated freezes them).
  const dragEnabled = !ghost && S.screen === "main";
  const hid = h.id;
  const idList = ids;
  const gesture = Gesture.Pan()
    .activateAfterLongPress(450)
    .enabled(dragEnabled)
    .onStart(() => {
      activeDrag.value = 1;
      runOnJS(buzz)(12);
    })
    .onUpdate((e) => {
      ty.value = e.translationY;
    })
    .onEnd((e) => {
      const from = idList.indexOf(hid);
      const step = 110;
      const to = Math.max(0, Math.min(idList.length - 1, from + Math.round(e.translationY / step)));
      ty.value = withSpring(0);
      activeDrag.value = 0;
      runOnJS(applyReorder)(idList, from, to);
    })
    .onFinalize(() => {
      ty.value = withSpring(0);
      activeDrag.value = 0;
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: ty.value }, { scale: activeDrag.value ? 1.02 : 1 }] as any,
    zIndex: activeDrag.value ? 5 : 0,
  }));

  const body = S.view === "total" && s.mastered ? <MasteredCard h={h} s={s} tk={tk} tourFirst={tourFirst} /> : <HabitCard h={h} s={s} tk={tk} tourFirst={tourFirst} />;

  if (ghost) return body;
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={style}>{body}</Animated.View>
    </GestureDetector>
  );
}

export function HabitsSection() {
  useApp();
  const t = useT();
  const { ghost } = usePage();
  const pageRef = useRef<any>(null);

  const tk = keyOf(today());
  const act = active();
  const st: Record<string, any> = {};
  let done = 0;
  Object.values(S.habits).forEach((h: any) => {
    const s = stats(h);
    st[h.id] = s;
    if (h.deleted) return;
    if (!h.archived && s.doneToday) done++;
  });
  const examples = Object.values(S.habits).some((h: any) => h.example && !h.deleted);

  /* Post-render: S.pop → habitWin / float; S.flash → flashHabit */
  useEffect(() => {
    if (ghost) return;
    if (S.pop) {
      const pop = S.pop;
      S.pop = null;
      const win = Dimensions.get("window");
      const rect = { left: win.width / 2 - 23, top: win.height / 2 - 23, width: 46, height: 46 };
      const fake = { getBoundingClientRect: () => rect };
      if (!reduceFX()) habitWin(fake, pop.xp, S.habits[pop.id]?.color);
      else popHabitFx(fake, pop);
    }
    if (S.flash) flashHabit();
  });

  useEffect(() => {
    if (!ghost && S.screen === "main" && S.view === "total") scrollGrids();
  }, [ghost, S.screen, S.view, act.length]);

  const backV = S.screen === "settings" ? "main" : "settings";

  if (S.screen === "settings") {
    const ar = archived().length,
      dl = deleted().length;
    return (
      <Page ref={pageRef}>
        <SubHead title="Settings" back="screen" backV={backV} />
        <Menu>
          <MRow a="screen" v="reorder" icon="grip-vertical" title="Reorder habits" sub="Match the order you do them through the day" />
          <MRow a="screen" v="archived" icon="archive" title="Archived" sub="Paused habits. History is kept." count={ar} />
          <MRow a="screen" v="deleted" icon="trash-2" title="Recently deleted" sub={`Removed for good after ${PURGE_DAYS} days`} count={dl} />
          <MRow a="xp" icon="target" title="Habit rules" sub="What the squares mean" />
        </Menu>
        <Hint>
          To delete a habit, archive it first, then delete it from Archived. It stays in Recently deleted for {PURGE_DAYS} days in case you change your mind.
        </Hint>
      </Page>
    );
  }

  if (S.screen === "reorder") {
    return (
      <Page>
        <SubHead title="Reorder" back="screen" backV={backV} right={<PrimaryBtn a="screen" v="settings" label="Done" sm />} />
        {act.length ? (
          <>
            <Hint>Drag the handle or use the arrows. Put them in the order you do them through the day.</Hint>
            <View style={{ gap: 10 }}>
              {act.map((h: any, i: number) => (
                <ReorderRow key={h.id} h={h} i={i} n={act.length} />
              ))}
            </View>
          </>
        ) : (
          <Empty>No active habits to reorder.</Empty>
        )}
      </Page>
    );
  }

  if (S.screen === "archived") {
    const ar = archived();
    return (
      <Page>
        <SubHead title="Archived" back="screen" backV={backV} />
        <View style={{ gap: 10 }}>
          {ar.length ? (
            ar.map((h: any) => <ArchCard key={h.id} h={h} s={st[h.id]} />)
          ) : (
            <Empty>Nothing archived. Archive a habit from its edit screen to pause it without losing its history.</Empty>
          )}
        </View>
      </Page>
    );
  }

  if (S.screen === "deleted") {
    const dl = deleted();
    return (
      <Page>
        <SubHead title="Recently deleted" back="screen" backV={backV} />
        <View style={{ gap: 10 }}>
          {dl.length ? (
            dl.map((h: any) => <DelCard key={h.id} h={h} s={st[h.id]} />)
          ) : (
            <Empty>Nothing here. Habits you delete from Archived wait here for {PURGE_DAYS} days before they're gone for good.</Empty>
          )}
        </View>
      </Page>
    );
  }

  /* main */
  return (
    <Page>
      <BigHead title="Habits" />
      <TourSpot sel=".today-card" radius={12}>
        <TodayCard act={act} done={done} />
      </TourSpot>

      {examples ? (
        <View
          style={{
            backgroundColor: t.accentSoft,
            borderRadius: 14,
            paddingVertical: 12,
            paddingHorizontal: 14,
            flexDirection: "row",
            gap: 12,
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <Txt size={14} style={{ flex: 1 }}>
            These are example habits so you can see how it works. Edit them into your own, or clear them out.
          </Txt>
          <Btn a="clear-examples">
            <Txt w={650} size={14} color={t.accentInk} style={{ textDecorationLine: "underline" }}>
              Clear examples
            </Txt>
          </Btn>
        </View>
      ) : null}

      {!S.loaded ? (
        <Empty>Loading your habits…</Empty>
      ) : !act.length ? (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8 }}>
            <HabitActs />
          </View>
          <Empty>
            <Txt color={t.muted} center>
              No habits yet. Add the first thing you want to do every day.
            </Txt>
            <PrimaryBtn a="add" icon="plus" label="Add habit" />
          </Empty>
        </>
      ) : (
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <TourSpot sel=".bar .seg" radius={12} style={{ flexShrink: 1, minWidth: 0 }}>
              <Seg
                a="view"
                value={S.view}
                options={[
                  ["total", "Total"],
                  ["week", "Past 7"],
                  ["month", "Month"],
                ]}
              />
            </TourSpot>
            <HabitActs />
          </View>
          {S.view === "month" ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4, justifyContent: "center" }}>
              <IconBtn icon="chevron-left" a="prev" size={30} label="Previous" />
              <Txt w={600} size={14} style={{ minWidth: 112, textAlign: "center" }}>
                {periodLabel()}
              </Txt>
              <IconBtn icon="chevron-right" a="next" size={30} disabled={S.monthOff >= 0} label="Next" />
            </View>
          ) : null}
          <HabitList act={act} st={st} tk={tk} />
          <Btn
            a="add"
            style={{
              width: "100%",
              height: 54,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: mix(t.accent, 45, t.line),
              borderRadius: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              backgroundColor: mix(t.accent, 5, "transparent"),
            }}
          >
            <Icon name="plus" size={18} color={t.accent} />
            <Txt w={700} size={15} color={t.accent}>
              Add habit
            </Txt>
          </Btn>
        </>
      )}

      <View style={{ flexDirection: "row", gap: 6, justifyContent: "center", flexWrap: "wrap", alignItems: "center" }}>
        <Txt size={12} color={t.faint}>
          Saved in this browser only.
        </Txt>
        <Txt size={12} color={t.faint}>
          ·
        </Txt>
        <Txt size={12} color={t.faint}>
          Master at {S.settings.days} · keep above {S.settings.floor}
        </Txt>
        <Btn a="xp">
          <Txt size={12} color={t.muted} style={{ textDecorationLine: "underline" }}>
            Rules
          </Txt>
        </Btn>
      </View>
    </Page>
  );
}
