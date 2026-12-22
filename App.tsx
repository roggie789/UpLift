import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { FONT_ASSETS } from "./src/theme/fonts";
import { boot } from "./src/core/storage";
import { setup } from "./src/app/setup";
import { Shell } from "./src/app/Shell";

SplashScreen.preventAutoHideAsync().catch(() => {});
setup();

export default function App() {
  const [fontsOk, fontErr] = useFonts(FONT_ASSETS);
  const [booted, setBooted] = useState(false);
  useEffect(() => {
    boot()
      .catch((e) => console.warn("boot failed", e))
      .finally(() => setBooted(true));
  }, []);
  const ready = (fontsOk || !!fontErr) && booted;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>{ready ? <Shell /> : <View style={{ flex: 1, backgroundColor: "#ECEBE7" }} />}</SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
