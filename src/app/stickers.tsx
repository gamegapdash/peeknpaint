import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import { ArtworkStage } from '@/components/artwork-stage';
import { Brush } from '@/components/brush-frame';
import { MiniButton, Screen, TopBar } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { keepPhoto } from '@/lib/keep-photo';
import type { StickerItem } from '@/store/use-peeknpaint';
import { usePeekNPaint } from '@/store/use-peeknpaint';

const TRAY = ['⭐', '❤️', '👑', 'WOW', '✨'];
const ART = 300;

export default function Stickers() {
  const session = usePeekNPaint((s) => s.session);
  const add = usePeekNPaint((s) => s.addSticker);
  const move = usePeekNPaint((s) => s.moveSticker);
  const remove = usePeekNPaint((s) => s.removeSticker);
  const [selected, setSelected] = useState<string | null>(null);

  function drop(kind: StickerItem['kind'], value: string) {
    const sticker: StickerItem = { id: `${Date.now()}`, kind, value, x: 78, y: 36, scale: 1 };
    add(sticker);
    setSelected(sticker.id);
  }

  async function mine() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (!result.canceled && result.assets[0]) drop('image', await keepPhoto(result.assets[0].uri));
  }

  return (
    <Screen tone="cream">
      <TopBar title="Stickers" onBack={() => router.back()} right={<MiniButton label="Next" onPress={() => router.push('/face')} />} />
      <Brush style={styles.canvas} over seed={17}>
        <ArtworkStage
          wordId={session.wordId}
          fills={session.fills}
          strokes={session.strokes}
          stickers={session.stickers.filter((item) => item.id !== selected)}
          width={ART}
          detailed={session.detail > 0.45}
          paper={!session.removeBg}>
          {session.stickers
            .filter((item) => item.id === selected)
            .map((sticker) => (
              <Mover key={sticker.id} sticker={sticker} onMove={(x, y) => move(sticker.id, x, y)} />
            ))}
        </ArtworkStage>
      </Brush>
      {selected ? (
        <Pressable onPress={() => { remove(selected); setSelected(null); }} style={styles.delete}>
          <Text style={styles.deleteText}>Remove sticker</Text>
        </Pressable>
      ) : <View style={{ height: 28 }} />}
      <View style={styles.tray}>
        {TRAY.map((item, index) => (
          <Brush key={item} style={styles.tile} lift={4} seed={9 + index} onPress={() => drop('emoji', item)}>
            <Text style={[styles.emoji, item.length > 2 && styles.wow]}>{item}</Text>
          </Brush>
        ))}
        <Brush style={[styles.tile, styles.mine]} lift={4} shine seed={12} onPress={mine}>
          <Text style={styles.mineText}>Mine</Text>
        </Brush>
      </View>
    </Screen>
  );
}

function Mover({ sticker, onMove }: { sticker: StickerItem; onMove: (x: number, y: number) => void }) {
  const pos = useRef(sticker);
  pos.current = sticker;
  const origin = useRef({ x: sticker.x, y: sticker.y });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        origin.current = { x: pos.current.x, y: pos.current.y };
      },
      onPanResponderMove: (_, gesture) => {
        const x = origin.current.x + (gesture.dx / ART) * 200;
        const y = origin.current.y + (gesture.dy / (ART * 0.95)) * 190;
        onMove(x, y);
      },
    }),
  ).current;
  const left = (sticker.x / 200) * ART;
  const top = (sticker.y / 190) * (ART * 0.95);
  return (
    <View {...pan.panHandlers} style={[styles.mover, { left, top }]}>
      <Text style={{ fontSize: 28 }}>{sticker.kind === 'emoji' ? sticker.value : '▣'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: colors.paper,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mover: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.ink,
    borderRadius: 12,
    backgroundColor: 'rgba(255,210,63,0.35)',
  },
  delete: { alignSelf: 'center', marginTop: 8, height: 22 },
  deleteText: { fontFamily: fonts.extra, color: colors.coral },
  tray: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 12 },
  tile: {
    width: 52,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
  wow: { fontSize: 13 },
  mine: { backgroundColor: colors.yellow },
  mineText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 12 },
});
