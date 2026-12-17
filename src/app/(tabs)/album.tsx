import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArtworkStage } from '@/components/artwork-stage';
import { Brush } from '@/components/brush-frame';
import { Backdrop } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { wordById } from '@/data/words';
import { usePeekNPaint } from '@/store/use-peeknpaint';

export default function Album() {
  const insets = useSafeAreaInsets();
  const album = usePeekNPaint((s) => s.album);
  const open = usePeekNPaint((s) => s.openArtwork);
  const streak = usePeekNPaint((s) => s.streak());
  const coloured = album.filter((item) => Object.keys(item.fills).length || item.strokes.length).length;

  return (
    <Backdrop sun={false}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: 130, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <View>
            <Text style={styles.title}>My words</Text>
            <Text style={styles.sub}>{coloured} coloured</Text>
          </View>
          <Brush style={styles.streak} seed={6}>
            <Text style={styles.streakText}>{streak} day streak</Text>
          </Brush>
        </View>
        {album.length === 0 ? (
          <Brush style={styles.empty} seed={17}>
            <Text style={styles.emptyTitle}>Nothing saved yet</Text>
            <Text style={styles.sub}>Take a photo on the Camera tab, then colour the word.</Text>
          </Brush>
        ) : (
          <View style={styles.grid}>
            {album.map((item, index) => {
              const word = wordById(item.wordId);
              const painted = Object.keys(item.fills).length > 0 || item.strokes.length > 0;
              return (
                <Brush
                  key={item.id}
                  style={styles.tile}
                  lift={5}
                  seed={7 + (index % 4)}
                  onPress={() => {
                    open(item.id);
                    router.push(painted ? '/share' : '/word');
                  }}>
                  <ArtworkStage
                    wordId={item.wordId}
                    fills={item.fills}
                    strokes={item.strokes}
                    stickers={item.stickers}
                    face={item.face}
                    width={132}
                    detailed={item.detail > 0.45}
                    paper={!item.removeBg}
                  />
                  <Text style={styles.word}>{word.en}</Text>
                  <Text style={styles.state}>{painted ? 'Coloured' : 'Colour me'}</Text>
                </Brush>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontFamily: fonts.black, fontSize: 34, color: colors.ink },
  sub: { fontFamily: fonts.semi, color: colors.ink, marginTop: 2 },
  streak: {
    backgroundColor: colors.yellow,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 7,
    paddingBottom: 10,
    transform: [{ rotate: '2deg' }],
  },
  streakText: { fontFamily: fonts.extra, color: colors.ink },
  empty: { backgroundColor: colors.card, borderRadius: 28, padding: 22 },
  emptyTitle: { fontFamily: fonts.extra, fontSize: 22, color: colors.ink, marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47%',
    backgroundColor: colors.card,
    borderRadius: 24,
    paddingTop: 10,
    paddingBottom: 8,
    alignItems: 'center',
  },
  word: { fontFamily: fonts.extra, fontSize: 16, color: colors.ink },
  state: { fontFamily: fonts.semi, color: colors.muted, fontSize: 12, marginBottom: 4 },
});
