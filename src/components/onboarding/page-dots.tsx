import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

import { colors } from '@/constants/theme';

type Props = {
  count: number;
  width: number;
  scrollX: SharedValue<number>;
  onPress: (index: number) => void;
};

export function PageDots({ count, width, scrollX, onPress }: Props) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, i) => (
        <Pressable
          key={i}
          hitSlop={10}
          onPress={() => onPress(i)}
          accessibilityRole="button"
          accessibilityLabel={`Page ${i + 1} of ${count}`}>
          <Dot index={i} width={width} scrollX={scrollX} />
        </Pressable>
      ))}
    </View>
  );
}

function Dot({ index, width, scrollX }: { index: number; width: number; scrollX: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const progress = scrollX.value / width;
    const range = [index - 1, index, index + 1];
    return {
      width: interpolate(progress, range, [10, 30, 10], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(progress, range, [colors.card, colors.yellow, colors.card]),
      borderColor: colors.ink,
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  dot: {
    height: 10,
    borderRadius: 5,
    borderWidth: 2.5,
    borderColor: colors.ink,
  },
});
