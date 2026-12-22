/* To-do list UI + long-press reorder (prototype todoBox + todo drag 9104–9116). */
import React, { useRef, useState } from "react";
import { View, TextInput } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { S, useApp, keyOf, today, buzz, render } from "../../core";
import { todosShown, dayRec, dayRemSort, fmtRemTime, addTodo, saveTdEdit, reorderTodos } from "../../logic/home";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { body } from "../../theme/fonts";
import { Btn } from "../../ui/Btn";
import { Icon } from "../../ui/Icon";
import { Txt } from "../../ui/Txt";
import { revealFocusedInput } from "../../ui/keyboard";

/** Checkbox size from prototype `.td-check` (22×22, radius 6). */
const CHECK = 22;

export function TodoList({ compact }: { compact?: boolean }) {
  useApp();
  const t = useT();
  const L = todosShown();
  const done = L.filter((x: any) => x.done).length;
  const rem = dayRemSort(dayRec(keyOf(today())).rem || []);
  const open = L.filter((x: any) => !x.done);
  const closed = L.filter((x: any) => x.done);
  const [draft, setDraft] = useState("");
  const rowBorder = mix(t.accent, 22, t.line);

  const rowStyle = compact
    ? { minHeight: 40, paddingVertical: 0, borderBottomWidth: 1, borderBottomColor: rowBorder }
    : { minHeight: 30, paddingVertical: 2 };

  return (
    <View style={{ gap: compact ? 0 : 10 }}>
      {/* Inner "TO DO:" head — hidden inside jr-card (compact); shown elsewhere */}
      {!compact ? (
        <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingRight: 4 }}>
          <Txt w={800} size={13} caps ls={1.2} color={t.muted}>
            To do
          </Txt>
          {L.length ? (
            <Txt w={800} size={11} color={t.muted} style={{ fontVariant: ["tabular-nums"] as any }}>
              {done}/{L.length}
            </Txt>
          ) : null}
        </View>
      ) : null}

      <View style={{ gap: compact ? 0 : 2 }}>
        {rem.map((x: any) => (
          <View key={x.id} style={[{ flexDirection: "row", alignItems: "center", gap: 8, opacity: x.done ? 0.45 : 1 }, rowStyle]}>
            <Btn
              a="dv-rtog"
              id={x.id}
              v={keyOf(today())}
              accessibilityLabel={`${x.done ? "Mark not done" : "Mark done"}: reminder ${x.text}`}
              style={{
                width: CHECK,
                height: CHECK,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: x.done ? t.hc : t.line,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: x.done ? t.hc : "transparent",
                marginTop: compact ? 5 : 0,
              }}
            >
              <Icon name={x.done ? "check" : "bell"} size={14} color={x.done ? "#fff" : t.accent} />
            </Btn>
            <Txt w={600} size={13.5} color={t.ink} lh={20} style={{ flex: 1, textDecorationLine: x.done ? "line-through" : "none" }}>
              {x.time ? (
                <Txt w={900} size={13.5} color={t.accent}>
                  {fmtRemTime(x.time)}{" "}
                </Txt>
              ) : null}
              {x.text}
            </Txt>
          </View>
        ))}

        {open.map((item: any, i: number) => (
          <TodoRow key={item.id} item={item} index={i} openIds={open.map((x: any) => x.id)} compact={!!compact} rowBorder={rowBorder} />
        ))}

        {closed.map((item: any) => (
          <View key={item.id} style={[{ flexDirection: "row", alignItems: "center", gap: 8 }, rowStyle]}>
            <Btn
              a="td-toggle"
              id={item.id}
              accessibilityLabel={`Mark not done: ${item.text}`}
              style={{
                width: CHECK,
                height: CHECK,
                borderRadius: 6,
                borderWidth: 2,
                borderColor: t.hc,
                backgroundColor: t.hc,
                alignItems: "center",
                justifyContent: "center",
                marginTop: compact ? 5 : 0,
              }}
            >
              <Icon name="check" size={14} color="#fff" />
            </Btn>
            <Txt w={600} size={13.5} color={t.faint} lh={20} style={{ flex: 1, textDecorationLine: "line-through" }}>
              {item.text}
            </Txt>
            <Btn a="td-del" id={item.id} accessibilityLabel={`Remove ${item.text}`} style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center" }}>
              <Icon name="x" size={14} color={t.faint} />
            </Btn>
          </View>
        ))}

        {!L.length && !rem.length ? (
          <View style={[{ justifyContent: "center" }, rowStyle, compact ? { minHeight: 40 } : null]}>
            <Txt w={500} size={13} color={t.muted} style={compact ? { fontStyle: "italic" } : undefined}>
              Nothing yet. Add your first task.
            </Txt>
          </View>
        ) : null}
      </View>

      {/* Add row */}
      <View
        style={[
          { flexDirection: "row", alignItems: "center", gap: 6 },
          compact
            ? { minHeight: 40, borderBottomWidth: 1, borderBottomColor: rowBorder, paddingTop: 0 }
            : { borderTopWidth: 1, borderStyle: "dashed", borderTopColor: t.line, paddingTop: 6 },
        ]}
      >
        {draft.length > 0 ? (
          <View
            style={{
              width: CHECK,
              height: CHECK,
              borderRadius: 6,
              borderWidth: 2,
              borderColor: t.muted,
              marginRight: 4,
            }}
          />
        ) : null}
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a task"
          placeholderTextColor={t.faint}
          onFocus={() => revealFocusedInput()}
          maxLength={80}
          returnKeyType="done"
          onSubmitEditing={() => {
            addTodo(draft);
            setDraft("");
          }}
          style={[
            {
              flex: 1,
              height: compact ? 40 : 32,
              backgroundColor: "transparent",
              paddingHorizontal: 2,
              color: t.ink,
              fontSize: compact ? 15 : 13.5,
            },
            body(600),
          ]}
        />
        <Btn
          a="td-add"
          accessibilityLabel="Add task"
          onPress={() => {
            addTodo(draft);
            setDraft("");
          }}
          style={{
            width: compact ? 30 : 30,
            height: 30,
            borderRadius: 8,
            backgroundColor: t.surface2,
            borderWidth: 1,
            borderColor: t.line,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="plus" size={16} color={t.ink} />
        </Btn>
      </View>

      <Btn a="td-hist" style={{ flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 4, marginTop: 10, alignSelf: "flex-end" }}>
        <Icon name="check" size={15} color={t.muted} />
        <Txt w={800} size={13} color={t.muted}>
          Completed
        </Txt>
        {(S.todoHist || []).length ? (
          <Txt w={800} size={13} color={t.ink} style={{ marginLeft: 4 }}>
            {(S.todoHist || []).length}
          </Txt>
        ) : null}
        <Icon name="chevron-right" size={15} color={t.faint} />
      </Btn>
    </View>
  );
}

