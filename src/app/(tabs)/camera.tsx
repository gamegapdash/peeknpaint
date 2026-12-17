import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useIsFocused, usePathname } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import { CameraStage } from '@/components/camera-stage';
import { useLiveSpot } from '@/hooks/use-live-spot';
import { keepPhoto } from '@/lib/keep-photo';
import { usePeekNPaint } from '@/store/use-peeknpaint';

export default function CameraScreen() {
  const focused = useIsFocused();
  const path = usePathname();
  const camera = useRef<CameraView>(null);
  const [permission, request] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [cameraDown, setCameraDown] = useState(false);
  const setPhoto = usePeekNPaint((s) => s.setPhoto);
  const granted = !!permission?.granted && !cameraDown;
  const watching = focused && path.endsWith('/camera') && granted;
  const live = useLiveSpot(watching);
  const phase = watching ? live.phase : 'off';

  async function shoot() {
    if (busy) return;
    setBusy(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    let uri: string | undefined;
    try {
      const photo = await camera.current?.takePictureAsync({ quality: 0.72 });
      uri = photo?.uri ? await keepPhoto(photo.uri) : undefined;
    } catch {
      uri = undefined;
    }
    setPhoto(uri);
    setBusy(false);
    router.push('/word');
  }

  return (
    <CameraStage
      preview={
        granted ? (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" onMountError={() => setCameraDown(true)} />
        ) : null
      }
      phase={phase}
      locked={live.locked}
      showAllow={!cameraDown}
      allowLabel={permission ? 'Allow the camera' : 'Checking the camera…'}
      fallbackTitle={cameraDown ? 'Pick a word, then hear it' : 'The camera names what you see'}
      onAllow={request}
      onShoot={shoot}
    />
  );
}
