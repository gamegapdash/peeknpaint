import * as SplashScreen from 'expo-splash-screen';

// Call synchronously at the earliest JS tick — do not await before loading the router,
// but fire the native preventAutoHide flag as soon as the module is available.
void SplashScreen.preventAutoHideAsync();
try {
  // Keep exit instant once we intentionally hide; never fade into an empty shell.
  SplashScreen.setOptions({ duration: 1, fade: false });
} catch {
  // Older hosts may not support splash animation options.
}

import 'expo-router/entry';
