import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Platform } from 'react-native';
import {
  models,
  setTelemetryEnabled,
  useLLMChatSession,
  type LLMChatSessionOptions,
} from 'react-native-executorch';

import { parseVlmWord, type VlmWordMatch } from '@/lib/vlm-word';

setTelemetryEnabled(false);

// Vulkan can fail on older Adreno GPUs; XNNPACK runs reliably on CPU on Android.
const VLM_MODEL =
  Platform.OS === 'android'
    ? models.llm.LFM2_5_VL_450M.XNNPACK_8DA4W
    : models.llm.LFM2_5_VL_450M.DEFAULT;

const VLM_OPTIONS: LLMChatSessionOptions = {
  initialMessages: [
    {
      role: 'system',
      content:
        'You are a picture dictionary for children. Look at the main object in the center of the photo and reply with ONLY its simple English noun (1 or 2 words, singular, lowercase). No punctuation, no extra words.',
    },
  ],
  generationConfig: {
    temperature: 0,
    topK: 1,
    maxNewTokens: 12,
    enableThinking: false,
  },
  stopRegex: /\n/,
};

export type VlmPhase = 'loading' | 'ready' | 'error' | 'off';

export type VlmImageInput = {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly format: 'rgb' | 'rgba' | 'bgr' | 'bgra' | 'gray';
  readonly layout: 'hwc';
};

export type VlmState = {
  phase: VlmPhase;
  progress: number;
  statusLine: string;
  identify: (image: VlmImageInput) => Promise<VlmWordMatch | null>;
};

const VlmContext = createContext<VlmState | null>(null);

export function useVlm() {
  const value = useContext(VlmContext);
  if (!value) throw new Error('VlmProvider is missing');
  return value;
}

export function VlmProvider({ children }: { children: ReactNode }) {
  const session = useLLMChatSession(VLM_MODEL, VLM_OPTIONS);
  const runningRef = useRef(false);

  useEffect(() => {
    if (session.error) console.warn('VLM word finder', session.error.message);
  }, [session.error]);

  const sendMessage = session.sendMessage;
  const reset = session.reset;

  const identify = useCallback(
    async (image: VlmImageInput): Promise<VlmWordMatch | null> => {
      if (!sendMessage || !reset || runningRef.current) return null;
      runningRef.current = true;
      try {
        reset();
        const result = await sendMessage([
          { kind: 'image', image },
          'Name the main object in 1 or 2 simple English words.',
        ]);
        const reply = [...result.messages]
          .reverse()
          .find((msg) => msg.role === 'assistant');
        const text =
          typeof reply?.content === 'string'
            ? reply.content
            : Array.isArray(reply?.content)
              ? reply.content.filter((part): part is string => typeof part === 'string').join(' ')
              : '';
        return parseVlmWord(text);
      } catch (err) {
        console.warn('VLM identify failed', err instanceof Error ? err.message : String(err));
        return null;
      } finally {
        try {
          reset();
        } catch {
          // Session may have been disposed during unmount.
        }
        runningRef.current = false;
      }
    },
    [reset, sendMessage],
  );

  const phase: VlmPhase = session.error ? 'error' : session.isReady ? 'ready' : 'loading';
  const dl = Math.max(0, Math.min(1, session.downloadProgress / 100));
  const progress = session.isReady ? 1 : dl < 1 ? dl * 0.92 : 0.96;
  const statusLine =
    dl < 1 ? 'Downloading vision brain (first time only)' : 'Warming up the camera';

  const value = useMemo<VlmState>(
    () => ({ phase, progress, statusLine, identify }),
    [identify, phase, progress, statusLine],
  );

  return <VlmContext.Provider value={value}>{children}</VlmContext.Provider>;
}
