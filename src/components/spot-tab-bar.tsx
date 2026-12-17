import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush } from '@/components/brush-frame';
import { AlbumIcon, CameraIcon, MicIcon } from '@/components/icons';
import { colors, fonts } from '@/constants/theme';

const TABS = [
  { name: 'camera', label: 'Camera' },
  { name: 'album', label: 'Album' },
  { name: 'practice', label: 'Practice' },
] as const;

const INDICATOR_SPRING = { damping: 18, stiffness: 220, mass: 0.55 };

type TabLayout = { x: number; width: number };

export function SpotTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const current = state.routes[state.index]?.name;
  const [layouts, setLayouts] = useState<Record<string, TabLayout>>({});
  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);
  const indicatorReady = useSharedValue(0);

  useEffect(() => {
    const route = state.routes[state.index];
    const layout = route ? layouts[route.key] : undefined;
    if (!layout) return;
    if (reduceMotion || indicatorReady.value < 1) {
      indicatorX.value = layout.x;
      indicatorW.value = layout.width;
      indicatorReady.value = 1;
      return;
    }
    indicatorX.value = withSpring(layout.x, INDICATOR_SPRING);
    indicatorW.value = withSpring(layout.width, INDICATOR_SPRING);
  }, [layouts, reduceMotion, state.index, state.routes]);

  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: indicatorReady.value,
    transform: [{ translateX: indicatorX.value }],
    width: indicatorW.value,
  }));

  if (current === 'camera') return null;

  function onTabLayout(key: string, event: LayoutChangeEvent) {
    const { x, width } = event.nativeEvent.layout;
    setLayouts((prev) => {
      const hit = prev[key];
      if (hit && hit.x === x && hit.width === width) return prev;
      return { ...prev, [key]: { x, width } };
    });
  }

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]}>
      <Brush style={styles.bar} lift={5} seed={15}>
        <View style={styles.row}>
          <Animated.View pointerEvents="none" style={[styles.indicator, indicatorStyle]} />
          {state.routes.map((route, index) => {
            const tab = TABS.find((item) => item.name === route.name) ?? TABS[0];
            const on = state.index === index;
            return (
              <Brush
                key={route.key}
                ink="transparent"
                seed={16}
                onPress={() => {
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (state.index !== index && !event.defaultPrevented) {
                    Haptics.selectionAsync().catch(() => undefined);
                    navigateToTab(route.key);
                  }
                }}
                onLayout={(event) => onTabLayout(route.key, event)}
                style={styles.tab}>
                <TabGlyph name={tab.name} color={colors.ink} />
                <Text style={[styles.label, on && styles.labelOn]}>{tab.label}</Text>
              </Brush>
            );
          })}
        </View>
      </Brush>
    </View>
  );
}

function TabGlyph({ name, color }: { name: (typeof TABS)[number]['name']; color: string }) {
  if (name === 'album') return <AlbumIcon color={color} />;
  if (name === 'practice') return <MicIcon color={color} />;
  return <CameraIcon color={color} />;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16 },
  bar: {
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingTop: 7,
    paddingBottom: 9,
    paddingLeft: 8,
    paddingRight: 10,
  },
  row: { flexDirection: 'row', position: 'relative' },
  indicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
    backgroundColor: colors.yellow,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingTop: 8,
    paddingBottom: 10,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  label: { fontFamily: fonts.semi, fontSize: 12, color: colors.muted },
  labelOn: { fontFamily: fonts.extra, color: colors.ink },
});
