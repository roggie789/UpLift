import React, { useEffect, useRef } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { S, useApp } from "../core/state";
import { tourAnchor } from "../logic/meta";
import { usePage } from "../app/Page";

function radiusFrom(node: React.ReactNode): number | undefined {
  if (!React.isValidElement(node)) return undefined;
  const st = StyleSheet.flatten((node.props as any)?.style) as ViewStyle | undefined;
  return typeof st?.borderRadius === "number" ? st.borderRadius : undefined;
}

/** Marks a view as a tour spotlight target. `sel` matches the selector in TOURS. */
export function TourSpot({
  sel,
  children,
  style,
  radius,
}: {
  sel: string;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
}) {
  useApp();
  const { ghost } = usePage();
  const ref = useRef<any>(null);
  const r = radius ?? radiusFrom(children) ?? 0;
  const measure = () => {
    if (ghost) return;
    ref.current?.measureInWindow?.((left: number, top: number, width: number, height: number) => {
      if (width > 1 && height > 1) tourAnchor(sel, { left, top, width, height, radius: r });
    });
  };
  useEffect(() => {
    if (ghost) return;
    measure();
    const id = S.tour ? setInterval(measure, 280) : null;
    return () => {
      if (id) clearInterval(id);
      tourAnchor(sel, null);
    };
  }, [sel, ghost, r, S.tour && S.tour.i, S.section]);
  return (
    <View ref={ref} collapsable={false} onLayout={measure} style={style}>
      {children}
    </View>
  );
}