function TodoRow({
  item,
  index,
  openIds,
  compact,
  rowBorder,
}: {
  item: any;
  index: number;
  openIds: string[];
  compact: boolean;
  rowBorder: string;
}) {
  const t = useT();
  const editing = S.tdEdit === item.id;
  const y = useSharedValue(0);
  const dragging = useSharedValue(0);
  const from = useRef(index);

  const onReorder = (fromI: number, toI: number) => {
    if (toI === fromI) return;
    const ids = [...openIds];
    const [m] = ids.splice(fromI, 1);
    ids.splice(toI, 0, m);
    reorderTodos(ids);
  };
  const pan = Gesture.Pan()
    .activateAfterLongPress(400)
    .onStart(() => {
      from.current = index;
      dragging.value = 1;
      runOnJS(buzz)(10);
    })
    .onUpdate((e) => {
      y.value = e.translationY;
    })
    .onEnd((e) => {
      const h = compact ? 40 : 30;
      const to = Math.max(0, Math.min(openIds.length - 1, from.current + Math.round(e.translationY / h)));
      const fr = from.current;
      y.value = withTiming(0);
      dragging.value = 0;
      runOnJS(onReorder)(fr, to);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
    zIndex: dragging.value ? 5 : 0,
    opacity: dragging.value ? 0.92 : 1,
    backgroundColor: dragging.value ? t.surface2 : "transparent",
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          {
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            minHeight: compact ? 40 : 30,
            paddingVertical: compact ? 0 : 2,
            borderBottomWidth: compact ? 1 : 0,
            borderBottomColor: compact ? rowBorder : "transparent",
          },
          style,
        ]}
      >
        <Btn
          a="td-toggle"
          id={item.id}
          accessibilityLabel={`Mark done: ${item.text}`}
          style={{
            width: CHECK,
            height: CHECK,
            borderRadius: 6,
            borderWidth: 2,
            borderColor: t.line,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "transparent",
            marginTop: compact ? 5 : 0,
          }}
        />
        {editing ? (
          <TextInput
            autoFocus
            defaultValue={item.text}
            maxLength={80}
            onChangeText={(v) => {
              S.tdEditText = v;
            }}
            onFocus={() => revealFocusedInput()}
            onBlur={() => saveTdEdit()}
            onSubmitEditing={() => saveTdEdit()}
            style={[{ flex: 1, fontSize: 13.5, color: t.ink, paddingVertical: 4, lineHeight: 20 }, body(600)]}
          />
        ) : (
          <Btn
            a="td-edit"
            id={item.id}
            style={{ flex: 1, paddingVertical: compact ? 6 : 4 }}
            onPress={() => {
              S.tdEdit = item.id;
              S.tdEditText = item.text;
              render();
            }}
          >
            <Txt w={600} size={13.5} color={t.ink} lh={20}>
              {item.text}
            </Txt>
          </Btn>
        )}
      </Animated.View>
    </GestureDetector>
  );
}
