import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush } from '@/components/brush-frame';
import { GridIcon, SpeakerIcon } from '@/components/icons';
import { WordArt } from '@/components/word-art';
import { WordLoading } from '@/components/word-loading';
import { colors, fonts } from '@/constants/theme';
import { WORDS, wordById, type Word } from '@/data/words';
import type { SpotPhase } from '@/hooks/use-live-spot';
import type { SpotGuess } from '@/lib/guess';
import { speakWord } from '@/lib/speak';
import { usePeekNPaint } from '@/store/use-peeknpaint';

function sameDay(time: number) {
  const date = new Date(time);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
}

export function CameraStage({
  mode = 'live',
  preview,
  phase,
  locked,
  busy = false,
  capturedUri = null,
  notice = null,
  statusLine,
  showAllow,
  allowLabel,
  fallbackTitle,
  progress = 0,
  onAllow,
  onShoot,
}: {
  mode?: 'live' | 'capture';
  preview: ReactNode;
  phase: SpotPhase;
  locked: SpotGuess | null;
  busy?: boolean;
  capturedUri?: string | null;
  notice?: string | null;
  statusLine?: string;
  showAllow: boolean;
  allowLabel: string;
  fallbackTitle: string;
  progress?: number;
  onAllow: () => void;
  onShoot: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [picker, setPicker] = useState(false);
  const [held, setHeld] = useState<string | null>(null);
  const wordId = usePeekNPaint((s) => s.session.wordId);
  const setWord = usePeekNPaint((s) => s.setWord);
  const album = usePeekNPaint((s) => s.album);
  const today = new Set(album.filter((item) => sameDay(item.createdAt)).map((item) => item.wordId)).size;
  const showChoices = !busy && (picker || phase !== 'ready');
  const spotted = locked?.wordId ?? null;
  const kept = held && spotted && spotted !== held ? null : held;
  const displayId = picker ? wordId : (kept ?? spotted ?? wordId);
  const word = wordById(displayId);
  const named = mode === 'capture' ? phase === 'off' || kept === wordId : phase === 'off' || !!spotted || kept === wordId;
  const heard = useRef<string | null>(null);

  useEffect(() => {
    if (!spotted || picker || (held && spotted === held)) {
      if (!spotted) heard.current = null;
      return;
    }
    if (spotted !== wordId) {
      setWord(spotted);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    if (heard.current === spotted) return;
    heard.current = spotted;
    speakWord(spotted);
  }, [held, picker, setWord, spotted, wordId]);

  const choose = useCallback(
    (id: string) => {
      setHeld(id);
      setWord(id);
      setPicker(false);
      speakWord(id);
      Haptics.selectionAsync().catch(() => undefined);
    },
    [setWord],
  );

  const renderChoice = useCallback(
    ({ item }: { item: Word }) => <ChoiceCard item={item} active={item.id === displayId} onSelect={choose} />,
    [choose, displayId],
  );

  if (phase === 'loading') return <WordLoading progress={progress} subtitle={statusLine} />;

  const bubbleCopy = busy
    ? { title: 'Looking closely…', line: 'Finding the English word' }
    : notice
      ? { title: 'Try again', line: notice }
      : named
        ? { title: word.en, line: word.ipa }
        : phase === 'error'
          ? { title: 'Almost', line: 'Pick a word, or try the camera again' }
          : mode === 'capture'
            ? { title: 'Snap to name!', line: 'Put one thing in the frame and tap' }
            : { title: 'Looking…', line: 'Point at one thing in the middle' };

  const showWordMeta = !busy && !notice && named;

  return (
    <View style={styles.root}>
      {preview ?? (
        <View style={[StyleSheet.absoluteFill, styles.fallback]}>
          <Brush style={styles.fallbackCard} lift={6} seed={7}>
            <WordArt wordId={wordId} size={112} />
            <Text style={styles.fallbackTitle}>{fallbackTitle}</Text>
            {showAllow ? (
              <Brush onPress={onAllow} style={styles.allow} lift={4} shine seed={6}>
                <Text style={styles.allowText}>{allowLabel}</Text>
              </Brush>
            ) : null}
          </Brush>
        </View>
      )}

      {capturedUri ? <Image source={{ uri: capturedUri }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}

      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Brush style={styles.chip} seed={2}>
          <Text style={styles.chipText}>EN</Text>
        </Brush>
        <Brush style={[styles.chip, styles.chipSun]} seed={6}>
          <Text style={styles.chipText}>{`Today ${today}`}</Text>
        </Brush>
      </View>

      {preview && !busy ? <Finder hunting={mode === 'live' && !locked && phase === 'ready'} /> : null}

      {busy ? (
        <View pointerEvents="none" style={styles.scanOverlay}>
          <Brush style={styles.scanCard} lift={6} seed={9}>
            <ActivityIndicator size="large" color={colors.coral} />
            <Text style={styles.scanTitle}>Looking closely…</Text>
            <Text style={styles.scanSub}>Finding the English name</Text>
          </Brush>
        </View>
      ) : null}

      <View style={[styles.stack, { paddingBottom: insets.bottom + 16 }]}>
        <Bubble
          title={bubbleCopy.title}
          line={showWordMeta ? word.ipa : bubbleCopy.line}
          translation={showWordMeta && word.vi ? word.vi : undefined}
          heard={showWordMeta}
          onHear={() => {
            if (busy) return;
            if (showWordMeta) speakWord(word.id);
            else setPicker(true);
          }}
        />
        <Pressable onPress={() => !busy && setPicker((open) => !open)}>
          <Text style={styles.hint}>{showWordMeta ? 'Tap the word to hear it' : 'Or choose the word yourself'}</Text>
        </Pressable>
        {showChoices ? (
          <FlatList
            horizontal
            data={WORDS}
            keyExtractor={choiceKey}
            renderItem={renderChoice}
            getItemLayout={choiceLayout}
            initialNumToRender={6}
            maxToRenderPerBatch={6}
            windowSize={3}
            removeClippedSubviews
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.choices}
          />
        ) : null}
        <Brush style={styles.dock} lift={5} seed={15}>
          <Brush style={styles.thumb} seed={13}>
            <WordArt wordId={album[0]?.wordId ?? 'tiger'} size={44} fills={album[0]?.fills} />
          </Brush>
          <Brush onPress={busy ? undefined : onShoot} style={[styles.shutter, busy && styles.shutterBusy]} lift={6} shine seed={11}>
            <Brush style={styles.shutterCore} seed={14} />
          </Brush>
          <Brush onPress={() => !busy && router.push('/album')} style={styles.round} lift={4} shine seed={12}>
            <GridIcon />
          </Brush>
        </Brush>
      </View>
    </View>
  );
}

function Bubble({
  title,
  line,
  translation,
  heard,
  onHear,
}: {
  title: string;
  line: string;
  translation?: string;
  heard: boolean;
  onHear: () => void;
}) {
  const scale = useSharedValue(0.94);
  useEffect(() => {
    scale.value = 0.9;
    scale.value = withSpring(1, { damping: 11, stiffness: 240 });
  }, [title, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={pop}>
      <Brush onPress={onHear} style={styles.bubble} lift={6} seed={5}>
        <Brush style={styles.badge} seed={11}>
          <Text style={styles.badgeText}>★</Text>
        </Brush>
        <View style={{ flex: 1 }}>
          <Text style={styles.word}>{title}</Text>
          <Text style={styles.ipa}>{line}</Text>
          {translation ? <Text style={styles.vi}>{translation}</Text> : null}
        </View>
        <Brush style={[styles.spk, !heard && styles.spkQuiet]} shine seed={14}>
          <SpeakerIcon color={heard ? '#fff' : colors.ink} />
        </Brush>
      </Brush>
    </Animated.View>
  );
}

function Finder({ hunting }: { hunting: boolean }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = hunting ? withRepeat(withTiming(0.35, { duration: 700 }), -1, true) : withTiming(1, { duration: 180 });
  }, [hunting, opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View pointerEvents="none" style={[styles.finder, fade]}>
      <View style={[styles.corner, styles.cornerTL]} />
      <View style={[styles.corner, styles.cornerTR]} />
      <View style={[styles.corner, styles.cornerBL]} />
      <View style={[styles.corner, styles.cornerBR]} />
    </Animated.View>
  );
}

const CHOICE_STRIDE = 92;
const choiceKey = (item: Word) => item.id;
const choiceLayout = (_: ArrayLike<Word> | null | undefined, index: number) => ({
  length: CHOICE_STRIDE,
  offset: CHOICE_STRIDE * index,
  index,
});

const ChoiceCard = memo(function ChoiceCard({
  item,
  active,
  onSelect,
}: {
  item: Word;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <Brush onPress={() => onSelect(item.id)} style={[styles.choice, active && styles.choiceOn]} seed={8}>
      <WordArt wordId={item.id} size={58} />
      <Text style={styles.choiceText} numberOfLines={1}>
        {item.en}
      </Text>
    </Brush>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#16324A' },
  fallback: { backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'flex-start', paddingTop: 108, paddingHorizontal: 28 },
  fallbackCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 30,
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 16,
    paddingHorizontal: 14,
    gap: 6,
  },
  fallbackTitle: { fontFamily: fonts.extra, fontSize: 22, color: colors.ink, textAlign: 'center' },
  allow: {
    marginTop: 4,
    backgroundColor: colors.yellow,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingTop: 9,
    paddingBottom: 11,
  },
  allowText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 16 },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  chip: {
    backgroundColor: colors.card,
    borderRadius: 17,
    paddingHorizontal: 14,
    paddingTop: 5,
    paddingBottom: 8,
  },
  chipSun: { backgroundColor: colors.yellow },
  chipText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 14 },
  finder: { position: 'absolute', top: '20%', alignSelf: 'center', width: 220, height: 220 },
  corner: { position: 'absolute', width: 46, height: 46, borderColor: '#fff' },
  cornerTL: { top: 0, left: 0, borderTopWidth: 6, borderLeftWidth: 6, borderTopLeftRadius: 22 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 6, borderRightWidth: 6, borderTopRightRadius: 22 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 6, borderLeftWidth: 6, borderBottomLeftRadius: 22 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 6, borderRightWidth: 6, borderBottomRightRadius: 22 },
  stack: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, gap: 8 },
  bubble: {
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingTop: 12,
    paddingBottom: 14,
    paddingLeft: 18,
    paddingRight: 14,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    position: 'absolute',
    top: -15,
    left: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-8deg' }],
  },
  badgeText: { color: '#fff', fontSize: 13, marginTop: -2 },
  word: { fontFamily: fonts.black, fontSize: 30, color: colors.ink, lineHeight: 34 },
  ipa: { fontFamily: fonts.semi, color: colors.muted, fontSize: 15, marginTop: 1 },
  vi: { fontFamily: fonts.extra, color: colors.orangeDeep, fontSize: 16, marginTop: 2 },
  spk: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spkQuiet: { backgroundColor: colors.yellow },
  hint: {
    alignSelf: 'center',
    overflow: 'hidden',
    color: '#fff',
    backgroundColor: 'rgba(28,26,23,0.72)',
    fontFamily: fonts.extra,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  choices: { paddingVertical: 2 },
  choice: {
    width: 84,
    marginRight: 8,
    backgroundColor: colors.card,
    borderRadius: 18,
    alignItems: 'center',
    paddingTop: 3,
    paddingBottom: 8,
  },
  choiceOn: { backgroundColor: colors.yellow },
  choiceText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 13, paddingHorizontal: 6 },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cream,
    borderRadius: 34,
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: {
    width: 78,
    height: 84,
    borderRadius: 39,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterBusy: { opacity: 0.55 },
  shutterCore: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF' },
  scanOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(22, 50, 74, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 120,
  },
  scanCard: {
    backgroundColor: colors.card,
    borderRadius: 28,
    paddingHorizontal: 28,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 6,
  },
  scanTitle: { fontFamily: fonts.black, fontSize: 22, color: colors.ink, marginTop: 4 },
  scanSub: { fontFamily: fonts.semi, fontSize: 14, color: colors.muted },
  round: {
    width: 58,
    height: 62,
    borderRadius: 20,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
