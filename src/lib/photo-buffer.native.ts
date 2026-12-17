import type { cv } from 'react-native-executorch';
import type { Image as NitroImage, PixelFormat } from 'react-native-nitro-image';
import type { Photo } from 'react-native-vision-camera';

import { keepPhoto } from '@/lib/keep-photo';

type ImageBuffer = cv.ImageBuffer;

const TARGET_SIZE = 512;
const VIEWFINDER_CENTER_X = 0.5;
const VIEWFINDER_CENTER_Y = 0.38;
const CROP_RATIO = 0.78;

function disposeQuietly(item: { dispose?: () => void } | null | undefined) {
  try {
    item?.dispose?.();
  } catch {
    // Native hybrid object already released.
  }
}

function toImageBuffer(
  buffer: ArrayBuffer,
  width: number,
  height: number,
  pixelFormat: PixelFormat,
): ImageBuffer {
  const bytes = new Uint8Array(buffer);
  switch (pixelFormat) {
    case 'RGBA':
    case 'RGBX':
      return { data: bytes, width, height, format: 'rgba', layout: 'hwc' };
    case 'BGRA':
    case 'BGRX':
      return { data: bytes, width, height, format: 'bgra', layout: 'hwc' };
    case 'RGB':
      return { data: bytes, width, height, format: 'rgb', layout: 'hwc' };
    case 'BGR':
      return { data: bytes, width, height, format: 'bgr', layout: 'hwc' };
    case 'ARGB':
    case 'XRGB': {
      const rgba = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i += 4) {
        rgba[i] = bytes[i + 1]!;
        rgba[i + 1] = bytes[i + 2]!;
        rgba[i + 2] = bytes[i + 3]!;
        rgba[i + 3] = 255;
      }
      return { data: rgba, width, height, format: 'rgba', layout: 'hwc' };
    }
    case 'ABGR':
    case 'XBGR': {
      const rgba = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i += 4) {
        rgba[i] = bytes[i + 3]!;
        rgba[i + 1] = bytes[i + 2]!;
        rgba[i + 2] = bytes[i + 1]!;
        rgba[i + 3] = 255;
      }
      return { data: rgba, width, height, format: 'rgba', layout: 'hwc' };
    }
    default:
      return { data: bytes, width, height, format: 'rgba', layout: 'hwc' };
  }
}

export async function preparePhotoForVlm(photo: Photo): Promise<{ fileUri: string; buffer: ImageBuffer }> {
  const tmpPath = await photo.saveToTemporaryFileAsync();
  const rawUri = tmpPath.startsWith('file://') ? tmpPath : `file://${tmpPath}`;
  const fileUri = await keepPhoto(rawUri);

  let full: NitroImage | null = null;
  let cropped: NitroImage | null = null;
  let resized: NitroImage | null = null;
  try {
    full = await photo.toImageAsync();
    const w = full.width;
    const h = full.height;
    const side = Math.max(64, Math.round(Math.min(w, h) * CROP_RATIO));
    const startX = Math.max(0, Math.min(w - side, Math.round(w * VIEWFINDER_CENTER_X - side / 2)));
    const startY = Math.max(0, Math.min(h - side, Math.round(h * VIEWFINDER_CENTER_Y - side / 2)));
    cropped = await full.cropAsync(startX, startY, startX + side, startY + side);
    resized = await cropped.resizeAsync(TARGET_SIZE, TARGET_SIZE);
    const raw = await resized.toRawPixelDataAsync(false);
    const buffer = toImageBuffer(raw.buffer, raw.width, raw.height, raw.pixelFormat);
    return { fileUri, buffer };
  } finally {
    disposeQuietly(resized);
    disposeQuietly(cropped);
    disposeQuietly(full);
  }
}
