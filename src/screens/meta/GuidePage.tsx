import React from "react";
import { View } from "react-native";
import { Page } from "../../app/Page";
import { useApp, S } from "../../core";
import { SubHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { GhostBtn } from "../../ui/kit";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { GUIDE } from "../../logic/meta";

/** Strip simple HTML guide bodies into RN text nodes. */
function GuideBody({ html }: { html: string }) {
  const t = useT();
  const parts = html
    .replace(/<\/?ul>/g, "")
    .replace(/<\/li>/g, "\n")
    .replace(/<li>/g, "• ")
    .replace(/<\/p>/g, "\n\n")
    .replace(/<p>/g, "")
    .replace(/<b>/g, "**")
    .replace(/<\/b>/g, "**")
    .trim();
  const lines = parts.split(/\n+/).filter(Boolean);
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 6 }}>
      {lines.map((line, i) => {
        const chunks = line.split(/\*\*/);
        return (
          <Txt key={i} size={14} w={600} color={t.muted} style={{ lineHeight: 21 }}>
            {chunks.map((c, j) =>
              j % 2 === 1 ? (
                <Txt key={j} size={14} w={800} color={t.ink}>{c}</Txt>
              ) : (
                c
              )
            )}
          </Txt>
        );
      })}
    </View>
  );
}

export function GuidePage() {
  useApp();
  const t = useT();
  const o = S.guideOpen;

  return (
    <Page>
      <SubHead title="How it works" back="section" backV="home" />
      <View style={{ gap: 8 }}>
        {GUIDE().map(([k, icn, title, body]) => {
          const open = o === k;
          return (
            <View key={k} style={{ borderRadius: 16, backgroundColor: t.surface, borderWidth: 1.5, borderColor: t.line, overflow: "hidden" }}>
              <Btn a="guide-sec" v={k} accessibilityState={{ expanded: open }} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 14 }}>
                <View style={{ width: 36, height: 36, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: mix(t.gc, 16, "transparent") }}>
                  <Icon name={icn} size={19} color={t.gc} />
                </View>
                <Txt w={900} size={16} style={{ flex: 1 }}>{title}</Txt>
                <Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={t.muted} />
              </Btn>
              {open ? <GuideBody html={body} /> : null}
            </View>
          );
        })}
      </View>
      <GhostBtn a="ob-replay" icon="sparkles" label="Replay the intro" style={{ width: "100%", height: 46, justifyContent: "center", marginTop: 14 } as any} />
    </Page>
  );
}
