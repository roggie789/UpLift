import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  findNodeHandle,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  UIManager,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

type Box = { x: number; y: number; w: number; h: number };
type ScrollNode = {
  scrollTo?: (opts: { y?: number; animated?: boolean }) => void;
  measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void;
  scrollResponderScrollNativeHandleToKeyboard?: (node: any, offset?: number, preventNegative?: boolean) => void;
  getScrollResponder?: () => ScrollNode;
};

type Entry = {
  id: number;
  node: () => ScrollNode | null;
  offset: () => number;
  setOffset: (y: number) => void;
  setPad: (n: number) => void;
};

const GAP = 24;
const scrolls = new Map<number, Entry>();
let seq = 0;
let kbOpen = false;
let kbHeight = 0;
let lastKb: KeyboardEvent | null = null;
let watch: ReturnType<typeof setInterval> | null = null;
let lastFocus: unknown = null;
const timers: ReturnType<typeof setTimeout>[] = [];

function later(fn: () => void, ms: number) {
  timers.push(setTimeout(fn, ms));
}

function clearTimers() {
  while (timers.length) clearTimeout(timers.pop());
}

function readKbHeight(e?: KeyboardEvent | null) {
  const c = e?.endCoordinates || lastKb?.endCoordinates || Keyboard.metrics?.();
  if (c && typeof c.height === "number" && c.height > 0) return c.height;
  const win = Dimensions.get("window").height;
  if (c && typeof c.screenY === "number") return Math.max(0, win - c.screenY);
  return 0;
}

function kbTop() {
  const win = Dimensions.get("window").height;
  const c = lastKb?.endCoordinates || Keyboard.metrics?.();
  if (c && typeof c.screenY === "number" && c.screenY > 0 && c.screenY < win - 40) return c.screenY;
  if (kbHeight > 0) return Math.max(0, win - kbHeight);
  return win;
}

function measure(node: any, cb: (box: Box | null) => void) {
  if (!node) {
    cb(null);
    return;
  }
  if (typeof node.measureInWindow === "function") {
    node.measureInWindow((x: number, y: number, w: number, h: number) => cb({ x, y, w, h }));
    return;
  }
  const handle = typeof node === "number" ? node : findNodeHandle(node);
  if (handle != null && UIManager.measureInWindow) {
    UIManager.measureInWindow(handle, (x, y, w, h) => cb({ x, y, w, h }));
    return;
  }
  cb(null);
}

function refreshPads() {
  const pad = kbOpen ? Math.ceil(kbHeight) + GAP : 0;
  scrolls.forEach((s) => s.setPad(pad));
}

function clearPads() {
  scrolls.forEach((s) => s.setPad(0));
}

function focusedInput() {
  const state: any = TextInput.State;
  return state?.currentlyFocusedInput?.() || null;
}

function scrollNode(s: Entry) {
  const n = s.node();
  return n?.getScrollResponder?.() || n;
}

function revealFocused() {
  const input = focusedInput();
  if (!input || !scrolls.size) return;
  measure(input, (box) => {
    if (!box) return;
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const winW = Dimensions.get("window").width;
    const list = [...scrolls.values()].sort((a, b) => a.id - b.id);
    let pending = list.length;
    let best: Entry | null = null;
    const done = () => {
      pending -= 1;
      if (pending > 0 || !best) return;
      const node = scrollNode(best);
      if (node?.scrollResponderScrollNativeHandleToKeyboard) {
        try {
          node.scrollResponderScrollNativeHandleToKeyboard(input, GAP + 12, true);
          return;
        } catch (_) {}
      }
      measure(node, (scroll) => {
        if (!scroll) return;
        const top = kbOpen ? kbTop() : Dimensions.get("window").height;
        const visTop = scroll.y + GAP;
        const visBot = Math.min(scroll.y + scroll.h, top) - GAP;
        let dy = 0;
        if (box.y + box.h > visBot) dy = box.y + box.h - visBot;
        else if (box.y < visTop) dy = box.y - visTop;
        if (Math.abs(dy) < 2) return;
        const next = Math.max(0, best!.offset() + dy);
        node?.scrollTo?.({ y: next, animated: true });
        best!.setOffset(next);
      });
    };
    list.forEach((s) => {
      measure(scrollNode(s), (scroll) => {
        if (scroll) {
          const onScreen = scroll.x + scroll.w > 8 && scroll.x < winW - 8;
          const inside = cx >= scroll.x && cx <= scroll.x + scroll.w && cy >= scroll.y && cy <= scroll.y + scroll.h;
          // Later registrations sit above earlier ones (sheets / onboarding over pages).
          if (onScreen && inside) best = s;
        }
        done();
      });
    });
  });
}

