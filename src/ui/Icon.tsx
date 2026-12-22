import React, { memo } from "react";
import { SvgXml } from "react-native-svg";
import { ICONS } from "./iconData";

/**
 * The prototype's `ic(name)`: a 24×24 Lucide-style stroke icon (stroke 2, round caps) in the current colour.
 * Default size 18, like `svg.i`.
 */
export const Icon = memo(function Icon({ name, size = 18, color = "#000", strokeWidth = 2, fill = "none" }: { name: string; size?: number; color?: string; strokeWidth?: number; fill?: string }) {
  const body = ICONS[name] || ICONS["sparkles"];
  const xml = `<svg viewBox="0 0 24 24" fill="${fill}" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" color="${color}">${body.replace(/currentColor/g, color)}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
});
