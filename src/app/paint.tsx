import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';

import { ArtworkStage } from '@/components/artwork-stage';
import { Brush } from '@/components/brush-frame';
import { IconButton, MiniButton, Screen, TopBar } from '@/components/ui';
import { colors, fonts, palette } from '@/constants/theme';
import { wordById } from '@/data/words';
import { usePeekNPaint } from '@/store/use-peeknpaint';

const tools = ['Fill', 'Brush', 'Eraser', 'Magic'] as const;
const ART = 300;

export default function Paint() {
  const session = usePeekNPaint((s) => s.session);
  const fill = usePeekNPaint((s) => s.fill);
  const addStroke = usePeekNPaint((s) => s.addStroke);
  const removeLastStroke = usePeekNPaint((s) => s.removeLastStroke);
  const undo = usePeekNPaint((s) => s.undo);
  const redo = usePeekNPaint((s) => s.redo);
  const [tool, setTool] = useState<(typeof tools)[number]>('Fill');
  const [color, setColor] = useState<string>(palette[1]);
  const [draft, setDraft] = useState('');
  const toolRef = useRef(tool);
  const colorRef = useRef(color);
  const points = useRef<string[]>([]);
  const box = useRef({ x: 0, y: 0, w: ART, h: ART * 0.95 });
  const stageRef = useRef<any>(null);
  toolRef.current = tool;
  colorRef.current = color;
  const word = wordById(session.wordId);

  function toViewBox(pageX: number, pageY: number) {
    const vx = Math.max(0, Math.min(200, ((pageX - box.current.x) / box.current.w) * 200));
    const vy = Math.max(0, Math.min(190, ((pageY - box.current.y) / box.current.h) * 190));
    return `${vx.toFixed(1)},${vy.toFixed(1)}`;
  }

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => toolRef.current === 'Brush' || toolRef.current === 'Eraser',
      onMoveShouldSetPanResponder: () => toolRef.current === 'Brush' || toolRef.current === 'Eraser',
      onPanResponderGrant: (event) => {
        const { pageX, pageY } = event.nativeEvent;
        points.current = [toViewBox(pageX, pageY)];
        setDraft(points.current.join(' '));
      },
      onPanResponderMove: (event) => {
        const { pageX, pageY } = event.nativeEvent;
        points.current = [...points.current, toViewBox(pageX, pageY)];
        setDraft(points.current.join(' '));
      },
      onPanResponderRelease: () => {
        const moved = new Set(points.current).size > 2;
        if (toolRef.current === 'Eraser' && moved) removeLastStroke();
        else if (toolRef.current === 'Brush' && moved) {
          addStroke({ id: `${Date.now()}`, color: colorRef.current, points: points.current.join(' ') });
        }
        points.current = [];
        setDraft('');
      },
    }),
  ).current;

  function onPart(id: string) {
    if (tool === 'Brush' || tool === 'Eraser') return;
    const part = word.parts.find((item) => item.id === id);
    fill(id, tool === 'Magic' ? part?.magic ?? color : color);
  }

  const drawing = tool === 'Brush' || tool === 'Eraser';

  return (
    <Screen tone="cream">
      <TopBar
        title="Colour"
        onBack={() => router.back()}
        right={
          <View style={styles.actions}>
            <IconButton label="↩" onPress={undo} />
            <IconButton label="↪" onPress={redo} />
            <MiniButton label="Done" onPress={() => router.push('/stickers')} />
          </View>
        }
      />
      <Brush style={styles.canvas} over seed={17}>
        <View
          ref={stageRef}
          style={{ width: ART, height: ART * 0.95 }}
          onLayout={() => {
            stageRef.current?.measureInWindow?.((x: number, y: number, width: number, height: number) => {
              if (width && height) box.current = { x, y, w: width, h: height };
            });
          }}
          {...(drawing ? pan.panHandlers : {})}>
        <ArtworkStage
          wordId={session.wordId}
          fills={session.fills}
          strokes={session.strokes}
          width={ART}
          detailed={session.detail > 0.45}
          paper={!session.removeBg}
          onPressPart={onPart}
          draft={draft}
          draftColor={tool === 'Eraser' ? '#F6F1E7' : color}
        />
        </View>
      </Brush>
      <View style={styles.tools}>
        {tools.map((item, index) => (
          <Brush key={item} onPress={() => setTool(item)} style={[styles.tool, tool === item && styles.toolOn]} lift={4} seed={9 + index}>
            <Text style={styles.toolText}>{item}</Text>
          </Brush>
        ))}
      </View>
      <View style={styles.palette}>
        {palette.map((swatch, index) => (
          <Brush
            key={swatch}
            onPress={() => setColor(swatch)}
            hitSlop={4}
            seed={2 + index}
            weight={color === swatch ? 1.5 : 1}
            style={[styles.swatch, { backgroundColor: swatch }, color === swatch && styles.swatchOn]}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  canvas: {
    flex: 1,
    backgroundColor: colors.paper,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tools: { flexDirection: 'row', gap: 8, marginTop: 12 },
  tool: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolOn: { backgroundColor: colors.yellow },
  toolText: { fontFamily: fonts.extra, color: colors.ink, fontSize: 13 },
  palette: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 8, height: 44 },
  swatch: { width: 34, height: 34, borderRadius: 17 },
  swatchOn: { width: 42, height: 42, borderRadius: 21 },
});
