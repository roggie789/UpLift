import React from "react";
import { View, TextInput, Platform } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Page } from "../../app/Page";
import { useApp, S, render } from "../../core";
import { keyOf, today } from "../../core/dates";
import { BigHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { IconBtn, Hint, PrimaryBtn } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { revealFocusedInput } from "../../ui/keyboard";
import { display } from "../../theme/fonts";
import { jrBook, jrMood, jrStamp, jrParts, jrFieldEdit, jrGotoDate, jrDate, esc } from "../../logic/meta";

export function JournalPage() {
  useApp();
  const t = useT();
  const [showDate, setShowDate] = React.useState(false);
  const B = jrBook();
  const n = B.length;
  const q = (S.jrQ || "").trim().toLowerCase();
  if (S.jrPage == null || S.jrPage >= n) S.jrPage = Math.max(0, n - 1);
  const i = S.jrPage,
    e = B[i],
    fl = S.jrFlip || "";
  S.jrFlip = "";

  const head = (
    <BigHead
      title="Notebook"
      back="section"
      backD={{ v: "home" }}
      actions={
        <>
          <IconBtn icon="calendar-days" label="Go to date" onPress={() => setShowDate(true)} />
          <IconBtn icon="search" a="jr-search" label="Search" pressed={!!S.jrSearch} />
        </>
      }
    />
  );

  if (showDate) {
    return (
      <Page>
        {head}
        <DateTimePicker
          value={e ? new Date(e.date + "T12:00:00") : today()}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          maximumDate={today()}
          onChange={(_, d) => {
            setShowDate(false);
            if (d) jrGotoDate(keyOf(d));
          }}
        />
      </Page>
    );
  }

  if (S.jrSearch) {
    const M = q ? B.filter((x: any) => ((x.title || "") + " " + (x.text || "")).toLowerCase().includes(q)) : [];
    return (
      <Page>
        {head}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 14, borderRadius: 14, backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, marginBottom: 8 }}>
          <Icon name="search" size={17} color={t.muted} />
          <TextInput
            value={S.jrQ || ""}
            onChangeText={(v) => {
              S.jrQ = v;
              render();
            }}
            placeholder="Search your notebook"
            placeholderTextColor={t.faint}
            style={{ flex: 1, color: t.ink, fontSize: 16, fontWeight: "700" }}
            autoCorrect={false}
            onFocus={() => revealFocusedInput()}
          />
        </View>
        <View style={{ gap: 10, paddingBottom: 30 }}>
          {q ? (
            M.length ? (
              M.slice()
                .reverse()
                .map((x: any) => (
                  <Btn key={x.id} a="jr-goto" v={x.id} style={{ padding: 12, borderRadius: 12, borderWidth: 1.5, borderColor: t.line, backgroundColor: mix(t.accent, 3, t.surface2), alignItems: "flex-start" }}>
                    <Txt d w={900} size={14} caps>{jrDate(x.date)}</Txt>
                    {x.title ? <Txt w={800} size={15.5}>{esc(x.title)}</Txt> : null}
                    <Txt size={15} color={mix(t.ink, 88, t.muted)} numberOfLines={3}>{esc(x.text || "")}</Txt>
                  </Btn>
                ))
            ) : (
              <Hint>{`No entries match “${esc(q)}”.`}</Hint>
            )
          ) : (
            <Hint>Type to search every page.</Hint>
          )}
        </View>
      </Page>
    );
  }

  if (!n) {
    return (
      <Page>
        {head}
        <View style={{ minHeight: 420, padding: 30, borderRadius: 18, borderWidth: 1.5, borderColor: t.line, backgroundColor: mix(t.accent, 3, t.surface), alignItems: "center", justifyContent: "center", gap: 10 }}>
          <Icon name="book-open" size={44} color={t.accent} />
          <Txt d w={900} size={24} caps>Your notebook</Txt>
          <Txt size={15} color={t.muted} center style={{ lineHeight: 21 }}>Write how your days go: wins, struggles, what you learned. Each entry becomes a page you can flip back through.</Txt>
          <PrimaryBtn a="jr-new" icon="notebook-pen" label="Write the first page" style={{ marginTop: 10, height: 46 } as any} />
        </View>
      </Page>
    );
  }

  const m = jrMood(e.mood);
  const parts = jrParts(e);
  const paperBg = mix(t.accent, 3, t.surface);
  const rule = mix(t.accent, 22, t.line);

  return (
    <Page bottom={140}>
      {head}
      <View style={{ marginBottom: 96 }}>
        <View
          style={{
            position: "relative",
            minHeight: 420,
            paddingTop: 18,
            paddingRight: 18,
            paddingBottom: 64,
            paddingLeft: 42,
            borderTopLeftRadius: 6,
            borderTopRightRadius: 18,
            borderBottomRightRadius: 18,
            borderBottomLeftRadius: 6,
            backgroundColor: paperBg,
            borderWidth: 1.5,
            borderColor: t.line,
            boxShadow: `4px 4px 0 ${t.surface2}, 8px 8px 0 ${mix(t.line, 60, "transparent")}, 0px 14px 30px rgba(0,0,0,.18)`,
          }}
        >
          <View style={{ position: "absolute", left: 30, top: 0, bottom: 0, width: 1.5, backgroundColor: mix("#E0574A", 55, "transparent") }} />
          <View style={{ position: "absolute", left: 8, top: 30, bottom: 30, justifyContent: "space-between" }}>
            {[0, 1, 2, 3, 4].map((k) => (
              <View key={k} style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: t.bg, boxShadow: "inset 0px 2px 2px rgba(0,0,0,.35)" }} />
            ))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 28 }}>
            <Txt d w={900} size={13} caps ls={0.8} color={t.muted} numberOfLines={1} style={{ flex: 1 }}>{jrStamp(e)}</Txt>
            {m ? (
              <Txt w={800} size={11} color={m[2]} style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99, backgroundColor: mix(m[2], 16, "transparent") }}>{m[1]}</Txt>
            ) : null}
          </View>
          <TextInput
            value={e.title || ""}
            onChangeText={(v) => jrFieldEdit(e.id, "title", v.slice(0, 60))}
            placeholder="Title"
            placeholderTextColor={t.faint}
            maxLength={60}
            onFocus={() => revealFocusedInput()}
            style={{
              width: "100%",
              height: 42,
              marginTop: 4,
              color: t.ink,
              fontSize: 24,
              lineHeight: 40,
              borderBottomWidth: 2,
              borderBottomColor: mix(t.accent, 45, t.line),
              ...display(900),
            }}
          />
          <View style={{ marginTop: 6 }}>
            {parts.map((pt: any, k: number) => {
              const tm = new Date(pt.at);
              return (
                <View key={k}>
                  {k ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, height: 28 }}>
                      <View style={{ flex: 1, height: 1.5, backgroundColor: mix(t.accent, 50, t.line) }} />
                      <Txt d w={900} size={11.5} ls={1} style={{ paddingHorizontal: 8, paddingVertical: 1, borderRadius: 99, backgroundColor: mix(t.accent, 14, t.surface2), color: t.accentInk }}>
                        {`${String(tm.getHours()).padStart(2, "0")}:${String(tm.getMinutes()).padStart(2, "0")}`}
                      </Txt>
                      <View style={{ flex: 1, height: 1.5, backgroundColor: mix(t.accent, 50, t.line) }} />
                    </View>
                  ) : null}
                  <TextInput
                    value={pt.text || ""}
                    onChangeText={(v) => jrFieldEdit(e.id, "part", v, k)}
                    placeholder={k ? "Keep writing…" : "Write anything…"}
                    placeholderTextColor={t.faint}
                    multiline
                    textAlignVertical="top"
                    onFocus={() => revealFocusedInput()}
                    style={{
                      width: "100%",
                      minHeight: k === parts.length - 1 ? 280 : 28,
                      color: t.ink,
                      fontSize: 16,
                      lineHeight: 28,
                      padding: 0,
                      backgroundImage: `repeating-linear-gradient(180deg, transparent 0 21px, ${rule} 21px 22px, transparent 22px 28px)`,
                    }}
                  />
                </View>
              );
            })}
          </View>
          <Btn a="jr-turn" v={-1} disabled={i <= 0} accessibilityLabel="Previous page" style={{ position: "absolute", bottom: 12, left: 42, width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: t.surface2, borderWidth: 1.5, borderColor: t.line, opacity: i <= 0 ? 0.25 : 1 }}>
            <Icon name="chevron-left" size={22} color={t.ink} />
          </Btn>
          <Txt d w={900} size={13} color={t.faint} style={{ position: "absolute", left: "50%", bottom: 24, transform: [{ translateX: -20 }] }}>{`${i + 1} / ${n}`}</Txt>
          <Btn a="jr-turn" v={1} disabled={i >= n - 1} accessibilityLabel="Next page" style={{ position: "absolute", bottom: 12, right: 14, width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: t.surface2, borderWidth: 1.5, borderColor: t.line, opacity: i >= n - 1 ? 0.25 : 1 }}>
            <Icon name="chevron-right" size={22} color={t.ink} />
          </Btn>
        </View>
      </View>
      <Btn a="jr-new" accessibilityLabel="New page" style={{ position: "absolute", alignSelf: "center", bottom: 18, width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center", backgroundColor: t.accent, boxShadow: `0px 8px 22px rgba(0,0,0,.3), 0px 0px 0px 4px ${t.bg}` }}>
        <Icon name="plus" size={30} color={t.onAccent} />
      </Btn>
    </Page>
  );
}
