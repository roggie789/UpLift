import React, { useRef } from "react";
import { Pressable, View, type PressableProps, type StyleProp, type ViewStyle, type GestureResponderEvent } from "react-native";
import { dispatch, makeBtn } from "../core/actions";
import type { Rect } from "../core/fx";

export type ViewRef = React.ComponentRef<typeof View>;

type Props = Omit<PressableProps, "style" | "onPress"> & {
  /** action name, like the prototype's data-a */
  a?: string;
  /** dataset values (id, v, day, x, s, m, �) */
  d?: Record<string, any>;
  /** shortcut for d.id / d.v */
  id?: string;
  v?: string | number;
  /** extra payload handed to the handler as b.value */
  value?: any;
  /** called instead of (or as well as, with `a`) dispatching */
  onPress?: (e: GestureResponderEvent, rect: Rect) => void;
  style?: StyleProp<ViewStyle> | ((pressed: boolean) => StyleProp<ViewStyle>);
  /** shrink slightly while held (CSS :active scale) */
  scale?: number;
  children?: React.ReactNode;
};

/** Measure a view in window coordinates (for effects anchored to it). */
export function measure(ref: React.RefObject<ViewRef | null>): Promise<Rect | null> {
  return new Promise((res) => {
    const n = ref.current;
    if (!n) return res(null);
    n.measureInWindow((x, y, w, h) => res({ left: x, top: y, width: w, height: h }));
  });
}

/**
 * The universal button. `<Btn a="toggle" id={h.id} d={{ day: k }}>` dispatches exactly like
 * `<button data-a="toggle" data-id=� data-day=�>` did, with `b.getBoundingClientRect()` = this view's box.
 */
export function Btn({ a, d, id, v, value, onPress, style, scale = 0.97, disabled, children, onPressIn, ...rest }: Props) {
  const ref = useRef<ViewRef>(null);
  const rect = useRef<Rect | null>(null);
  const pressIn = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    rect.current = { left: pageX - 20, top: pageY - 20, width: 40, height: 40 };
    ref.current?.measureInWindow((x, y, w, h) => {
      if (w || h) rect.current = { left: x, top: y, width: w, height: h };
    });
    onPressIn?.(e);
  };
  const press = (e: GestureResponderEvent) => {
    const r = rect.current || { left: e.nativeEvent.pageX, top: e.nativeEvent.pageY, width: 0, height: 0 };
    if (onPress) onPress(e, r);
    if (a) dispatch(a, makeBtn({ a, id, v, ...(d || {}) }, r, !!disabled, value), e);
  };
  return (
    <Pressable
      ref={ref}
      disabled={disabled}
      onPressIn={pressIn}
      onPress={press}
      style={({ pressed }) => {
        const s = typeof style === "function" ? style(pressed) : style;
        return [s, pressed && scale !== 1 ? { transform: [{ scale }] } : null];
      }}
      {...rest}
    >
      {children}
    </Pressable>
  );
}
