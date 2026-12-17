import { Image, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

const SPLASH_ICON = require('../../assets/images/splash-icon.png');

/** Sky + centered app logo — matches native_splash overlay (200dp). */
export function NativeSplashBridge() {
  return (
    <View style={styles.root}>
      <Image source={SPLASH_ICON} style={styles.icon} resizeMode="contain" fadeDuration={0} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.sky,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { width: 240, height: 240 },
});
