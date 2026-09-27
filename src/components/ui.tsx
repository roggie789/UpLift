import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import { router } from 'expo-router';
import { ICON_DATA } from '@/lib/iconData';
import { alpha, useTheme, type Theme } from '@/theme/theme';

// ---------- Icon ----------
const TAGS: Record<string, React.ComponentType<any>> = { path: Path, circle: Circle, rect: Rect, line: Line, polyline: Polyline, polygon: Polygon, ellipse: Ellipse };
const camel = (k: string) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
export function Icon({ name, size = 18, color, stroke = 2 }: { name: string; size?: number; color: string; stroke?: number }) {
  const els = ICON_DATA[name] || ICON_DATA.sparkles;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {els.map(([tag, attrs], i) => {
        const C = TAGS[tag];
        const props: Record<string, string> = {};
        Object.entries(attrs).forEach(([k, v]) => { props[camel(k)] = v; });
        return <C key={i} {...props} />;
      })}
    </Svg>
  );
}

// ---------- layout ----------
export function Screen({ children, scroll = true, pad = true, fab = true }: { children: React.ReactNode; scroll?: boolean; pad?: boolean; fab?: boolean }) {
  const T = useTheme();
  const ins = useSafeAreaInsets();
  const body = (
    <View style={{ paddingHorizontal: pad ? 16 : 0, paddingTop: ins.top + 12, paddingBottom: ins.bottom + 110, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
      {children}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>{body}</ScrollView> : body}
      {fab && <HomeFab />}
    </View>
  );
}
export function HomeFab() {
  const T = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Pressable
      accessibilityLabel="Home"
      onPress={() => router.dismissTo('/')}
      style={({ pressed }) => [styles.fab, { bottom: ins.bottom + 18, backgroundColor: T.dark ? T.accent : '#2C2C2A', borderColor: T.bg, transform: [{ scale: pressed ? 0.94 : 1 }] }]}>
      <Icon name="house" size={26} color="#fff" />
    </Pressable>
  );
}
export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const T = useTheme();
  return <View style={[{ backgroundColor: T.surface, borderColor: T.line, borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 }, shadow(T), style]}>{children}</View>;
}
export const shadow = (T: Theme): ViewStyle => ({ shadowColor: '#000', shadowOpacity: T.dark ? 0.3 : 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 });

// ---------- text ----------
export function H1({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const T = useTheme();
  return <Text style={[{ fontSize: 32, fontWeight: '900', color: T.ink, letterSpacing: -0.5 }, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const T = useTheme();
  return <Text style={[{ fontSize: 19, fontWeight: '800', color: T.ink }, style]}>{children}</Text>;
}
export function Eyebrow({ children, color }: { children: React.ReactNode; color?: string }) {
  const T = useTheme();
  return <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: color || T.muted }}>{children}</Text>;
}
export function Muted({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const T = useTheme();
  return <Text style={[{ fontSize: 13, color: T.muted }, style]}>{children}</Text>;
}
export function Body({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const T = useTheme();
  return <Text style={[{ fontSize: 15, color: T.ink }, style]}>{children}</Text>;
}

// ---------- buttons ----------
export function Btn({ label, icon, onPress, kind = 'primary', color, disabled, style, small }: {
  label: string; icon?: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'dark'; color?: string; disabled?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  const T = useTheme();
  const bg = kind === 'primary' ? color || T.accent : kind === 'dark' ? T.ink : kind === 'danger' ? T.bad : T.surface;
  const fg = kind === 'ghost' ? (color || T.ink) : kind === 'dark' ? T.bg : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [{
        height: small ? 34 : 42, paddingHorizontal: small ? 12 : 16, borderRadius: 12, backgroundColor: bg, flexDirection: 'row', alignItems: 'center',
        justifyContent: 'center', gap: 6, opacity: disabled ? 0.4 : pressed ? 0.85 : 1, borderWidth: kind === 'ghost' ? 1 : 0, borderColor: T.line,
      }, style]}>
      {icon && <Icon name={icon} size={small ? 15 : 17} color={fg} />}
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 15 }}>{label}</Text>
    </Pressable>
  );
}
export function IconBtn({ name, onPress, label, active, size = 40 }: { name: string; onPress: () => void; label: string; active?: boolean; size?: number }) {
  const T = useTheme();
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: active ? T.ink : T.line, backgroundColor: active ? T.ink : T.surface, opacity: pressed ? 0.8 : 1 })}>
      <Icon name={name} size={18} color={active ? T.bg : T.ink} />
    </Pressable>
  );
}
export function SubHeader({ title, right, onBack, sub }: { title: string; right?: React.ReactNode; onBack?: () => void; sub?: React.ReactNode }) {
  const T = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconBtn name="chevron-left" label="Back" onPress={onBack || (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontSize: 26, fontWeight: '900', color: T.ink }}>{title}</Text>
        {sub}
      </View>
      {right}
    </View>
  );
}
export function Seg<V extends string>({ value, options, onChange }: { value: V; options: [V, string][]; onChange: (v: V) => void }) {
  const T = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: T.surface, borderWidth: 1, borderColor: T.line, borderRadius: 12, padding: 3 }}>
      {options.map(([v, l]) => (
        <Pressable key={v} onPress={() => onChange(v)} style={{ paddingHorizontal: 13, paddingVertical: 6, borderRadius: 9, backgroundColor: value === v ? T.ink : 'transparent' }}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: value === v ? T.bg : T.muted }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}
export function Chip({ label, icon, color, bg, border }: { label: string; icon?: string; color?: string; bg?: string; border?: string }) {
  const T = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, backgroundColor: bg || T.surface2, borderWidth: 1, borderColor: border || T.line }}>
      {icon && <Icon name={icon} size={13} color={color || T.muted} />}
      <Text style={{ fontSize: 12, fontWeight: '700', color: color || T.muted }}>{label}</Text>
    </View>
  );
}
export function Bar({ pct, color, height = 8, bg }: { pct: number; color: string; height?: number; bg?: string }) {
  const T = useTheme();
  return (
    <View style={{ height, borderRadius: height, backgroundColor: bg || T.cell, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', backgroundColor: color, borderRadius: height }} />
    </View>
  );
}
export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  const T = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 12, padding: 28, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: T.line, backgroundColor: T.surface }}>
      <Text style={{ color: T.muted, textAlign: 'center', fontSize: 14, lineHeight: 20 }}>{children}</Text>
      {action}
    </View>
  );
}

