import { Platform, type TextStyle } from "react-native";
import { Archivo_500Medium, Archivo_600SemiBold, Archivo_700Bold, Archivo_800ExtraBold, Archivo_900Black } from "@expo-google-fonts/archivo";
import { InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold } from "@expo-google-fonts/instrument-sans";
import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from "@expo-google-fonts/barlow-condensed";
import { BarlowSemiCondensed_700Bold, BarlowSemiCondensed_800ExtraBold } from "@expo-google-fonts/barlow-semi-condensed";

export const FONT_ASSETS = {
  Archivo_500Medium, Archivo_600SemiBold, Archivo_700Bold, Archivo_800ExtraBold, Archivo_900Black,
  InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold, InstrumentSans_700Bold,
  BarlowCondensed_600SemiBold, BarlowCondensed_700Bold,
  BarlowSemiCondensed_700Bold, BarlowSemiCondensed_800ExtraBold,
};

/*
 * React Native picks a font file per weight, so CSS font-weight maps to a family name here.
 * --display = Archivo, --body = Instrument Sans. Don't also set fontWeight on Android (it would fake-bold).
 */
export function display(weight: number = 800): TextStyle {
  const f = weight >= 880 ? "Archivo_900Black" : weight >= 780 ? "Archivo_800ExtraBold" : weight >= 680 ? "Archivo_700Bold" : weight >= 580 ? "Archivo_600SemiBold" : "Archivo_500Medium";
  return { fontFamily: f };
}
export function body(weight: number = 400): TextStyle {
  const f = weight >= 680 ? "InstrumentSans_700Bold" : weight >= 580 ? "InstrumentSans_600SemiBold" : weight >= 480 ? "InstrumentSans_500Medium" : "InstrumentSans_400Regular";
  return { fontFamily: f };
}
export function barlow(weight: number = 700): TextStyle {
  return { fontFamily: weight >= 680 ? "BarlowCondensed_700Bold" : "BarlowCondensed_600SemiBold" };
}
export function barlowSemi(weight: number = 800): TextStyle {
  return { fontFamily: weight >= 780 ? "BarlowSemiCondensed_800ExtraBold" : "BarlowSemiCondensed_700Bold" };
}
export const MONO = Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" });
/** font-variant-numeric: tabular-nums */
export const tabular: TextStyle = { fontVariant: ["tabular-nums"] };
