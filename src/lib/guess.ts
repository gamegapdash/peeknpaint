export type SpotGuess = {
  wordId: string;
  score: number;
};

export type RawPred = {
  bbox: [number, number, number, number];
  class: string;
  score: number;
};

export function wordForDetection(label: string) {
  'worklet';
  switch (label) {
    case 'apple':
      return 'apple';
    case 'orange':
      return 'orange';
    case 'sports ball':
      return 'ball';
    case 'frisbee':
      return 'frisbee';
    case 'cup':
      return 'cup';
    case 'book':
      return 'book';
    case 'cat':
      return 'cat';
    case 'dog':
      return 'dog';
    case 'car':
      return 'car';
    case 'truck':
      return 'truck';
    case 'bus':
      return 'bus';
    case 'potted plant':
      return 'plant';
    case 'vase':
      return 'vase';
    case 'banana':
      return 'banana';
    case 'bird':
      return 'bird';
    case 'bottle':
      return 'bottle';
    case 'clock':
      return 'clock';
    case 'chair':
      return 'chair';
    case 'scissors':
      return 'scissors';
    case 'backpack':
      return 'backpack';
    case 'handbag':
      return 'bag';
    case 'umbrella':
      return 'umbrella';
    case 'cell phone':
      return 'phone';
    case 'laptop':
      return 'laptop';
    case 'spoon':
      return 'spoon';
    case 'bowl':
      return 'bowl';
    case 'fork':
      return 'fork';
    case 'knife':
      return 'knife';
    case 'teddy bear':
      return 'teddy';
    case 'remote':
      return 'remote';
    case 'keyboard':
      return 'keyboard';
    case 'toothbrush':
      return 'toothbrush';
    case 'couch':
      return 'couch';
    case 'bicycle':
      return 'bicycle';
    case 'motorcycle':
      return 'motorcycle';
    case 'airplane':
      return 'airplane';
    case 'train':
      return 'train';
    case 'boat':
      return 'boat';
    case 'traffic light':
      return 'traffic-light';
    case 'fire hydrant':
      return 'fire-hydrant';
    case 'stop sign':
      return 'stop-sign';
    case 'parking meter':
      return 'parking-meter';
    case 'bench':
      return 'bench';
    case 'horse':
      return 'horse';
    case 'sheep':
      return 'sheep';
    case 'cow':
      return 'cow';
    case 'elephant':
      return 'elephant';
    case 'bear':
      return 'bear';
    case 'zebra':
      return 'zebra';
    case 'giraffe':
      return 'giraffe';
    case 'tie':
      return 'tie';
    case 'suitcase':
      return 'suitcase';
    case 'skis':
      return 'skis';
    case 'snowboard':
      return 'snowboard';
    case 'kite':
      return 'kite';
    case 'baseball bat':
      return 'baseball-bat';
    case 'baseball glove':
      return 'baseball-glove';
    case 'skateboard':
      return 'skateboard';
    case 'surfboard':
      return 'surfboard';
    case 'tennis racket':
      return 'tennis-racket';
    case 'wine glass':
      return 'wine-glass';
    case 'sandwich':
      return 'sandwich';
    case 'broccoli':
      return 'broccoli';
    case 'carrot':
      return 'carrot';
    case 'hot dog':
      return 'hot-dog';
    case 'pizza':
      return 'pizza';
    case 'donut':
      return 'donut';
    case 'cake':
      return 'cake';
    case 'bed':
      return 'bed';
    case 'dining table':
      return 'table';
    case 'toilet':
      return 'toilet';
    case 'tv':
      return 'television';
    case 'mouse':
      return 'computer-mouse';
    case 'microwave':
      return 'microwave';
    case 'oven':
      return 'oven';
    case 'toaster':
      return 'toaster';
    case 'sink':
      return 'sink';
    case 'refrigerator':
      return 'refrigerator';
    case 'hair drier':
      return 'hair-dryer';
    default:
      return '';
  }
}