// ---------- forms ----------
export function Field({ label, value, onChangeText, placeholder, error, numeric, multiline, autoFocus, maxLength }: {
  label: string; value: string; onChangeText: (s: string) => void; placeholder?: string; error?: string; numeric?: boolean; multiline?: boolean; autoFocus?: boolean; maxLength?: number;
}) {
  const T = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Eyebrow>{label}</Eyebrow>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={T.faint} autoFocus={autoFocus} maxLength={maxLength}
        keyboardType={numeric ? 'decimal-pad' : 'default'} multiline={multiline}
        style={{ minHeight: multiline ? 100 : 44, borderRadius: 12, borderWidth: 1, borderColor: error ? T.bad : T.line, backgroundColor: T.surface2, paddingHorizontal: 12, paddingVertical: multiline ? 10 : 0, color: T.ink, fontSize: 15, textAlignVertical: multiline ? 'top' : 'center' }} />
      {!!error && <Text style={{ color: T.bad, fontSize: 13 }}>{error}</Text>}
    </View>
  );
}
export function Swatches({ colors, value, onChange }: { colors: string[]; value: string; onChange: (c: string) => void }) {
  const T = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {colors.map(c => (
        <Pressable key={c} accessibilityLabel={`Colour ${c}`} onPress={() => onChange(c)}
          style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c, alignItems: 'center', justifyContent: 'center', borderWidth: value === c ? 3 : 0, borderColor: T.surface, outlineColor: c }}>
          {value === c && <Icon name="check" size={16} color="#fff" stroke={3} />}
        </Pressable>
      ))}
    </View>
  );
}
export function IconGrid({ icons, value, color, onChange }: { icons: string[]; value: string; color: string; onChange: (i: string) => void }) {
  const T = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {icons.map(n => (
        <Pressable key={n} accessibilityLabel={n.replace(/-/g, ' ')} onPress={() => onChange(n)}
          style={{ width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: value === n ? color : 'transparent', backgroundColor: value === n ? alpha(color, 0.15) : 'transparent' }}>
          <Icon name={n} size={20} color={value === n ? color : T.muted} />
        </Pressable>
      ))}
    </View>
  );
}

// ---------- sheet (bottom modal) ----------
export function Sheet({ visible, onClose, title, eyebrow, children, footer }: {
  visible: boolean; onClose: () => void; title: string; eyebrow?: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  const T = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,.45)' }} onPress={onClose} accessibilityLabel="Close" />
        <View style={{ backgroundColor: T.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, maxHeight: '90%', paddingBottom: ins.bottom + 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 8, gap: 10 }}>
            <View style={{ flex: 1 }}>
              {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
              <Text style={{ fontSize: 22, fontWeight: '800', color: T.ink }}>{title}</Text>
            </View>
            <IconBtn name="x" label="Close" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 16 }}>{children}</ScrollView>
          {footer && <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- "tap again to confirm" ----------
export function useArm(ms = 3500) {
  const [armed, setArmed] = useState<string | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (t.current) clearTimeout(t.current); }, []);
  const arm = useCallback((key: string) => {
    setArmed(key);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setArmed(null), ms);
  }, [ms]);
  /** Returns true if this was the confirming (second) tap. */
  const tap = useCallback((key: string) => {
    if (armed === key) { setArmed(null); return true; }
    arm(key);
    return false;
  }, [armed, arm]);
  return { armed, tap, clear: () => setArmed(null) };
}

// ---------- toast ----------
type ToastT = { msg: string; action?: { label: string; run: () => void } };
const ToastCtx = createContext<(msg: string, action?: ToastT['action']) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastHost({ children }: { children: React.ReactNode }) {
  const T = useTheme();
  const ins = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastT | null>(null);
  const op = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((msg: string, action?: ToastT['action']) => {
    setToast({ msg, action });
    Animated.timing(op, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setToast(null)), 4500);
  }, [op]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 90, bottom: ins.bottom + 24, opacity: op, alignItems: 'flex-start' }}>
          <View style={{ backgroundColor: T.ink, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Text style={{ color: T.bg, fontSize: 14, flexShrink: 1 }}>{toast.msg}</Text>
            {toast.action && (
              <Pressable onPress={() => { toast.action!.run(); setToast(null); }}>
                <Text style={{ color: T.accent, fontWeight: '800' }}>{toast.action.label}</Text>
              </Pressable>
            )}
          </View>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
}

const styles = StyleSheet.create({
  fab: { position: 'absolute', right: 18, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', borderWidth: 3, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
});
