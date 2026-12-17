import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brush } from '@/components/brush-frame';
import { WordArt } from '@/components/word-art';
import { PrimaryButton, Screen, TopBar } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { usePeekNPaint } from '@/store/use-peeknpaint';

export default function Prepare() {
  const session = usePeekNPaint((s) => s.session);
  const setDetail = usePeekNPaint((s) => s.setDetail);
  const setRemoveBg = usePeekNPaint((s) => s.setRemoveBg);
  const [track, setTrack] = useState(1);
  return (
    <Screen tone="cream" footer={<PrimaryButton label="Start colouring" onPress={() => router.push('/paint')} />}>
      <TopBar title="Colouring page" onBack={() => router.back()} />
      <Brush style={styles.paper} seed={17}>
        <WordArt wordId={session.wordId} size={240} detailed={session.detail > 0.45} paper={!session.removeBg} />
      </Brush>
      <Text style={styles.label}>Detail</Text>
      <View style={styles.track} onLayout={(event) => setTrack(event.nativeEvent.layout.width)}>
        <Brush style={styles.rail} seed={8}>
          <View style={[styles.fill, { width: `${Math.max(4, session.detail * 100)}%` }]} />
        </Brush>
        <Brush style={[styles.thumb, { left: `${session.detail * 100}%` }]} seed={11} />
        <Pressable style={styles.hit} onPress={(event) => setDetail(Math.min(1, Math.max(0, event.nativeEvent.locationX / track)))} />
      </View>
      <View style={styles.ends}>
        <Text style={styles.end}>Simple</Text>
        <Text style={styles.end}>Detailed</Text>
      </View>
      <Brush style={styles.toggle} lift={5} seed={5} onPress={() => setRemoveBg(!session.removeBg)}>
        <Text style={styles.toggleText}>Remove background</Text>
        <Brush style={[styles.sw, session.removeBg && styles.swOn]} seed={3}>
          <Brush style={[styles.knob, session.removeBg && styles.knobOn]} seed={4} />
        </Brush>
      </Brush>
    </Screen>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: colors.card, borderRadius: 30, paddingVertical: 14, alignItems: 'center' },
  label: { marginTop: 18, fontFamily: fonts.extra, fontSize: 18, color: colors.ink },
  track: { marginTop: 10, height: 44, justifyContent: 'center' },
  rail: {
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.card,
    justifyContent: 'center',
    paddingLeft: 5,
    paddingRight: 8,
  },
  fill: { height: 11, borderRadius: 6, backgroundColor: colors.coral, marginTop: -2 },
  thumb: {
    position: 'absolute',
    top: 4,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.yellow,
    marginLeft: -18,
  },
  hit: { ...StyleSheet.absoluteFill },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  end: { fontFamily: fonts.semi, color: colors.ink },
  toggle: {
    marginTop: 16,
    backgroundColor: colors.card,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 16 },
  sw: { width: 62, height: 36, borderRadius: 18, backgroundColor: '#F3E2C4', justifyContent: 'center', paddingLeft: 5 },
  swOn: { backgroundColor: colors.mint },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', marginTop: -2 },
  knobOn: { marginLeft: 24 },
});
