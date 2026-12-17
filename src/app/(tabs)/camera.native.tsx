import * as Haptics from 'expo-haptics';
import { router, useIsFocused, usePathname } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Camera, useCameraPermission, usePhotoOutput, type Photo } from 'react-native-vision-camera';

import { CameraStage } from '@/components/camera-stage';
import { useVlm } from '@/components/vlm-provider';
import type { SpotPhase } from '@/hooks/use-live-spot';
import { preparePhotoForVlm } from '@/lib/photo-buffer.native';
import { usePeekNPaint } from '@/store/use-peeknpaint';

export default function CameraScreen() {
  const focused = useIsFocused();
  const path = usePathname();
  const vlm = useVlm();
  const { hasPermission, requestPermission, status } = useCameraPermission();
  const [busy, setBusy] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cameraDown, setCameraDown] = useState(false);
  const setPhoto = usePeekNPaint((s) => s.setPhoto);
  const setWord = usePeekNPaint((s) => s.setWord);

  const photoOutput = usePhotoOutput({
    targetResolution: { width: 1080, height: 1440 },
    containerFormat: 'jpeg',
    quality: 0.78,
  });
  const outputs = useMemo(() => [photoOutput], [photoOutput]);

  const live = focused && path.endsWith('/camera') && hasPermission && !cameraDown;
  const phase: SpotPhase = !hasPermission || cameraDown ? 'off' : vlm.phase;

  async function shoot() {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);

    let photo: Photo | null = null;
    try {
      photo = await photoOutput.capturePhoto({ flashMode: 'off', enableShutterSound: false }, {});
      const { fileUri, buffer } = await preparePhotoForVlm(photo);
      photo.dispose();
      photo = null;

      setCapturedUri(fileUri);
      setPhoto(fileUri);

      if (vlm.phase === 'ready') {
        const guess = await vlm.identify(buffer);
        if (!guess) {
          setCapturedUri(null);
          setBusy(false);
          setNotice('Move a bit closer and snap again, or pick a word');
          return;
        }
        setWord(guess.wordId);
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      }

      setCapturedUri(null);
      setBusy(false);
      router.push('/word');
    } catch (err) {
      console.warn('Capture/VLM error', err instanceof Error ? err.message : String(err));
      setCapturedUri(null);
      setBusy(false);
      setNotice('Could not read that shot — try again');
    } finally {
      try {
        photo?.dispose();
      } catch {
        // Already disposed.
      }
    }
  }

  return (
    <CameraStage
      mode="capture"
      preview={
        hasPermission && !cameraDown ? (
          <Camera
            style={StyleSheet.absoluteFill}
            device="back"
            isActive={live}
            orientationSource="interface"
            outputs={outputs}
            onError={() => setCameraDown(true)}
          />
        ) : null
      }
      phase={phase}
      locked={null}
      busy={busy}
      capturedUri={capturedUri}
      notice={notice}
      statusLine={vlm.statusLine}
      showAllow={!cameraDown}
      allowLabel={status === 'denied' || status === 'restricted' ? 'Turn the camera on in Settings' : 'Allow the camera'}
      fallbackTitle={cameraDown ? 'Pick a word, then hear it' : 'The camera names what you see'}
      progress={vlm.progress}
      onAllow={() => {
        requestPermission().catch(() => undefined);
      }}
      onShoot={shoot}
    />
  );
}
