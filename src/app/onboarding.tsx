import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  FadeInDown,
  FadeInUp,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush } from '@/components/brush-frame';
import type { DecorSpec } from '@/components/onboarding/floating-decor';
import { OnboardingSlide } from '@/components/onboarding/onboarding-slide';
import { PageDots } from '@/components/onboarding/page-dots';
import { Backdrop, PrimaryButton } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { usePeekNPaint } from '@/store/use-peeknpaint';

const SLIDES: {
  key: string;
  wordId: string;
  fills?: Record<string, string>;
  frameColor: string;
  title: string;
  body: string;
  decor: DecorSpec[];
}[] = [
  {
    key: 'point',
    wordId: 'tiger',
    fills: {
      face: '#F39A3D',
      earL: '#F6C7AD',
      earR: '#F6C7AD',
      muzzle: '#FFF5E4',
      nose: '#C95A6E',
      eyeL: '#1D1D1D',
      eyeR: '#1D1D1D',
      stripes: '#2B2622',
    },
    frameColor: colors.card,
    title: 'Point at things',
    body: 'Aim the camera at something nearby. PeekNPaint finds the English word for you.',
    decor: [
      { kind: 'star', color: colors.coral, x: 0.12, y: 0.18, rotate: -12, depth: 0.35, delay: 0 },
      { kind: 'chip', label: 'EN', color: colors.yellow, x: 0.88, y: 0.22, rotate: 10, depth: 0.4, delay: 120 },
      { kind: 'blob', color: colors.lilac, x: 0.1, y: 0.72, rotate: 8, depth: 0.5, delay: 220 },
      { kind: 'star', color: colors.mint, x: 0.9, y: 0.78, rotate: -8, depth: 0.3, delay: 300 },
    ],
  },
  {
    key: 'learn',
    wordId: 'apple',
    fills: { fruit: '#E85D4A', leaf: '#2ED389', stem: '#6B4A2E' },
    frameColor: colors.mintSoft,
    title: 'Hear how it sounds',
    body: 'Tap Listen to hear English, see Vietnamese, and practise saying it out loud.',
    decor: [
      { kind: 'chip', label: 'Aa', color: colors.lilac, x: 0.1, y: 0.2, rotate: -10, depth: 0.38, delay: 40 },
      { kind: 'star', color: colors.yellow, x: 0.9, y: 0.16, rotate: 14, depth: 0.28, delay: 140 },
      { kind: 'blob', color: colors.coral, x: 0.88, y: 0.7, rotate: -6, depth: 0.45, delay: 240 },
      { kind: 'star', color: colors.pink, x: 0.14, y: 0.8, rotate: 8, depth: 0.55, delay: 320 },
    ],
  },
  {
    key: 'colour',
    wordId: 'flower',
    fills: {
      petal: '#FF8CB3',
      center: '#FFD23F',
      leaf: '#2ED389',
      stem: '#14A86A',
    },
    frameColor: colors.lilac,
    title: 'Colour your word',
    body: 'Paint each part, add stickers, then save a picture to your album.',
    decor: [
      { kind: 'blob', color: colors.coral, x: 0.14, y: 0.16, rotate: -14, depth: 0.32, delay: 0 },
      { kind: 'blob', color: colors.yellow, x: 0.9, y: 0.24, rotate: 12, depth: 0.4, delay: 100 },
      { kind: 'star', color: colors.mint, x: 0.08, y: 0.68, rotate: 6, depth: 0.5, delay: 200 },
      { kind: 'chip', label: '★', color: colors.pink, x: 0.92, y: 0.76, rotate: -10, depth: 0.36, delay: 280 },
    ],
  },
];

const LAST = SLIDES.length - 1;

export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const finishOnboarding = usePeekNPaint((s) => s.finishOnboarding);
  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const buttonPop = useSharedValue(1);
  const pageRef = useRef(0);
  const [page, setPage] = useState(0);
  const box = Math.min(width - 64, height * 0.38);

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollX.value = e.contentOffset.x;
  });

  useAnimatedReaction(
    () => Math.round(scrollX.value / Math.max(width, 1)),
    (current, previous) => {
      if (current === previous || current < 0 || current > LAST) return;
      runOnJS(setPage)(current);
      if (current === LAST) {
        buttonPop.value = withSequence(
          withTiming(1.06, { duration: 140 }),
          withSpring(1, { damping: 8, stiffness: 220 }),
        );
      }
    },
  );

  pageRef.current = page;

  const goTo = (index: number) => {
    const x = Math.max(0, Math.min(LAST, index)) * width;
    scrollRef.current?.scrollTo({ x, y: 0, animated: true });
    setPage(Math.max(0, Math.min(LAST, index)));
  };

  const finish = () => {
    finishOnboarding('Tiếng Việt');
    router.replace('/camera');
  };

  const onPrimary = () => {
    const current = pageRef.current;
    if (current < LAST) goTo(current + 1);
    else finish();
  };

  const lastRange = [(LAST - 1) * width, LAST * width];

  const skipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, lastRange, [1, 0], Extrapolation.CLAMP),
  }));

  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: buttonPop.value }] }));

  const enter = (delay: number) =>
    reduceMotion ? undefined : FadeInDown.delay(delay).duration(480).easing(Easing.out(Easing.cubic));

  return (
    <Backdrop sun={false}>
      <View style={[styles.safe, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 10 }]}>
        <Animated.View entering={enter(0)} style={styles.header}>
          <Brush style={styles.brand} seed={4}>
            <Text style={styles.brandText}>PeekNPaint</Text>
          </Brush>
          <Animated.View style={skipStyle} pointerEvents={page === LAST ? 'none' : 'auto'}>
            <Brush onPress={finish} style={styles.skipBtn} seed={9}>
              <Text style={styles.skip}>Skip</Text>
            </Brush>
          </Animated.View>
        </Animated.View>

        <Animated.View entering={enter(100)} style={styles.flex}>
          <Animated.ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            style={styles.flex}>
            {SLIDES.map((slide, i) => (
              <OnboardingSlide
                key={slide.key}
                index={i}
                width={width}
                box={box}
                scrollX={scrollX}
                wordId={slide.wordId}
                fills={slide.fills}
                frameColor={slide.frameColor}
                decor={slide.decor}
                title={slide.title}
                body={slide.body}
                animate={!reduceMotion}
              />
            ))}
          </Animated.ScrollView>
        </Animated.View>

        <Animated.View
          entering={reduceMotion ? undefined : FadeInUp.delay(220).duration(480)}
          style={styles.footer}>
          <PageDots count={SLIDES.length} width={width} scrollX={scrollX} onPress={goTo} />
          <Animated.View style={[styles.cta, buttonStyle]}>
            <PrimaryButton label={page === LAST ? "Let's play" : 'Next'} onPress={onPrimary} />
          </Animated.View>
        </Animated.View>
      </View>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  brand: {
    backgroundColor: colors.yellow,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 5,
    paddingBottom: 8,
    transform: [{ rotate: '-3deg' }],
  },
  brandText: { fontFamily: fonts.extra, fontSize: 16, color: colors.ink },
  skipBtn: {
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 9,
  },
  skip: { fontFamily: fonts.extra, fontSize: 15, color: colors.ink },
  footer: { paddingHorizontal: 20, gap: 16, paddingTop: 8 },
  cta: { marginTop: 2 },
});
