import { pickGuess, type RawPred, type SpotGuess } from '@/lib/guess';

type Detector = {
  detect: (img: object, maxNumBoxes?: number, minScore?: number) => Promise<RawPred[]>;
};

type ScriptNode = {
  getAttribute: (name: string) => string | null;
  addEventListener: (type: string, listener: () => void, options?: { once?: boolean }) => void;
  src: string;
  async: boolean;
  dataset: { spot?: string; ready?: string };
  onload: (() => void) | null;
  onerror: (() => void) | null;
};

type Doc = {
  querySelector: (selector: string) => ScriptNode | null;
  createElement: (tag: string) => ScriptNode;
  head: { appendChild: (node: ScriptNode) => void };
};

const TF_SRC = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
const COCO_SRC = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js';

let modelPromise: Promise<Detector> | null = null;

function page(): Doc {
  return (globalThis as { document: Doc }).document;
}

function loadScript(src: string) {
  const doc = page();
  const found = doc.querySelector(`script[data-spot="${src}"]`);
  if (found?.getAttribute('data-ready') === '1') return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    if (found) {
      found.addEventListener('load', () => resolve(), { once: true });
      found.addEventListener('error', () => reject(new Error('Word finder failed to load')), { once: true });
      return;
    }
    const el = doc.createElement('script');
    el.src = src;
    el.async = true;
    el.dataset.spot = src;
    el.onload = () => {
      el.dataset.ready = '1';
      resolve();
    };
    el.onerror = () => reject(new Error('Word finder failed to load'));
    doc.head.appendChild(el);
  });
}

function videoFrame() {
  const node = page().querySelector('video');
  if (!node) return null;
  const video = node as ScriptNode & { readyState?: number; videoWidth?: number; videoHeight?: number };
  if ((video.readyState ?? 0) < 2 || !video.videoWidth || !video.videoHeight) return null;
  return video;
}

async function loadDetector() {
  if (!modelPromise) {
    modelPromise = (async () => {
      await loadScript(TF_SRC);
      await loadScript(COCO_SRC);
      const coco = (globalThis as { cocoSsd?: { load: (config?: { base?: string }) => Promise<Detector> } }).cocoSsd;
      if (!coco) throw new Error('Word finder missing');
      return coco.load({ base: 'lite_mobilenet_v2' });
    })().catch((error) => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

export async function preloadSpotModel(): Promise<'ready' | 'off' | 'error'> {
  try {
    await loadDetector();
    return 'ready';
  } catch {
    return 'error';
  }
}

export async function watchCamera(onGuess: (guess: SpotGuess | null) => void): Promise<() => void> {
  const detector = await loadDetector();
  let stopped = false;
  let busy = false;
  let timer = 0;

  const tick = async () => {
    if (stopped) return;
    const video = videoFrame();
    if (video && !busy) {
      busy = true;
      try {
        const preds = await detector.detect(video, 8, 0.4);
        if (!stopped) {
          const width = (video as { videoWidth: number }).videoWidth;
          const height = (video as { videoHeight: number }).videoHeight;
          onGuess(pickGuess(preds, width, height));
        }
      } catch {
        if (!stopped) onGuess(null);
      }
      busy = false;
    }
    if (!stopped) timer = window.setTimeout(tick, 240);
  };

  void tick();
  return () => {
    stopped = true;
    window.clearTimeout(timer);
  };
}
