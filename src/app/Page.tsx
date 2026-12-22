import React, { createContext, useContext, useEffect, useRef } from "react";
import { View, type StyleProp, type ViewStyle, type ScrollViewProps } from "react-native";
/* RNGH ScrollView — participates in the gesture system so the section pager doesn't eat vertical scrolls. */
import { ScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeMutable } from "react-native-reanimated";

/** Set while a finger is down on a NoSwipe area; the section pager won't start. */
export const swipeBlock = makeMutable(false);

/**
 * Page context. `ghost` = this page is the swipe-preview of a neighbour section (prototype swGhost):
 * render it as its landing screen (e.g. Gym ? gym home, no entrance animations), with no side effects.
 * `navKey` changes on real navigation; pages scroll back to the top when it does.
 */
export const PageCtx = createContext<{ ghost: boolean; navKey: string; active: boolean }>({ ghost: false, navKey: "", active: true });
export const usePage = () => useContext(PageCtx);

/**
 * The prototype's `.app` column: vertical scroll, 16px side padding, 20px top, 120px bottom, 18px gap.
 * Use one per section/screen. Put things that must not scroll (overlays) outside it.
 */
export const Page = React.forwardRef<React.ComponentRef<typeof ScrollView>, { children?: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>; pad?: number; bottom?: number } & Omit<ScrollViewProps, "children">>(function Page({ children, gap = 18, style, pad = 16, bottom = 120, ...rest }, fwd) {
  const ins = useSafeAreaInsets();
  const { navKey, ghost } = usePage();
  const ref = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  useEffect(() => {
    ref.current?.scrollTo({ y: 0, animated: false });
  }, [navKey]);
  return (
    <ScrollView
      ref={(r) => {
        ref.current = r;
        if (typeof fwd === "function") fwd(r);
        else if (fwd) (fwd as any).current = r;
      }}
      style={{ flex: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      scrollEnabled={!ghost}
      bounces
      nestedScrollEnabled
      {...rest}
      contentContainerStyle={[{ paddingTop: 20 + ins.top, paddingHorizontal: pad, paddingBottom: bottom + ins.bottom, gap }, style]}
    >
      {children}
    </ScrollView>
  );
});

/** A horizontally scrolling strip that must not trigger the section swipe (prototype: overflow-x:auto elements / .no-swipe). */
export function NoSwipe({ children, style }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={style}
      onTouchStart={() => (swipeBlock.value = true)}
      onTouchEnd={() => (swipeBlock.value = false)}
      onTouchCancel={() => (swipeBlock.value = false)}
    >
      {children}
    </View>
  );
}