import React from "react";
import { View, TextInput, type ViewStyle, type StyleProp, type TextInputProps } from "react-native";
import { revealFocusedInput } from "./keyboard";
import { useT } from "../theme/theme";
import { body } from "../theme/fonts";
import { mix } from "../theme/color";
import { Btn } from "./Btn";
import { Icon } from "./Icon";
import { Txt } from "./Txt";

/* Building blocks that mirror the prototype's base CSS classes. Sizes are the CSS px values (1px = 1dp). */

type BtnLike = { a?: string; id?: string; v?: string | number; d?: Record<string, any>; onPress?: (e: any, r: any) => void; disabled?: boolean; style?: StyleProp<ViewStyle>; value?: any; accessibilityLabel?: string };

/** .card — surface box, radius 16, padding 14, gap 12 */
export function Card({ children, style, c, done }: { children?: React.ReactNode; style?: StyleProp<ViewStyle>; c?: string; done?: boolean }) {
  const t = useT();
  return (
    <View
      style={[
        { backgroundColor: t.surface, borderWidth: 1, borderColor: done && c ? mix(c, 40, t.line) : t.line, borderRadius: 16, padding: 14, gap: 12, boxShadow: t.shadow },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** .icon-btn — 40×40 rounded square with an icon */
export function IconBtn({ icon, size = 40, pressed, iconSize = 18, label, ...b }: BtnLike & { icon: string; size?: number; pressed?: boolean; iconSize?: number; label?: string }) {
  const t = useT();
  return (
    <Btn {...b} accessibilityLabel={label || b.accessibilityLabel} style={[{ width: size, height: size, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: pressed ? t.ink : t.line, backgroundColor: pressed ? t.ink : t.surface }, b.style]}>
      <Icon name={icon} size={iconSize} color={pressed ? t.bg : t.ink} />
    </Btn>
  );
}

/** .btn-primary — accent pill button */
export function PrimaryBtn({ label, icon, sm, color, textColor, children, ...b }: BtnLike & { label?: string; icon?: string; sm?: boolean; color?: string; textColor?: string; children?: React.ReactNode }) {
  const t = useT();
  const fg = textColor || t.onAccent;
  return (
    <Btn {...b} style={[{ height: sm ? 34 : 40, paddingHorizontal: sm ? 12 : 14, borderRadius: 12, backgroundColor: color || t.accent, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, opacity: b.disabled ? 0.5 : 1 }, b.style]}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      {label ? <Txt w={650} size={sm ? 14 : 15} color={fg} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{label}</Txt> : null}
      {children}
    </Btn>
  );
}

/** .ghost — outlined small button; `danger`/`armed` variants */
export function GhostBtn({ label, icon, danger, armed, children, ...b }: BtnLike & { label?: string; icon?: string; danger?: boolean; armed?: boolean; children?: React.ReactNode }) {
  const t = useT();
  const fg = armed ? "#fff" : danger ? "#C23B3B" : t.ink;
  return (
    <Btn {...b} style={[{ height: 34, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: armed ? "#C23B3B" : t.line, backgroundColor: armed ? "#C23B3B" : t.surface, flexDirection: "row", alignItems: "center", gap: 6, opacity: b.disabled ? 0.5 : 1 }, b.style]}>
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      {label ? <Txt w={600} size={13} color={fg}>{label}</Txt> : null}
      {children}
    </Btn>
  );
}

/** .seg — segmented control; options are [value, label] */
export function Seg({ options, value, a, sm, style, onPick, d }: { options: [string, string][]; value: string; a?: string; sm?: boolean; style?: StyleProp<ViewStyle>; onPick?: (v: string) => void; d?: Record<string, any> }) {
  const t = useT();
  return (
    <View style={[{ flexDirection: "row", backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 12, padding: 3 }, style]}>
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <Btn key={v} a={a} v={v} d={d} onPress={onPick ? () => onPick(v) : undefined} accessibilityState={{ selected: on }} style={{ paddingVertical: sm ? 4 : 6, paddingHorizontal: sm ? 10 : 14, borderRadius: 9, backgroundColor: on ? t.ink : "transparent" }}>
            <Txt w={600} size={sm ? 12.5 : 14} color={on ? t.bg : t.muted}>{l}</Txt>
          </Btn>
        );
      })}
    </View>
  );
}

