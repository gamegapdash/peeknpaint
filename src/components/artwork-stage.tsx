import { ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { WordArt } from '@/components/word-art';
import type { FacePlace, StickerItem, Stroke } from '@/store/use-peeknpaint';

type Props = {
  wordId: string;
  fills?: Record<string, string>;
  strokes?: Stroke[];
  stickers?: StickerItem[];
  face?: FacePlace;
  width?: number;
  detailed?: boolean;
  paper?: boolean;
  onPressPart?: (id: string) => void;
  draft?: string;
  draftColor?: string;
  children?: ReactNode;
};

export function ArtworkStage({
  wordId,
  fills,
  strokes = [],
  stickers = [],
  face,
  width = 300,
  detailed = true,
  paper = true,
  onPressPart,
  draft,
  draftColor = '#3A3531',
  children,
}: Props) {
  const height = width * 0.95;
  return (
    <View style={[styles.stage, { width, height }]}>
      <WordArt wordId={wordId} fills={fills} size={width} detailed={detailed} paper={paper} onPressPart={onPressPart} />
      <Svg width={width} height={height} viewBox="0 0 200 190" style={StyleSheet.absoluteFill} pointerEvents="none">
        {strokes.map((stroke) => (
          <Polyline
            key={stroke.id}
            points={stroke.points}
            fill="none"
            stroke={stroke.color}
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {draft ? (
          <Polyline points={draft} fill="none" stroke={draftColor} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
      </Svg>
      {stickers.map((sticker) => (
        <View key={sticker.id} pointerEvents="none" style={[styles.sticker, { left: (sticker.x / 200) * width, top: (sticker.y / 190) * height }]}>
          {sticker.kind === 'emoji' ? (
            <Text style={{ fontSize: 28 * sticker.scale }}>{sticker.value}</Text>
          ) : (
            <Image source={{ uri: sticker.value }} style={{ width: 48 * sticker.scale, height: 48 * sticker.scale, borderRadius: 10 }} />
          )}
        </View>
      ))}
      {face ? (
        <Image
          pointerEvents="none"
          source={{ uri: face.uri }}
          style={[
            styles.face,
            {
              left: (face.x / 200) * width,
              top: (face.y / 190) * height,
              width: 64 * face.scale,
              height: 64 * face.scale,
              borderRadius: 32 * face.scale,
            },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignSelf: 'center' },
  sticker: { position: 'absolute' },
  face: { position: 'absolute', borderWidth: 3, borderColor: '#1C1A17' },
});
