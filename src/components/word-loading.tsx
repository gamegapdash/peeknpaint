import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush, InkCloud } from '@/components/brush-frame';
import { Meter } from '@/components/ui';
import { WordArt } from '@/components/word-art';
import { colors, fonts } from '@/constants/theme';

const tigerFills = {
  face: '#F39A3D',
  earL: '#F6C7AD',
  earR: '#F6C7AD',
  muzzle: '#FFF5E4',
  nose: '#C95A6E',
  eyeL: '#1D1D1D',
  eyeR: '#1D1D1D',
  stripes: '#2B2622',
};

export function WordLoading({ progress, subtitle = 'Getting the word finder ready' }: { progress: number; subtitle?: string }) {
  const insets = useSafeAreaInsets();
  const percent = Math.max(0, Math.min(100, Math.round(progress * 100)));
  const bob = useSharedValue(0);
  const spin = useSharedValue(0);
  const drift = useSharedValue(0);

  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), -1, true);
    spin.value = withRepeat(withTiming(360, { duration: 14000, easing: Easing.linear }), -1, false);
    drift.value = withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1, false);
  }, [bob, drift, spin]);

  const mascot = useAnimatedStyle(() => ({
    transform: [{ translateY: -14 * bob.value }, { rotate: `${-4 + bob.value * 8}deg` }],
  }));
  const sun = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));
  const cloudA = useAnimatedStyle(() => ({
    transform: [{ translateX: -30 + drift.value * 70 }],
  }));
  const cloudB = useAnimatedStyle(() => ({
    transform: [{ translateX: 24 - drift.value * 60 }],
  }));

  return (
    <View style={[styles.root, { paddingTop: insets.top + 28, paddingBottom: insets.bottom + 28 }]}>
      <Animated.View style={[styles.cloudA, cloudA]}>
        <InkCloud width={104} style={styles.still} />
      </Animated.View>
      <Animated.View style={[styles.cloudB, cloudB]}>
        <InkCloud width={78} style={styles.still} />
      </Animated.View>
      <Animated.View style={[styles.sunWrap, sun]}>
        {Array.from({ length: 8 }, (_, index) => (
          <View key={index} style={[styles.raySlot, { transform: [{ rotate: `${index * 45}deg` }, { translateY: -46 }] }]}>
            <Brush style={styles.ray} seed={index + 1} />
          </View>
        ))}
        <Brush style={styles.sunCore} seed={21} />
      </Animated.View>

      <Animated.View style={[styles.stage, mascot]}>
        <Brush style={styles.card} lift={7} seed={7}>
          <WordArt wordId="tiger" fills={tigerFills} size={150} />
        </Brush>
        <Brush style={styles.bubble} seed={4}>
          <Text style={styles.bubbleText}>Roar! New words!</Text>
        </Brush>
      </Animated.View>

      <Text style={styles.title}>Teaching the camera</Text>
      <Text style={styles.line}>{subtitle}</Text>
      <Meter value={Math.max(percent, 6) / 100} style={styles.track} />
      <Text style={styles.percent}>{percent}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.sky,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    overflow: 'hidden',
  },
  cloudA: { position: 'absolute', top: 86, left: 18, width: 104, height: 52 },
  cloudB: { position: 'absolute', top: 156, right: 12, width: 78, height: 39 },
  still: { position: 'relative' },
  sunWrap: {
    position: 'absolute',
    top: 36,
    right: 28,
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunCore: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.sun },
  raySlot: { position: 'absolute' },
  ray: { width: 13, height: 20, borderRadius: 6.5, backgroundColor: colors.sun },
  stage: { alignItems: 'center', marginBottom: 22 },
  card: {
    width: 200,
    height: 186,
    borderRadius: 38,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    marginTop: 12,
    backgroundColor: colors.yellow,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 9,
    transform: [{ rotate: '-2deg' }],
  },
  bubbleText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 16 },
  title: { fontFamily: fonts.black, fontSize: 32, color: colors.ink, textAlign: 'center' },
  line: { marginTop: 6, fontFamily: fonts.semi, fontSize: 16, color: colors.ink, textAlign: 'center' },
  track: { marginTop: 18, width: '100%', maxWidth: 280 },
  percent: { marginTop: 8, fontFamily: fonts.extra, fontSize: 18, color: colors.ink },
});
