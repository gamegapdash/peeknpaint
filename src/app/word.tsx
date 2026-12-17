import { Image } from 'expo-image';
import * as Speech from 'expo-speech';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush, InkEdge } from '@/components/brush-frame';
import { SpeakerIcon } from '@/components/icons';
import { WordArt } from '@/components/word-art';
import { BackButton, PrimaryButton, SecondaryButton } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { wordById } from '@/data/words';
import { speakWord } from '@/lib/speak';
import { usePeekNPaint } from '@/store/use-peeknpaint';

export default function WordScreen() {
  const insets = useSafeAreaInsets();
  const session = usePeekNPaint((s) => s.session);
  const save = usePeekNPaint((s) => s.saveToAlbum);
  const word = wordById(session.wordId);

  useEffect(() => {
    speakWord(word.id);
    return () => {
      Speech.stop();
    };
  }, [word.id]);

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + 12 }]}>
      <View style={[styles.hero, { paddingTop: insets.top + 8 }]}>
        <BackButton onPress={() => router.back()} style={styles.back} />
        <Brush style={styles.frame} lift={6} seed={7}>
          {session.photoUri ? (
            <Image source={{ uri: session.photoUri }} style={styles.photo} contentFit="cover" />
          ) : (
            <WordArt wordId={word.id} size={190} fills={previewFills} />
          )}
        </Brush>
        <InkEdge />
      </View>
      <ScrollView contentContainerStyle={styles.copy} showsVerticalScrollIndicator={false}>
        <Brush style={styles.noun} seed={2}>
          <Text style={styles.nounText}>noun</Text>
        </Brush>
        <Text style={styles.word}>{word.en}</Text>
        {word.ipa ? <Text style={styles.ipa}>{word.ipa}</Text> : null}
        <View style={styles.pills}>
          <Brush onPress={() => speakWord(word.id, false)} style={[styles.pill, styles.listen]} lift={5} shine seed={4}>
            <SpeakerIcon size={16} />
            <Text style={styles.listenText}>Listen</Text>
          </Brush>
          <Brush onPress={() => speakWord(word.id, true)} style={[styles.pill, styles.slow]} lift={5} shine seed={6}>
            <SpeakerIcon size={16} color={colors.ink} />
            <Text style={styles.slowText}>Slow</Text>
          </Brush>
        </View>
        {word.vi ? (
          <Brush style={[styles.note, styles.tr]} seed={17}>
            <Text style={styles.trLabel}>Tiếng Việt</Text>
            <Text style={styles.trValue}>{word.vi}</Text>
          </Brush>
        ) : null}
        <Brush style={[styles.note, styles.example]} seed={15}>
          <Text style={styles.exampleLabel}>Say it in a sentence</Text>
          <Text style={styles.exampleText}>“{word.example}”</Text>
        </Brush>
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Colour it" onPress={() => router.push('/prepare')} />
        <SecondaryButton
          label="Save to album"
          onPress={() => {
            save();
            router.replace('/album');
          }}
        />
      </View>
    </View>
  );
}

const previewFills = {
  face: '#F39A3D',
  fruit: '#E85D4A',
  ball: '#4AA3DF',
  body: '#79D2FF',
  leaves: '#2ED389',
  center: '#FFD23F',
  petal: '#FF8CB3',
  muzzle: '#FFF5E4',
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  hero: { backgroundColor: colors.peach, alignItems: 'center', paddingBottom: 20, zIndex: 1 },
  back: { alignSelf: 'flex-start', marginLeft: 16 },
  frame: {
    marginTop: 8,
    backgroundColor: colors.card,
    borderRadius: 30,
    paddingTop: 9,
    paddingHorizontal: 10,
    paddingBottom: 12,
    transform: [{ rotate: '-2deg' }],
  },
  photo: { width: 210, height: 180, borderRadius: 20 },
  copy: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 },
  noun: {
    alignSelf: 'flex-start',
    backgroundColor: colors.pink,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingTop: 3,
    paddingBottom: 6,
  },
  nounText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 12 },
  word: { fontFamily: fonts.black, fontSize: 48, lineHeight: 52, color: colors.ink, marginTop: 6 },
  ipa: { fontFamily: fonts.semi, color: colors.muted, fontSize: 18, marginTop: 2 },
  pills: { flexDirection: 'row', gap: 10, marginTop: 14 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 9,
    paddingBottom: 11,
  },
  listen: { backgroundColor: colors.coral },
  listenText: { fontFamily: fonts.extra, color: '#fff', fontSize: 15 },
  slow: { backgroundColor: colors.yellow },
  slowText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 15 },
  note: { borderRadius: 22, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  tr: { marginTop: 16, backgroundColor: colors.mintSoft },
  trLabel: { fontFamily: fonts.semi, color: colors.muted, fontSize: 12 },
  trValue: { fontFamily: fonts.extra, fontSize: 26, color: colors.ink, marginTop: 2 },
  example: { marginTop: 12, backgroundColor: colors.card },
  exampleLabel: { fontFamily: fonts.extra, color: colors.muted, fontSize: 12, marginBottom: 4 },
  exampleText: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, color: colors.ink },
  footer: { paddingHorizontal: 20, gap: 10, paddingTop: 8 },
});
