import { ReactNode } from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Brush } from '@/components/brush-frame';
import { colors, fonts } from '@/constants/theme';

const HILL_BACK = 'M0 34C40 6 92 10 150 26S262 44 320 22C350 12 376 14 390 20V120H0Z';
const HILL_FRONT = 'M0 66C52 40 108 44 176 60S300 70 390 44V120H0Z';

export function Backdrop({
  children,
  tone = 'sky',
  sun = true,
}: {
  children: ReactNode;
  tone?: 'sky' | 'cream';
  sun?: boolean;
}) {
  const sky = tone === 'sky';
  return (
    <View style={[styles.backdrop, { backgroundColor: sky ? colors.sky : colors.cream }]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {sky ? (
          <>
            {sun ? <Brush style={styles.sun} seed={21} /> : null}
            <View style={styles.hills}>
              <Svg width="100%" height="100%" viewBox="0 0 390 120" preserveAspectRatio="none">
                <Path d={HILL_BACK} fill={colors.ink} />
                <Path d={HILL_BACK} fill={colors.grassDeep} transform="translate(0 3.4)" />
                <Path d={HILL_FRONT} fill={colors.ink} />
                <Path d={HILL_FRONT} fill={colors.grass} transform="translate(0 4.2)" />
              </Svg>
            </View>
          </>
        ) : null}
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

export function Screen({
  children,
  footer,
  tone = 'sky',
}: {
  children: ReactNode;
  footer?: ReactNode;
  tone?: 'sky' | 'cream';
}) {
  const insets = useSafeAreaInsets();
  return (
    <Backdrop tone={tone}>
      <View style={[styles.screen, { paddingTop: insets.top + 8, paddingBottom: footer ? 0 : insets.bottom + 12 }]}>
        <View style={styles.body}>{children}</View>
        {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>{footer}</View> : null}
      </View>
    </Backdrop>
  );
}

export function Title({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Muted({ children, center }: { children: string; center?: boolean }) {
  return <Text style={[styles.muted, center && { textAlign: 'center' }]}>{children}</Text>;
}

export function PrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Brush onPress={onPress} style={styles.primary} lift={6} shine seed={3}>
      <Text style={styles.primaryText}>{label}</Text>
    </Brush>
  );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Brush onPress={onPress} style={styles.secondary} lift={6} seed={5}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Brush>
  );
}

export function MiniButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Brush onPress={onPress} style={styles.mini} lift={4} shine seed={6}>
      <Text style={styles.miniText}>{label}</Text>
    </Brush>
  );
}

export function IconButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Brush onPress={onPress} hitSlop={8} style={styles.iconBtn} lift={3} seed={13}>
      <Text style={styles.iconBtnText}>{label}</Text>
    </Brush>
  );
}

export function BackButton({ onPress, style }: { onPress: () => void; style?: ViewStyle }) {
  return (
    <Brush onPress={onPress} hitSlop={10} style={[styles.back, style]} lift={4} seed={9}>
      <Text style={styles.backText}>‹</Text>
    </Brush>
  );
}

export function TopBar({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <View style={styles.top}>
      {onBack ? <BackButton onPress={onBack} /> : <View style={styles.backSpace} />}
      <Text style={styles.topTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

export function Sticker({ children, color = colors.yellow, style }: { children: ReactNode; color?: string; style?: ViewStyle }) {
  return <Brush style={[styles.sticker, { backgroundColor: color }, style]}>{children}</Brush>;
}

export function Meter({ value, style }: { value: number; style?: ViewStyle }) {
  const percent = Math.max(4, Math.min(100, Math.round(value * 100)));
  return (
    <Brush style={[styles.meter, style]} seed={8}>
      <View style={[styles.meterFill, { width: `${percent}%` }]} />
    </Brush>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  sun: {
    position: 'absolute',
    top: -50,
    right: -46,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.sun,
  },
  content: { flex: 1, zIndex: 1 },
  hills: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 132 },
  screen: { flex: 1 },
  body: { flex: 1, paddingHorizontal: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 8, gap: 10 },
  title: { fontFamily: fonts.black, fontSize: 36, lineHeight: 40, color: colors.ink },
  muted: { fontFamily: fonts.semi, fontSize: 16, lineHeight: 22, color: colors.ink, marginTop: 6 },
  primary: {
    height: 66,
    borderRadius: 22,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: fonts.black, fontSize: 21, color: colors.ink },
  secondary: {
    height: 66,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontFamily: fonts.extra, fontSize: 17, color: colors.ink },
  mini: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniText: { fontFamily: fonts.extra, fontSize: 15, color: colors.ink },
  iconBtn: {
    width: 42,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: { fontFamily: fonts.extra, fontSize: 18, color: colors.ink, marginTop: -1 },
  top: { height: 56, flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  back: {
    width: 48,
    height: 50,
    borderRadius: 17,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backSpace: { width: 48 },
  backText: { fontFamily: fonts.black, fontSize: 32, lineHeight: 34, color: colors.ink, marginTop: -4 },
  topTitle: { flex: 1, textAlign: 'center', fontFamily: fonts.extra, fontSize: 20, color: colors.ink },
  right: { minWidth: 48, alignItems: 'flex-end' },
  sticker: { borderRadius: 18 },
  meter: {
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.card,
    justifyContent: 'center',
    paddingLeft: 5,
    paddingRight: 8,
  },
  meterFill: { height: 11, borderRadius: 6, backgroundColor: colors.mint, marginTop: -2 },
});
