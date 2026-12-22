/* Habit edit / archive confirm / XP rules sheets — prototype renderModal 4609–4672. */
import React from "react";
import { View } from "react-native";
import { S, useApp } from "../core/state";
import { HABIT_ICONS, COLORS } from "../ui/iconData";
import { mix } from "../theme/color";
import { useT } from "../theme/theme";
import { Btn } from "../ui/Btn";
import { Icon } from "../ui/Icon";
import { Txt } from "../ui/Txt";
import { Sheet, SheetHead, SheetActions } from "../ui/chrome";
import { Field, Input, PrimaryBtn, GhostBtn } from "../ui/kit";
import { STREAK_BONUS_MAX, DAY_WIN_XP, WIN_SHARE, xpAt } from "../logic/habits";
import * as Home from "../logic/home";
const HAB_XP_CAP: number = (Home as any).HAB_XP_CAP ?? 5;

function Preview({ e, name, desc }: { e: any; name: string; desc: string }) {
  const t = useT();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 14, backgroundColor: t.surface2 }}>
      <View style={{ width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: mix(e.color, 15, t.surface) }}>
        <Icon name={e.icon} size={21} color={e.color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt w={650} size={16} numberOfLines={1}>
          {name || "Habit name"}
        </Txt>
        {desc ? (
          <Txt size={13} color={t.muted} numberOfLines={2}>
            {desc}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

function EditSheet() {
  useApp();
  const t = useT();
  const e = S.editing;
  if (!e || e.confirmArchive) return null;

  return (
    <Sheet c={e.color}>
      <SheetHead title={e.id ? "Edit habit" : "New habit"} />
      <Preview e={e} name={e.name} desc={e.desc} />
      <Field label="Name" err={e.err ? "Give the habit a name so you can spot it in the list." : false}>
        <Input
          maxLength={40}
          placeholder="e.g. Read 10 pages"
          defaultValue={e.name}
          autoFocus={!!e.focus}
          onChangeText={(v) => {
            e.name = v;
            e.err = false;
            /* no render — draft lives on S.editing */
          }}
        />
      </Field>
      <Field label="Description">
        <Input
          maxLength={80}
          placeholder="e.g. Before bed, phone in the other room"
          defaultValue={e.desc}
          onChangeText={(v) => {
            e.desc = v;
          }}
        />
      </Field>
      <Field label="Icon">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {HABIT_ICONS.map((n) => {
            const on = e.icon === n;
            return (
              <Btn
                key={n}
                a="pick-icon"
                v={n}
                accessibilityLabel={n.replace(/-/g, " ")}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: on ? e.color : "transparent",
                  backgroundColor: on ? mix(e.color, 15, t.surface) : "transparent",
                }}
              >
                <Icon name={n} size={18} color={on ? e.color : t.muted} />
              </Btn>
            );
          })}
        </View>
      </Field>
      <Field label="Colour">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {COLORS.map((c) => {
            const on = e.color === c;
            return (
              <Btn
                key={c}
                a="pick-color"
                v={c}
                accessibilityLabel={`Colour ${c}`}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: c,
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: on ? `0px 0px 0px 2px ${t.surface}, 0px 0px 0px 4px ${c}` : undefined,
                }}
              >
                {on ? <Icon name="check" size={16} color="#fff" /> : null}
              </Btn>
            );
          })}
        </View>
      </Field>
      <SheetActions
        left={e.id ? <GhostBtn a="archive" id={e.id} icon="archive" label="Archive" /> : undefined}
        right={
          <>
            <GhostBtn a="close" label="Cancel" />
            <PrimaryBtn a="save" label={e.id ? "Save" : "Add habit"} />
          </>
        }
      />
    </Sheet>
  );
}

function ArchiveConfirm() {
  useApp();
  const t = useT();
  const e = S.editing;
  if (!e?.confirmArchive) return null;
  const h = e.id ? S.habits[e.id] : null;
  return (
    <Sheet c={e.color}>
      <SheetHead title={`Archive ${h ? h.name : e.name}?`} />
      <Preview e={e} name={h ? h.name : e.name} desc={`${h ? (h.days || []).length : 0} check-ins kept`} />
      <Txt size={15} color={t.muted}>
        It leaves your habit list and stops counting towards your week. Its history is kept, and you can restore it any time from Settings, then Archived.
      </Txt>
      <SheetActions
        right={
          <>
            <GhostBtn a="archive-no" label="No, keep it" />
            <PrimaryBtn a="archive-yes" id={e.id} icon="archive" label="Yes, archive" />
          </>
        }
      />
    </Sheet>
  );
}

function RulesSheet() {
  useApp();
  const t = useT();
  if (!S.xpOpen) return null;
  const x = S.xpOpen;
  x.floor = Math.min(x.floor, x.days);
  /* Advanced "Change the numbers" intentionally hidden (prototype CSS 23 Nov). Close only. */
  return (
    <Sheet>
      <SheetHead title="Habit rules" />
      <View style={{ gap: 14, marginVertical: 4 }}>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <View style={{ width: 22, height: 22, borderRadius: 4, backgroundColor: t.hc }} />
          <View style={{ flex: 1 }}>
            <Txt w={650}>Done</Txt>
            <Txt size={13} color={t.muted}>
              You ticked the habit.
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <View
            style={{
              width: 22,
              height: 22,
              borderRadius: 4,
              backgroundColor: t.cell,
              backgroundImage: `repeating-linear-gradient(-45deg, ${mix(t.hc, 60, "transparent")} 0px 1.5px, transparent 1.5px 4px)`,
            }}
          />
          <View style={{ flex: 1 }}>
            <Txt w={650}>Held</Txt>
            <Txt size={13} color={t.muted}>
              One missed day. Your streak is kept, for 1 day only.
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
          <View style={{ width: 22, height: 22, borderRadius: 4, backgroundColor: t.cell }} />
          <View style={{ flex: 1 }}>
            <Txt w={650}>Missed</Txt>
            <Txt size={13} color={t.muted}>
              Miss 2 days in a row and the streak breaks.
            </Txt>
          </View>
        </View>
      </View>
      <Txt size={13.5} color={t.muted} style={{ marginTop: 6 }}>
        Miss 2 or more days in a row and your mastery starts to slip.
      </Txt>
      <Txt size={13} color={t.muted} style={{ marginTop: 8 }}>
        XP grows from {xpAt(1, x)} to {xpAt(x.days, x)} at mastery. Streak bonus up to +{STREAK_BONUS_MAX}. Win the day ({Math.round(WIN_SHARE * 100)}%) for +{DAY_WIN_XP} XP. Best {HAB_XP_CAP} ticks/day earn XP.
      </Txt>
      <SheetActions right={<GhostBtn a="close" label="Close" />} />
    </Sheet>
  );
}

export function HabitSheets() {
  useApp();
  if (S.editing?.confirmArchive) return <ArchiveConfirm />;
  if (S.editing) return <EditSheet />;
  if (S.xpOpen) return <RulesSheet />;
  return null;
}
