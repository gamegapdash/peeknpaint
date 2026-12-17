import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Brush } from '@/components/brush-frame';
import { FloatingDecor, type DecorSpec } from '@/components/onboarding/floating-decor';
import { WordArt } from '@/components/word-art';
import { colors, fonts } from '@/constants/theme';

type Props = {
  index: number;
  width: number;
  box: number;
  scrollX: SharedValue<number>;
  wordId: string;
  fills?: Record<string, string>;
  decor: DecorSpec[];
  title: string;
  body: string;
  animate: boolean;
  frameColor?: string;
};

export function OnboardingSlide({
  index,
  width,
  box,
  scrollX,
  wordId,
  fills,
  decor,
  title,
  body,
  animate,
  frameColor = colors.card,
}: Props) {
  const bob = useSharedValue(0);

  useEffect(() => {
    if (!animate) return;
    bob.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [animate, bob]);

  const range = [(index - 1) * width, index * width, (index + 1) * width];

  const artStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: interpolate(scrollX.value, range, [width * 0.22, 0, -width * 0.22], Extrapolation.CLAMP) },
      { translateY: -bob.value * 10 },
      { scale: interpolate(scrollX.value, range, [0.78, 1, 0.78], Extrapolation.CLAMP) },
      { rotate: `${interpolate(scrollX.value, range, [-7, 0, 7], Extrapolation.CLAMP)}deg` },
    ],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [{ translateX: interpolate(scrollX.value, range, [width * 0.4, 0, -width * 0.4], Extrapolation.CLAMP) }],
  }));

  const bodyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [{ translateX: interpolate(scrollX.value, range, [width * 0.62, 0, -width * 0.62], Extrapolation.CLAMP) }],
  }));

  return (
    <View style={[styles.page, { width }]}>
      <View style={styles.artArea}>
        <View style={{ width: box, height: box }}>
          <Animated.View style={[StyleSheet.absoluteFill, artStyle]}>
            <Brush
              style={[
                styles.frame,
                {
                  width: box,
                  height: box,
                  borderRadius: box * 0.18,
                  backgroundColor: frameColor,
                },
              ]}
              lift={8}
              seed={7 + index}>
              <WordArt wordId={wordId} fills={fills} size={box * 0.72} />
            </Brush>
          </Animated.View>
          {decor.map((spec, i) => (
            <FloatingDecor
              key={i}
              spec={spec}
              box={box}
              index={index}
              pageWidth={width}
              scrollX={scrollX}
              animate={animate}
            />
          ))}
        </View>
      </View>

      <View style={styles.copy}>
        <Animated.Text style={[styles.title, titleStyle]} accessibilityRole="header">
          {title}
        </Animated.Text>
        <Animated.Text style={[styles.body, bodyStyle]}>{body}</Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  artArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { alignItems: 'center', justifyContent: 'center' },
  copy: { paddingHorizontal: 28, paddingTop: 4, minHeight: 150, alignItems: 'center' },
  title: {
    fontFamily: fonts.black,
    fontSize: 30,
    lineHeight: 36,
    color: colors.ink,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  body: {
    marginTop: 10,
    fontFamily: fonts.semi,
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
    textAlign: 'center',
    opacity: 0.86,
  },
});
