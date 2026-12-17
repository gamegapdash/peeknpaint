import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Brush } from '@/components/brush-frame';
import { colors, fonts } from '@/constants/theme';

export type DecorSpec = {
  kind: 'star' | 'blob' | 'chip';
  label?: string;
  color: string;
  x: number;
  y: number;
  rotate: number;
  depth: number;
  delay: number;
};

type Props = {
  spec: DecorSpec;
  box: number;
  index: number;
  pageWidth: number;
  scrollX: SharedValue<number>;
  animate: boolean;
};

export function FloatingDecor({ spec, box, index, pageWidth, scrollX, animate }: Props) {
  const appear = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    appear.value = withDelay(180 + spec.delay, withSpring(1, { damping: 11, stiffness: 150 }));
    if (!animate) return;
    float.value = withDelay(
      spec.delay,
      withRepeat(withTiming(1, { duration: 1500 + spec.delay, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [animate, appear, float, spec.delay]);

  const size = spec.kind === 'chip' ? box * 0.16 : spec.kind === 'star' ? box * 0.12 : box * 0.09;

  const style = useAnimatedStyle(() => {
    const range = [(index - 1) * pageWidth, index * pageWidth, (index + 1) * pageWidth];
    const shift = interpolate(scrollX.value, range, [pageWidth * spec.depth, 0, -pageWidth * spec.depth], Extrapolation.CLAMP);
    const focus = interpolate(scrollX.value, range, [0.35, 1, 0.35], Extrapolation.CLAMP);
    return {
      opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP) * appear.value,
      transform: [
        { translateX: shift },
        { translateY: float.value * -8 },
        { rotate: `${spec.rotate + float.value * 8}deg` },
        { scale: focus * appear.value },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.base, { left: spec.x * box - size / 2, top: spec.y * box - size / 2, width: size, height: size }, style]}>
      <Brush style={[styles.face, { backgroundColor: spec.color, borderRadius: size * 0.34 }]} seed={3 + index}>
        {spec.kind === 'star' ? (
          <Text style={[styles.glyph, { fontSize: size * 0.42 }]}>★</Text>
        ) : spec.kind === 'chip' ? (
          <Text style={[styles.chipText, { fontSize: size * 0.28 }]}>{spec.label}</Text>
        ) : (
          <View style={[styles.blobDot, { width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14 }]} />
        )}
      </Brush>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { position: 'absolute' },
  face: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  glyph: { color: '#fff', marginTop: -1 },
  chipText: { fontFamily: fonts.extra, color: colors.ink },
  blobDot: { backgroundColor: 'rgba(255,255,255,0.55)' },
});
