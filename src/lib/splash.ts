import * as SplashScreen from 'expo-splash-screen';
import { NativeModules, Platform } from 'react-native';

let hidden = false;
const listeners = new Set<() => void>();

/** Hide native sky overlay + expo splash once BrandedSplash has painted. */
export function hideAppSplash() {
  if (hidden) return;
  hidden = true;
  if (Platform.OS === 'android') {
    NativeModules.PeekNPaintSplash?.hideOverlay?.();
  }
  void SplashScreen.hideAsync().catch(() => undefined);
  listeners.forEach((listener) => listener());
}

export function isAppSplashHidden() {
  return hidden;
}

export function onAppSplashHidden(listener: () => void) {
  if (hidden) {
    listener();
    return () => undefined;
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
