import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush, InkCloud } from '@/components/brush-frame';
import { Backdrop } from '@/components/ui';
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

type Props = {
  onDone?: () => void;
  /** Called once the cartoon splash has laid out (safe to dismiss native splash). */
  onReady?: () => void;
  ready?: boolean;
  holdMs?: number;
};

/** Cartoon brand splash — mount under the native splash, then dismiss native via onReady. */
export function BrandedSplash({ onDone, onReady, ready = true, holdMs = 2200 }: Props) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const bob = useSharedValue(0);
  const pop = useSharedValue(reduceMotion ? 1 : 0.55);
  const starSpin = useSharedValue(0);
  const sparkle = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      pop.value = 1;
      bob.value = 0;
      return;
    }
    pop.value = withSpring(1, { damping: 9, stiffness: 120 });
    bob.value = withDelay(
      280,
      withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
    starSpin.value = withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1, false);
    sparkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }),
        withTiming(0.35, { duration: 700, easing: Easing.in(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [bob, pop, reduceMotion, sparkle, starSpin]);

  useEffect(() => {
    if (!ready || !onDone) return;
    const wait = reduceMotion ? Math.min(450, holdMs) : holdMs;
    const timer = setTimeout(onDone, wait);
    return () => clearTimeout(timer);
  }, [holdMs, onDone, ready, reduceMotion]);

  const mascot = useAnimatedStyle(() => ({
    transform: [
      { scale: pop.value },
      { translateY: -12 * bob.value },
      { rotate: `${-5 + bob.value * 10}deg` },
    ],
  }));

  const starA = useAnimatedStyle(() => ({
    opacity: 0.35 + sparkle.value * 0.65,
    transform: [{ rotate: `${starSpin.value}deg` }, { scale: 0.85 + sparkle.value * 0.25 }],
  }));

  const starB = useAnimatedStyle(() => ({
    opacity: 0.45 + (1 - sparkle.value) * 0.55,
    transform: [{ rotate: `${-starSpin.value}deg` }, { scale: 0.9 + (1 - sparkle.value) * 0.2 }],
  }));

  return (
    <Backdrop>
      <View
        style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 28 }]}
        onLayout={() => {
          // Brush/WordArt need a frame after parent layout — match iAEON: hide only when UI is ready.
          requestAnimationFrame(() => {
            requestAnimationFrame(() => onReady?.());
          });
        }}>
        <InkCloud width={110} style={styles.cloudA} />
        <InkCloud width={82} style={styles.cloudB} />

        <View style={styles.stage}>
          <Animated.View style={[styles.mascotWrap, mascot]}>
            <Brush style={styles.card} lift={8} seed={7}>
              <WordArt wordId="tiger" fills={tigerFills} size={168} />
            </Brush>
            <Animated.View style={[styles.star, styles.starTL, starA]}>
              <Brush style={styles.starFace} seed={11}>
                <Text style={styles.starText}>★</Text>
              </Brush>
            </Animated.View>
            <Animated.View style={[styles.star, styles.starBR, starB]}>
              <Brush style={[styles.starFace, styles.starMint]} seed={12}>
                <Text style={styles.starText}>✦</Text>
              </Brush>
            </Animated.View>
          </Animated.View>
        </View>

        <View style={styles.copy}>
          <Brush style={styles.brand} seed={4}>
            <Text style={styles.brandText}>PeekNPaint</Text>
          </Brush>
          <Text style={styles.tagline}>Point. Learn. Colour.</Text>
          <Text style={styles.sub}>Words you can see, hear, and paint.</Text>
        </View>
      </View>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  cloudA: { top: 96, left: 8 },
  cloudB: { top: 150, right: 12 },
  stage: { alignItems: 'center', marginBottom: 28 },
  mascotWrap: { alignItems: 'center', justifyContent: 'center' },
  card: {
    width: 228,
    height: 214,
    borderRadius: 42,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  star: { position: 'absolute' },
  starTL: { top: -10, left: -18 },
  starBR: { bottom: 8, right: -16 },
  starFace: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starMint: { backgroundColor: colors.mint },
  starText: { color: '#fff', fontSize: 20, marginTop: -1 },
  copy: { alignItems: 'center', gap: 8 },
  brand: {
    backgroundColor: colors.yellow,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
    transform: [{ rotate: '-3deg' }],
  },
  brandText: { fontFamily: fonts.black, fontSize: 28, color: colors.ink, letterSpacing: -0.4 },
  tagline: { fontFamily: fonts.black, fontSize: 26, color: colors.ink, marginTop: 10 },
  sub: { fontFamily: fonts.semi, fontSize: 15, color: colors.ink, textAlign: 'center', opacity: 0.85 },
});