/** Remember the smallest non-person box covering the viewfinder point (aimX, aimY). */
export function considerBox(
  label: string,
  confidence: number,
  xmin: number,
  ymin: number,
  xmax: number,
  ymax: number,
  width: number,
  height: number,
  aimX: number,
  aimY: number,
  aim: {
    area: number;
    xmin: number;
    ymin: number;
    xmax: number;
    ymax: number;
    has: number;
    label: string;
    score: number;
  },
) {
  'worklet';
  if (confidence < 0.42 || width <= 0 || height <= 0) return;
  if (label === 'background' || label === 'N/A' || label === 'person') return;
  const pad = 8;
  if (!(xmin - pad <= aimX && aimX <= xmax + pad && ymin - pad <= aimY && aimY <= ymax + pad)) return;
  const area = Math.max(1, (xmax - xmin) * (ymax - ymin));
  const frame = width * height;
  if (area < frame * 0.015 || area > frame * 0.78 || area >= aim.area) return;
  aim.area = area;
  aim.xmin = xmin;
  aim.ymin = ymin;
  aim.xmax = xmax;
  aim.ymax = ymax;
  aim.has = 1;
  aim.label = label;
  aim.score = confidence;
}

/** Keep the object under the middle of the frame. A neighbor with a higher score loses. */
export function considerDetection(
  label: string,
  confidence: number,
  xmin: number,
  ymin: number,
  xmax: number,
  ymax: number,
  width: number,
  height: number,
  aim: { area: number; id: string; score: number; blocked: number },
) {
  'worklet';
  if (confidence < 0.45 || width <= 0 || height <= 0) return;
  if (label === 'background' || label === 'N/A') return;
  const cx = width / 2;
  const cy = height / 2;
  const covers = xmin <= cx && cx <= xmax && ymin <= cy && cy <= ymax;
  if (!covers) return;
  const area = Math.max(1, (xmax - xmin) * (ymax - ymin));
  if (area < width * height * 0.02 || area >= aim.area) return;
  const id = wordForDetection(label);
  if (!id) return;
  aim.area = area;
  aim.id = id;
  aim.score = confidence;
  aim.blocked = 0;
}

const MIN_SCORE = 0.45;
const WINDOW = 5;
const NEED = 2;

export function pickGuess(preds: RawPred[], width: number, height: number): SpotGuess | null {
  let best: SpotGuess | null = null;
  let rank = -Infinity;
  for (const pred of preds) {
    const wordId = wordForDetection(pred.class);
    if (!wordId || pred.score < MIN_SCORE || width <= 0 || height <= 0) continue;
    const [x, y, w, h] = pred.bbox;
    const dist = Math.hypot((x + w / 2) / width - 0.5, (y + h / 2) / height - 0.5);
    const next = pred.score * (1 - dist * 0.35);
    if (next > rank) {
      rank = next;
      best = { wordId, score: pred.score };
    }
  }
  return best;
}

export class GuessSmoother {
  private buf: (SpotGuess | null)[] = [];
  locked: string | null = null;

  constructor(private minScore = MIN_SCORE) {}

  push(guess: SpotGuess | null): SpotGuess | null {
    this.buf.push(guess && guess.score >= this.minScore ? guess : null);
    if (this.buf.length > WINDOW) this.buf.shift();

    const tally = new Map<string, { n: number; score: number }>();
    for (const item of this.buf) {
      if (!item) continue;
      const row = tally.get(item.wordId) ?? { n: 0, score: 0 };
      row.n += 1;
      row.score = Math.max(row.score, item.score);
      tally.set(item.wordId, row);
    }

    let best: { id: string; n: number; score: number } | null = null;
    for (const [id, row] of tally) {
      if (!best || row.n > best.n || (row.n === best.n && row.score > best.score)) {
        best = { id, n: row.n, score: row.score };
      }
    }

    if (best && best.n >= NEED) {
      const currentN = this.locked ? (tally.get(this.locked)?.n ?? 0) : 0;
      if (!this.locked || best.id === this.locked || best.n > currentN) this.locked = best.id;
    } else if (this.buf.length >= WINDOW && this.locked && (tally.get(this.locked)?.n ?? 0) === 0) {
      this.locked = null;
    }

    if (!this.locked) return null;
    const row = tally.get(this.locked);
    return { wordId: this.locked, score: row?.score ?? 0 };
  }
}
