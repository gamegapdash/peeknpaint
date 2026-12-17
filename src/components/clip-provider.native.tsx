import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { models, setTelemetryEnabled, useImageEmbedder, useTextEmbedder } from 'react-native-executorch';

import { WORDS } from '@/data/words';
import { clipPrompts, isCoreWordIndex, readWordBank, unitVector, writeWordBank, type ClipBank } from '@/lib/clip-bank';

setTelemetryEnabled(false);

// Vulkan CLIP fails on Adreno GPUs that lack 8-bit storage buffers
// ("Vulkan bool buffer tensors require 8-bit storage buffer support").
// XNNPACK runs on the CPU and still loads on those phones.
const IMAGE_MODEL =
  Platform.OS === 'android'
    ? models.imageEmbeddings.CLIP_VIT_BASE_PATCH32.XNNPACK_INT8
    : models.imageEmbeddings.CLIP_VIT_BASE_PATCH32.DEFAULT;
const TEXT_MODEL =
  Platform.OS === 'android'
    ? models.textEmbeddings.CLIP_VIT_BASE_PATCH32_TEXT.XNNPACK_INT8
    : models.textEmbeddings.CLIP_VIT_BASE_PATCH32_TEXT.DEFAULT;

export type ClipPhase = 'loading' | 'ready' | 'error' | 'off';

export type ClipEmbed = (input: {
  data: Uint8Array;
  width: number;
  height: number;
  format: 'rgb';
  layout: 'hwc';
}) => Float32Array;

export type ClipState = {
  phase: ClipPhase;
  progress: number;
  embedWorklet?: ClipEmbed;
  bank: ClipBank | null;
};

const ClipContext = createContext<ClipState | null>(null);

export function useClip() {
  const value = useContext(ClipContext);
  if (!value) throw new Error('ClipProvider is missing');
  return value;
}

export function ClipProvider({ children }: { children: ReactNode }) {
  const [bank, setBank] = useState<ClipBank | null>(null);
  const image = useImageEmbedder(IMAGE_MODEL);
  const [needText, setNeedText] = useState<boolean | null>(null);
  const [textReady, setTextReady] = useState(false);
  const [textError, setTextError] = useState(false);
  const [textProgress, setTextProgress] = useState(0);

  useEffect(() => {
    let live = true;
    readWordBank().then((found) => {
      if (!live) return;
      if (found) {
        setBank(found);
        setTextReady(true);
        setNeedText(false);
        return;
      }
      setNeedText(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const onBank = useCallback((next: ClipBank) => {
    setBank(next);
  }, []);
  const onReady = useCallback(() => {
    setTextReady(true);
    setNeedText(false);
  }, []);
  const onError = useCallback(() => setTextError(true), []);

  useEffect(() => {
    if (image.error) console.warn('Word finder image model', image.error.message);
  }, [image.error]);

  const failed = !!image.error || textError;
  const ready = image.isReady && textReady;
  const phase: ClipPhase = failed ? 'error' : ready ? 'ready' : 'loading';
  const imageProgress = Math.min(1, image.downloadProgress / 100);
  const progress = ready ? 1 : needText ? imageProgress * 0.55 + textProgress * 0.45 : imageProgress;

  const value: ClipState = {
    phase,
    progress,
    embedWorklet: image.embedWorklet,
    bank,
  };

  return (
    <ClipContext.Provider value={value}>
      {needText ? <WordVectors onBank={onBank} onReady={onReady} onError={onError} onProgress={setTextProgress} /> : null}
      {children}
    </ClipContext.Provider>
  );
}

function WordVectors({
  onBank,
  onReady,
  onError,
  onProgress,
}: {
  onBank: (bank: ClipBank) => void;
  onReady: () => void;
  onError: () => void;
  onProgress: (value: number) => void;
}) {
  const text = useTextEmbedder(TEXT_MODEL);

  useEffect(() => {
    onProgress(Math.min(0.9, (text.downloadProgress / 100) * 0.9));
  }, [onProgress, text.downloadProgress]);

  useEffect(() => {
    if (text.error) {
      console.warn('Word finder text model', text.error.message);
      onError();
    }
  }, [onError, text.error]);

  useEffect(() => {
    if (!text.isReady || !text.embed) return;
    let live = true;
    const embed = text.embed;

    (async () => {
      const ids: string[] = [];
      const vectors: number[] = [];
      const core: number[] = [];
      let dim = 0;
      let done = 0;
      const total = WORDS.reduce((sum, word) => sum + clipPrompts(word).length, 0);
      for (let i = 0; i < WORDS.length; i++) {
        if (!live) return;
        const word = WORDS[i]!;
        const prompts = clipPrompts(word);
        const coreFlag = isCoreWordIndex(i) ? 1 : 0;
        for (let p = 0; p < prompts.length; p++) {
          if (!live) return;
          const raw = await embed(prompts[p]!);
          if (!live) return;
          const unit = unitVector(raw);
          dim = unit.length;
          ids.push(word.id);
          vectors.push(...unit);
          core.push(coreFlag);
          done += 1;
          if (done % 40 === 0 || done === total) onProgress(0.9 + (done / total) * 0.1);
        }
      }
      const next = { ids, dim, vectors, core };
      await writeWordBank(next);
      if (!live) return;
      onBank(next);
      onReady();
    })().catch(() => {
      if (live) onError();
    });

    return () => {
      live = false;
    };
  }, [onBank, onError, onProgress, onReady, text.embed, text.isReady]);

  return null;
}