/** .chip */
export function Chip({ icon, label, hot, color, style }: { icon?: string; label: string; hot?: boolean; color?: string; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const fg = color || (hot ? t.accentInk : t.muted);
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 2, paddingHorizontal: 8, borderRadius: 99, backgroundColor: hot ? t.accentSoft : t.surface2, borderWidth: 1, borderColor: hot ? "transparent" : t.line }, style]}>
      {icon ? <Icon name={icon} size={13} color={fg} /> : null}
      <Txt w={600} size={12} color={fg} style={{ fontVariant: ["tabular-nums"] }}>{label}</Txt>
    </View>
  );
}

/** .field — uppercase label + input */
export function Field({ label, err, children, style }: { label?: string; err?: string | false; children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Txt w={650} size={12} caps ls={0.7} color={t.muted}>{label}</Txt> : null}
      {children}
      {err ? <Txt size={13} color={t.bad}>{err}</Txt> : null}
    </View>
  );
}

/** .field input — 44 tall, radius 12, surface-2 */
export const Input = React.forwardRef<React.ComponentRef<typeof TextInput>, TextInputProps & { multiline?: boolean }>(function Input(p, ref) {
  const t = useT();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={t.faint}
      selectionColor={t.accent}
      allowFontScaling={false}
      {...p}
      onFocus={(e) => {
        p.onFocus?.(e);
        revealFocusedInput();
      }}
      style={[{ minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: t.line, backgroundColor: t.surface2, paddingHorizontal: 12, paddingVertical: p.multiline ? 10 : 0, color: t.ink, fontSize: 15, ...body(400), textAlignVertical: p.multiline ? "top" : "center" }, p.style]}
    />
  );
});

/** .hint */
export function Hint({ children, style }: { children?: React.ReactNode; style?: any }) {
  const t = useT();
  return <Txt size={13} color={t.muted} center style={style}>{children}</Txt>;
}

/** .empty — dashed placeholder box */
export function Empty({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return <View style={[{ backgroundColor: t.surface, borderWidth: 1, borderStyle: "dashed", borderColor: t.line, borderRadius: 16, paddingVertical: 36, paddingHorizontal: 16, alignItems: "center", gap: 12 }, style]}>{typeof children === "string" ? <Txt color={t.muted} center>{children}</Txt> : children}</View>;
}

/** .menu + .mrow — list of tappable settings rows */
export function Menu({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const kids = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ backgroundColor: t.surface, borderWidth: 1, borderColor: t.line, borderRadius: 16, overflow: "hidden" }, style]}>
      {kids.map((k, i) => (
        <View key={i} style={i ? { borderTopWidth: 1, borderTopColor: t.line } : null}>{k}</View>
      ))}
    </View>
  );
}
export function MRow({ icon, title, sub, count, right, chevron = true, ...b }: BtnLike & { icon?: string; title: string; sub?: string; count?: number | string; right?: React.ReactNode; chevron?: boolean }) {
  const t = useT();
  return (
    <Btn {...b} scale={1} style={(p) => [{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: p ? t.surface2 : "transparent" }, b.style as any]}>
      {icon ? (
        <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: t.surface2 }}>
          <Icon name={icon} size={18} color={t.ink} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Txt w={650} size={15} color={t.ink}>{title}</Txt>
        {sub ? <Txt size={13} color={t.muted}>{sub}</Txt> : null}
      </View>
      {count != null ? <Txt w={650} size={13} color={t.muted}>{String(count)}</Txt> : null}
      {right}
      {chevron ? <Icon name="chevron-right" size={18} color={t.muted} /> : null}
    </Btn>
  );
}

/** .sechead — small section heading with optional right-side content */
export function SecHead({ title, right, style }: { title: string; right?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }, style]}>
      <Txt d w={800} size={19}>{title}</Txt>
      {right}
    </View>
  );
}

/** .lvbar — progress bar with the glossy fill. pct 0–100. h: 5 (sm) / 8 / 14 (lg). */
export function Bar({ pct, color, track, h = 8, style }: { pct: number; color?: string; track?: string; h?: number; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const r = h >= 14 ? 8 : 5;
  return (
    <View style={[{ height: h, borderRadius: r, backgroundColor: track || t.cell, overflow: "hidden" }, style]}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", borderRadius: r, backgroundColor: color || t.accent, backgroundImage: "linear-gradient(180deg, rgba(255,255,255,.25), rgba(255,255,255,0))" }} />
    </View>
  );
}

export const Row = ({ children, gap = 12, style, wrap }: { children?: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) => (
  <View style={[{ flexDirection: "row", alignItems: "center", gap, flexWrap: wrap ? "wrap" : "nowrap" }, style]}>{children}</View>
);
