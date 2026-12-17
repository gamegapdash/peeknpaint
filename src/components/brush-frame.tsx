import { ReactNode, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { brushRect, mixHex } from '@/lib/brush-path';

type Geom = { outer: string; inner: string; lip: string | null; shine: string; shineWidth: number };

const cache = new Map<string, Geom>();

const PRESS_IN = { damping: 18, stiffness: 420, mass: 0.35 };
const PRESS_OUT = { damping: 16, stiffness: 260, mass: 0.45 };

function geometry(w: number, h: number, radius: number, seed: number, lift: number, weight: number): Geom {
  const key = `${w}|${h}|${radius}|${seed}|${lift}|${weight}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const faceH = Math.max(12, h - lift);
  const scale = Math.max(0.55, Math.min(1.12, 0.45 + Math.min(w, faceH) / 100)) * weight;
  const bow = Math.max(0.5, Math.min(1.6, Math.min(w, faceH) / 34));
  const face = brushRect(w, faceH, { radius, seed, bow, thin: 1.7 * scale, thick: (lift ? 4.6 : 5.8) * scale });
  const lip = lift ? brushRect(w, faceH, { radius, seed, bow, thin: 1.9 * scale, thick: 2.3 * scale }).inner : null;
  const r = Math.min(radius, faceH / 2);
  const inset = 6.5 * scale;
  const reach = Math.max(r + 6, Math.min(w * 0.3, r + 30));
  const shine = `M${inset} ${r + 2}Q${inset} ${inset} ${r + 4} ${inset}L${reach} ${inset}`;
  const made = { outer: face.outer, inner: face.inner, lip, shine, shineWidth: 2.8 * scale };
  if (cache.size > 400) cache.clear();
  cache.set(key, made);
  return made;
}

type Props = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  hitSlop?: number;
  lift?: number;
  seed?: number;
  shine?: boolean;
  over?: boolean;
  weight?: number;
  ink?: string;
};

export function Brush({
  children,
  style,
  onPress,
  onLayout: onLayoutProp,
  hitSlop,
  lift = 0,
  seed = 1,
  shine = false,
  over = false,
  weight = 1,
  ink = colors.ink,
}: Props) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [pressed, setPressed] = useState(false);
  const sunk = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const flat = (StyleSheet.flatten(style) ?? {}) as ViewStyle;
  const { backgroundColor, borderRadius, ...box } = flat;
  const fill = typeof backgroundColor === 'string' ? backgroundColor : 'transparent';
  const radius = typeof borderRadius === 'number' ? borderRadius : 20;
  const hollow = fill === 'transparent';

  function onLayout(event: LayoutChangeEvent) {
    const w = Math.round(event.nativeEvent.layout.width * 2) / 2;
    const h = Math.round(event.nativeEvent.layout.height * 2) / 2;
    if (!size || size.w !== w || size.h !== h) setSize({ w, h });
    onLayoutProp?.(event);
  }

  function setPress(next: boolean) {
    setPressed(next);
    if (reduceMotion) {
      sunk.value = next ? 1 : 0;
      return;
    }
    sunk.value = withSpring(next ? 1 : 0, next ? PRESS_IN : PRESS_OUT);
  }

  const pad = box.paddingBottom ?? box.paddingVertical ?? box.padding;
  const root: ViewStyle = {
    ...box,
    ...(lift ? { paddingBottom: (typeof pad === 'number' ? pad : 0) + lift } : null),
    ...(size ? null : { backgroundColor: fill, borderRadius: radius, boxShadow: hollow ? undefined : `inset 0 0 0 2.5px ${ink}` }),
  };
  const moves = Array.isArray(box.transform) ? box.transform : [];
  const geom = size ? geometry(size.w, size.h, radius, seed, lift, weight) : null;
  const ring = geom ? `${geom.outer}${geom.inner}` : '';

  const pressStyle = useAnimatedStyle(() => {
    if (lift > 0) {
      return { transform: [...moves, { translateY: sunk.value * lift }] };
    }
    return { transform: [...moves, { scale: 1 - sunk.value * 0.055 }] };
  });

  function layers(isPressed: boolean) {
    if (!geom || !size) return null;
    return (
      <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
        {lift && !isPressed && geom.lip ? (
          <G transform={`translate(0 ${lift})`}>
            <Path d={geom.outer} fill={ink} />
            <Path d={geom.lip} fill={hollow ? ink : mixHex(fill, ink, 0.32)} />
          </G>
        ) : null}
        {over ? (
          <Path d={geom.outer} fill={fill} />
        ) : hollow ? (
          <Path d={ring} fill={ink} fillRule="evenodd" />
        ) : (
          <>
            <Path d={geom.outer} fill={ink} />
            <Path d={geom.inner} fill={fill} />
          </>
        )}
        {shine ? (
          <Path
            d={geom.shine}
            stroke="#FFFFFF"
            strokeOpacity={0.6}
            strokeWidth={geom.shineWidth}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
      </Svg>
    );
  }

  const top =
    over && geom && size ? (
      <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Path d={ring} fill={ink} fillRule="evenodd" />
      </Svg>
    ) : null;

  if (!onPress) {
    return (
      <View style={root} onLayout={onLayout}>
        {layers(false)}
        {children}
        {top}
      </View>
    );
  }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => setPress(true)}
      onPressOut={() => setPress(false)}
      hitSlop={hitSlop}
      onLayout={onLayout}
      style={[root, pressStyle]}>
      {layers(pressed)}
      {children}
      {top}
    </AnimatedPressable>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const EDGE_INK = 'M0 4.2C14 1.6 27 6.4 43 3.4S78 1.2 100 4V8.6C82 11.6 63 6.6 44 9.6S14 8.4 0 9.4Z';

export function InkEdge({ color = colors.ink, style }: { color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[styles.edge, style]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 12" preserveAspectRatio="none">
        <Path d={EDGE_INK} fill={color} />
      </Svg>
    </View>
  );
}

const CLOUD = 'M20 46C6 46 2 31 15 27C12 12 31 6 40 17C46 2 70 4 72 21C87 16 98 30 89 40C87 46 81 46 77 46Z';

export function InkCloud({ width = 100, style }: { width?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width, height: width / 2 }, style]}>
      <Svg width={width} height={width / 2} viewBox="0 0 100 50">
        <Path d={CLOUD} fill={colors.ink} />
        <Path d={CLOUD} fill="#FFFFFF" transform="translate(1.66 1.77) scale(0.935 0.883)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', left: 0, right: 0, bottom: -6, height: 12 },
});