export function revealFocusedInput() {
  refreshPads();
  later(revealFocused, 50);
  later(revealFocused, 180);
  later(revealFocused, 360);
  later(revealFocused, 560);
}

function startWatch() {
  if (watch) return;
  watch = setInterval(() => {
    const cur = focusedInput();
    if (cur && cur !== lastFocus) {
      lastFocus = cur;
      revealFocusedInput();
    }
  }, 180);
}

function stopWatch() {
  if (watch) clearInterval(watch);
  watch = null;
  lastFocus = null;
}

/** Mount once near the app root so every registered scroll view can follow the keyboard. */
export function KbProvider({ children }: { children?: React.ReactNode }) {
  useEffect(() => {
    const showEvt = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const onShow = (e: KeyboardEvent) => {
      kbOpen = true;
      lastKb = e;
      kbHeight = readKbHeight(e);
      clearTimers();
      refreshPads();
      startWatch();
      revealFocusedInput();
    };
    const onHide = () => {
      kbOpen = false;
      lastKb = null;
      kbHeight = 0;
      clearTimers();
      stopWatch();
      clearPads();
    };
    const onFrame = (e: KeyboardEvent) => {
      if (!kbOpen) return;
      lastKb = e;
      kbHeight = readKbHeight(e) || kbHeight;
      refreshPads();
      later(revealFocused, 80);
    };
    const a = Keyboard.addListener(showEvt, onShow);
    const b = Keyboard.addListener(hideEvt, onHide);
    const c = Keyboard.addListener("keyboardDidChangeFrame", onFrame);
    return () => {
      a.remove();
      b.remove();
      c.remove();
      clearTimers();
      stopWatch();
    };
  }, []);
  return <>{children}</>;
}

/** Register a vertical ScrollView so a focused field can be scrolled above the keyboard. */
export function useKbAwareScroll() {
  const [pad, setPad] = useState(0);
  const offset = useRef(0);
  const nodeRef = useRef<ScrollNode | null>(null);
  useEffect(() => {
    const id = ++seq;
    scrolls.set(id, {
      id,
      node: () => nodeRef.current,
      offset: () => offset.current,
      setOffset: (y) => {
        offset.current = y;
      },
      setPad,
    });
    return () => {
      scrolls.delete(id);
    };
  }, []);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = e.nativeEvent.contentOffset.y;
  };
  return {
    pad,
    nodeRef,
    onScroll,
    scrollEventThrottle: 16 as const,
    resetOffset: () => {
      offset.current = 0;
    },
  };
}

function withKbPad(style: StyleProp<ViewStyle>, pad: number): StyleProp<ViewStyle> {
  if (!pad) return style;
  const flat = StyleSheet.flatten(style) || {};
  const base = typeof flat.paddingBottom === "number" ? flat.paddingBottom : typeof flat.padding === "number" ? flat.padding : 0;
  return [style, { paddingBottom: base + pad }];
}

/** Drop-in ScrollView that keeps the focused text box above the keyboard. */
export const KbScrollView = React.forwardRef<ScrollView, ScrollViewProps>(function KbScrollView({ onScroll, contentContainerStyle, scrollEventThrottle, ...rest }, fwd) {
  const kb = useKbAwareScroll();
  return (
    <ScrollView
      {...rest}
      ref={(r) => {
        kb.nodeRef.current = r;
        if (typeof fwd === "function") fwd(r as any);
        else if (fwd) (fwd as any).current = r;
      }}
      keyboardShouldPersistTaps={rest.keyboardShouldPersistTaps ?? "handled"}
      scrollEventThrottle={scrollEventThrottle ?? kb.scrollEventThrottle}
      onScroll={(e) => {
        kb.onScroll(e);
        onScroll?.(e);
      }}
      contentContainerStyle={withKbPad(contentContainerStyle, kb.pad)}
    />
  );
});
