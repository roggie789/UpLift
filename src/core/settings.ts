import { AccessibilityInfo } from "react-native";
import { S, render } from "./state";

/* Animations follow the phone's Reduce Motion setting unless the player turns them on in the player card sheet. */
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled()
  .then((v) => {
    reduceMotion = !!v;
    render();
  })
  .catch(() => {});
AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => {
  reduceMotion = !!v;
  render();
});

export const fxForced = () => S.profile && S.profile.fx === "on";
export const reduceFX = () => !fxForced() && reduceMotion;

/* Units, sounds, vibration. Weights are always STORED in kg; lbs only changes what you see and type. */
export const KU = () => (S.profile && S.profile.units === "lb" ? "lb" : "kg");
export const UF = () => (KU() === "lb" ? 2.20462 : 1);
export const soundOn = () => !(S.profile && S.profile.sound === "off");
export const buzzOn = () => !(S.profile && S.profile.buzz === "off");
/** stored kg → number shown in an input */
export const inU = (v: any) => (v === "" || v == null ? "" : Math.round(+v * UF() * 10) / 10);
/** typed number → stored kg */
export const fromU = (v: any) => (KU() === "lb" ? +v / 2.20462 : +v);
export const BU = (v: number) => Math.round(v * UF()).toLocaleString("en-GB");
export const unitTxt = (t: any) => (KU() === "kg" ? t : String(t).replace(/(\d[\d,]*(?:\.\d+)?) kg\b/g, (m, n) => BU(+n.replace(/,/g, "")) + " lb"));
