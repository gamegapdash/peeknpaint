import * as Speech from 'expo-speech';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brush } from '@/components/brush-frame';
import { Backdrop } from '@/components/ui';
import { WordArt } from '@/components/word-art';
import { colors, fonts } from '@/constants/theme';
import { WORDS, type Word } from '@/data/words';

const keyOf = (word: Word) => word.id;

function Row({ item, index }: { item: Word; index: number }) {
  return (
    <Brush
      style={styles.row}
      lift={4}
      seed={3 + (index % 4)}
      onPress={() => {
        Speech.stop();
        Speech.speak(item.en, { language: 'en-US', rate: 0.9 });
      }}>
      <WordArt wordId={item.id} size={64} />
      <View style={styles.copy}>
        <Text style={styles.word}>{item.en}</Text>
        <Text style={styles.ipa}>{item.ipa}</Text>
      </View>
      <Brush style={styles.play} seed={6}>
        <Text style={styles.playText}>Play</Text>
      </Brush>
    </Brush>
  );
}

export default function Practice() {
  const insets = useSafeAreaInsets();
  return (
    <Backdrop>
      <FlatList
        data={WORDS}
        keyExtractor={keyOf}
        renderItem={({ item, index }) => <Row item={item} index={index} />}
        initialNumToRender={8}
        windowSize={7}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 130 }}
        ListHeaderComponent={
          <View>
            <Brush style={styles.badge} seed={2}>
              <Text style={styles.badgeText}>Later</Text>
            </Brush>
            <Text style={styles.title}>Say it back</Text>
            <Text style={styles.sub}>
              Listen, then say the word out loud. This version speaks the word. It does not listen yet.
            </Text>
          </View>
        }
      />
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.lilac,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingTop: 3,
    paddingBottom: 6,
    marginBottom: 8,
  },
  badgeText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 12 },
  title: { fontFamily: fonts.black, fontSize: 34, color: colors.ink },
  sub: { fontFamily: fonts.semi, color: colors.ink, marginTop: 6, marginBottom: 16, lineHeight: 22 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 22,
    paddingLeft: 4,
    paddingRight: 14,
    paddingVertical: 3,
    marginBottom: 10,
  },
  copy: { flex: 1 },
  word: { fontFamily: fonts.extra, fontSize: 18, color: colors.ink },
  ipa: { fontFamily: fonts.semi, color: colors.muted },
  play: {
    backgroundColor: colors.yellow,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 9,
  },
  playText: { fontFamily: fonts.extra, color: colors.ink },
});
