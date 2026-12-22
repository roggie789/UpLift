import React from "react";
import { Text, type TextProps, type TextStyle } from "react-native";
import { useT } from "../theme/theme";
import { body, display, MONO } from "../theme/fonts";

type Props = TextProps & {
  /** CSS-like weight; picks the right font file */
  w?: number;
  /** use the display face (Archivo) instead of the body face */
  d?: boolean;
  size?: number;
  color?: string;
  /** uppercase + letter spacing helpers */
  caps?: boolean;
  ls?: number;
  center?: boolean;
  lh?: number;
  style?: any;
};

/** Text in the app's fonts and ink colour. `<Txt d w={900} size={34}>` = the prototype's h1 style. */
export function Txt({ w = 400, d = false, size = 15, color, caps, ls, center, lh, style, ...rest }: Props) {
  const t = useT();
  /* Android Fabric crashes if letterSpacing is measured with fontSize 0. */
  const fontSize = size > 0 ? size : 15;
  const s: TextStyle = {
    ...(t.mono ? { fontFamily: MONO, fontWeight: w >= 600 ? "700" : "400" } : d ? display(w) : body(w)),
    fontSize,
    color: color || t.ink,
    ...(caps ? { textTransform: "uppercase" } : null),
    ...(ls != null ? { letterSpacing: ls } : null),
    ...(center ? { textAlign: "center" } : null),
    ...(lh != null ? { lineHeight: lh } : null),
  };
  return <Text allowFontScaling={false} {...rest} style={[s, style]} />;
}
