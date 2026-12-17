import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import { ArtworkStage } from '@/components/artwork-stage';
import { Brush } from '@/components/brush-frame';
import { MiniButton, PrimaryButton, Screen, SecondaryButton, TopBar } from '@/components/ui';
import { colors, fonts } from '@/constants/theme';
import { keepPhoto } from '@/lib/keep-photo';
import { usePeekNPaint } from '@/store/use-peeknpaint';

const ART = 300;

export default function Face() {
  const session = usePeekNPaint((s) => s.session);
  const setFace = usePeekNPaint((s) => s.setFace);
  const face = session.face;
  const faceRef = useRef(face);
  faceRef.current = face;

  async function pick(camera: boolean) {
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = camera
      ? await ImagePicker.launchCameraAsync({ cameraType: ImagePicker.CameraType.front, quality: 0.7, allowsEditing: true, aspect: [1, 1] })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (!result.canceled && result.assets[0]) {
      setFace({ uri: await keepPhoto(result.assets[0].uri), x: 68, y: 78, scale: 1 });
    }
  }

  const origin = useRef({ x: 68, y: 78 });
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !!faceRef.current,
      onPanResponderGrant: () => {
        if (faceRef.current) origin.current = { x: faceRef.current.x, y: faceRef.current.y };
      },
      onPanResponderMove: (_, gesture) => {
        const current = faceRef.current;
        if (!current) return;
        setFace({
          ...current,
          x: origin.current.x + (gesture.dx / ART) * 200,
          y: origin.current.y + (gesture.dy / (ART * 0.95)) * 190,
        });
      },
    }),
  ).current;

  return (
    <Screen tone="cream">
      <TopBar
        title="My face"
        onBack={() => router.back()}
        right={<MiniButton label="Next" onPress={() => router.push('/share')} />}
      />
      <View style={styles.stage} {...pan.panHandlers}>
        <Brush style={styles.canvas} over seed={17}>
        <ArtworkStage
          wordId={session.wordId}
          fills={session.fills}
          strokes={session.strokes}
          stickers={session.stickers}
          face={face}
          width={ART}
          detailed={session.detail > 0.45}
          paper={!session.removeBg}
        />
        {!face ? (
          <Brush style={styles.placeholder} seed={11}>
            <Text style={styles.placeholderText}>Your face</Text>
          </Brush>
        ) : null}
        </Brush>
      </View>
      <Text style={styles.help}>Drag the portrait onto the picture. Skip if you want.</Text>
      <View style={styles.row}>
        <View style={{ flex: 1 }}><SecondaryButton label="Take" onPress={() => pick(true)} /></View>
        <View style={{ flex: 1 }}><PrimaryButton label="Use photo" onPress={() => pick(false)} /></View>
      </View>
      {face ? (
        <View style={styles.scale}>
          <Brush onPress={() => setFace({ ...face, scale: Math.max(0.6, face.scale - 0.1) })} style={styles.step} lift={4} shine seed={9}>
            <Text style={styles.stepText}>−</Text>
          </Brush>
          <Brush onPress={() => setFace({ ...face, scale: Math.min(1.8, face.scale + 0.1) })} style={styles.step} lift={4} shine seed={12}>
            <Text style={styles.stepText}>+</Text>
          </Brush>
          <Pressable onPress={() => setFace(undefined)}><Text style={styles.skip}>Remove</Text></Pressable>
        </View>
      ) : (
        <Pressable onPress={() => router.push('/share')}><Text style={styles.skip}>Skip</Text></Pressable>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1 },
  canvas: {
    flex: 1,
    backgroundColor: colors.paper,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholder: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#F6C7AD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: { fontFamily: fonts.extra, fontSize: 12, color: colors.ink },
  help: { textAlign: 'center', fontFamily: fonts.semi, color: colors.ink, marginTop: 10 },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  scale: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 16, marginVertical: 10 },
  step: {
    width: 46,
    height: 50,
    borderRadius: 16,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontFamily: fonts.black, fontSize: 22, color: colors.ink },
  skip: { textAlign: 'center', fontFamily: fonts.extra, color: colors.ink, marginVertical: 8, fontSize: 16 },
});
