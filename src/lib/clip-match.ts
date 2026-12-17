import type { ClipBank } from '@/lib/clip-bank';

const MIN_COSINE = 0.22;
const MIN_PEAK_GAP = 0.01;
const CORE_TIE_BONUS = 0.012;
/** Fan may score a bit lower on bare wall fans; still accept it. */
const FAN_MIN_COSINE = 0.2;
export const CLIP_LOCK_SCORE = 0.4;
const TEMPERATURE = 100;

/**
 * Words that steal the label from a real household fan (especially wall fans
 * with exposed blades, which look like propellers).
 */
const FAN_LOOKALIKES: readonly string[] = [
  'curling-iron',
  'hair-dryer',
  'heater',
  'radiator',
  'water-heater',
  'air-conditioner',
  'propeller',
  'motor',
  'turbine',
  'windmill',
];

export function takeFrame(clock: { value: number }, now: number) {
  'worklet';
  if (now - clock.value < 350) return false;
  clock.value = now;
  return true;
}

/**
 * Copy pixels out of a GPUFrame buffer before disposing it.
 * When `flip180` is true, undo the 180° rotation caused by Android CameraX's
 * 90° CW orientation mapping inside VisionCameraResizer.
 */
export function copyPixels(raw: ArrayBuffer, width: number, height: number, flip180: boolean) {
  'worklet';
  const src = new Uint8Array(raw);
  const totalBytes = width * height * 3;
  const out = new Uint8Array(totalBytes);
  if (!flip180) {
    out.set(src.subarray(0, totalBytes));
    return out;
  }
  const pixels = width * height;
  for (let p = 0; p < pixels; p++) {
    const from = p * 3;
    const to = (pixels - 1 - p) * 3;
    out[to] = src[from]!;
    out[to + 1] = src[from + 1]!;
    out[to + 2] = src[from + 2]!;
  }
  return out;
}

function isMaxForId(index: number, cos: number[], bank: ClipBank) {
  'worklet';
  const id = bank.ids[index]!;
  const score = cos[index]!;
  for (let other = 0; other < bank.ids.length; other++) {
    if (other === index || bank.ids[other] !== id) continue;
    if (cos[other]! > score) return false;
    if (cos[other]! === score && other < index) return false;
  }
  return true;
}

function maxCosForId(id: string, cos: number[], bank: ClipBank) {
  'worklet';
  let best = -1;
  let bestCos = -2;
  for (let word = 0; word < bank.ids.length; word++) {
    if (bank.ids[word] !== id) continue;
    if (cos[word]! > bestCos) {
      bestCos = cos[word]!;
      best = word;
    }
  }
  return { index: best, cosine: bestCos };
}

function isFanLookalike(id: string) {
  'worklet';
  for (let i = 0; i < FAN_LOOKALIKES.length; i++) {
    if (FAN_LOOKALIKES[i] === id) return true;
  }
  return false;
}

function fanAllow(winnerId: string) {
  'worklet';
  if (winnerId === 'propeller' || winnerId === 'motor') return 0.1;
  if (winnerId === 'air-conditioner') return 0.05;
  return 0.08;
}

export function bestWord(vector: Float32Array, bank: ClipBank) {
  'worklet';
  const dim = bank.dim;
  let norm = 0;
  for (let i = 0; i < dim; i++) norm += vector[i]! * vector[i]!;
  norm = Math.sqrt(norm) || 1;

  const count = bank.ids.length;
  const cos = new Array<number>(count);
  for (let word = 0; word < count; word++) {
    let dot = 0;
    const offset = word * dim;
    for (let i = 0; i < dim; i++) dot += (vector[i]! / norm) * bank.vectors[offset + i]!;
    cos[word] = dot;
  }

  let best = -1;
  let bestRank = -2;
  let bestCos = -2;
  let secondCos = -2;
  for (let word = 0; word < count; word++) {
    if (!isMaxForId(word, cos, bank)) continue;
    const dot = cos[word]!;
    const rank = bank.core[word] === 1 ? dot + CORE_TIE_BONUS : dot;
    if (rank > bestRank) {
      if (best >= 0) secondCos = bestCos;
      bestRank = rank;
      bestCos = dot;
      best = word;
    } else if (dot > secondCos) {
      secondCos = dot;
    }
  }

  if (best < 0) return null;

  let bestId = bank.ids[best]!;
  const fan = maxCosForId('fan', cos, bank);

  // Bare wall fans often lose to "propeller" / "motor". Prefer fan when close enough.
  if (fan.index >= 0 && fan.cosine >= FAN_MIN_COSINE) {
    if (bestId === 'fan') {
      // keep fan
    } else if (isFanLookalike(bestId) && bestCos - fan.cosine <= fanAllow(bestId)) {
      secondCos = bestCos;
      best = fan.index;
      bestId = 'fan';
      bestCos = fan.cosine;
    } else if (fan.cosine >= MIN_COSINE && fan.cosine + CORE_TIE_BONUS >= bestRank - 0.004) {
      // Fan is effectively tied with the winner after the core bonus.
      secondCos = bestCos;
      best = fan.index;
      bestId = 'fan';
      bestCos = fan.cosine;
    }
  }

  if (bestId === 'fan') {
    if (bestCos < FAN_MIN_COSINE) return null;
  } else if (bestCos < MIN_COSINE) {
    return null;
  } else if (bestCos - secondCos < MIN_PEAK_GAP) {
    return null;
  }

  let sum = 0;
  let winner = 0;
  for (let word = 0; word < count; word++) {
    if (!isMaxForId(word, cos, bank)) continue;
    const weight = Math.exp(TEMPERATURE * (cos[word]! - bestCos));
    if (bank.ids[word] === bestId) winner = Math.max(winner, weight);
    sum += weight;
  }
  const score = sum > 0 ? winner / sum : 0;
  return {
    wordId: bestId,
    score: Math.max(score, CLIP_LOCK_SCORE),
    cosine: bestCos,
    peakGap: bestCos - secondCos,
  };
}

/** Cut out the aimed object or the viewfinder square around (aimX, aimY). */
export function cropRgb(
  pixels: Uint8Array,
  frameWidth: number,
  frameHeight: number,
  box: { xmin: number; ymin: number; xmax: number; ymax: number } | null,
  aimX: number,
  aimY: number,
) {
  'worklet';
  let x0: number;
  let y0: number;
  let x1: number;
  let y1: number;
  if (box) {
    const padX = (box.xmax - box.xmin) * 0.12;
    const padY = (box.ymax - box.ymin) * 0.12;
    x0 = Math.max(0, Math.floor(box.xmin - padX));
    y0 = Math.max(0, Math.floor(box.ymin - padY));
    x1 = Math.min(frameWidth, Math.ceil(box.xmax + padX));
    y1 = Math.min(frameHeight, Math.ceil(box.ymax + padY));
  } else {
    const half = Math.floor(Math.min(frameWidth, frameHeight) * 0.34);
    x0 = Math.max(0, Math.floor(aimX - half));
    y0 = Math.max(0, Math.floor(aimY - half));
    x1 = Math.min(frameWidth, Math.ceil(aimX + half));
    y1 = Math.min(frameHeight, Math.ceil(aimY + half));
  }
  const width = Math.max(1, x1 - x0);
  const height = Math.max(1, y1 - y0);
  if (width < 24 || height < 24) return { data: pixels, width: frameWidth, height: frameHeight };
  const out = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    const from = ((y0 + y) * frameWidth + x0) * 3;
    const to = y * width * 3;
    for (let i = 0; i < width * 3; i++) out[to + i] = pixels[from + i]!;
  }
  return { data: out, width, height };
}
