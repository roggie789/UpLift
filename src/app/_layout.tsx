import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastHost } from '@/components/ui';
import { useStore } from '@/store/store';
import { useTheme } from '@/theme/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setReady(true));
    if (useStore.persist.hasHydrated()) setReady(true);
    return unsub;
  }, []);
  useEffect(() => { if (ready) useStore.getState().purgeDeleted(); }, [ready]);
  return (
    <SafeAreaProvider>
      <Shell ready={ready} />
    </SafeAreaProvider>
  );
}

function Shell({ ready }: { ready: boolean }) {
  const T = useTheme();
  if (!ready) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: T.bg }}><ActivityIndicator color={T.accent} /></View>;
  }
  return (
    <ToastHost>
      <StatusBar style={T.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: T.bg }, animation: 'slide_from_right' }} />
    </ToastHost>
  );
}
