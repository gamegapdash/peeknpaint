import {
  Fredoka_400Regular,
  Fredoka_500Medium,
  Fredoka_600SemiBold,
  Fredoka_700Bold,
  useFonts,
} from '@expo-google-fonts/fredoka';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { LogBox, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { NativeSplashBridge } from '@/components/native-splash-bridge';
import { VlmProvider } from '@/components/vlm-provider';
import { colors } from '@/constants/theme';
import { hideAppSplash, onAppSplashHidden } from '@/lib/splash';
import { usePeekNPaint } from '@/store/use-peeknpaint';

LogBox.ignoreLogs(['Unknown event handler property']);

if (Platform.OS === 'web') {
  const report = console.error;
  console.error = (...args: unknown[]) => {
    const message = args.map((item) => String(item)).join(' ');
    if (message.includes('Unknown event handler property')) return;
    report(...args);
  };
}

SplashScreen.preventAutoHideAsync().catch(() => undefined);
try {
  SplashScreen.setOptions({ duration: 0, fade: false });
} catch {
  // Web / older hosts may not support splash animation options.
}

void SystemUI.setBackgroundColorAsync(colors.sky);

const splashBg = colors.sky;

export default function RootLayout() {
  const [fontsReady] = useFonts({
    Fredoka_400Regular,
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
  });
  const hydrated = usePeekNPaint((s) => s.hydrated);
  const [splashGone, setSplashGone] = useState(false);

  useEffect(() => {
    const finish = () => usePeekNPaint.getState().setHydrated();
    const unsubscribe = usePeekNPaint.persist.onFinishHydration(finish);
    if (usePeekNPaint.persist.hasHydrated()) finish();
    return unsubscribe;
  }, []);

  useEffect(() => onAppSplashHidden(() => setSplashGone(true)), []);

  useEffect(() => {
    const timer = setTimeout(() => hideAppSplash(), 8000);
    return () => clearTimeout(timer);
  }, []);

  const bootReady = fontsReady && hydrated;

  return (
    <GestureHandlerRootView style={styles.root}>
      {bootReady ? (
        <VlmProvider>
          <View style={styles.shell}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: splashBg },
                animation: 'slide_from_right',
              }}>
              <Stack.Screen name="index" options={{ animation: 'none' }} />
              <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
            </Stack>
          </View>
        </VlmProvider>
      ) : null}

      {!splashGone ? (
        <View style={styles.cover} pointerEvents="none">
          <NativeSplashBridge />
        </View>
      ) : null}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: splashBg, alignItems: 'center' },
  shell: { flex: 1, width: '100%', maxWidth: 480, backgroundColor: splashBg },
  cover: {
    ...StyleSheet.absoluteFill,
    backgroundColor: splashBg,
    zIndex: 100,
    elevation: 100,
  },
});
