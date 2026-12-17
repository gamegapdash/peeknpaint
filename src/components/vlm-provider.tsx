import { createContext, useContext, type ReactNode } from 'react';

import type { VlmWordMatch } from '@/lib/vlm-word';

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
  const value: VlmState = {
    phase: 'off',
    progress: 1,
    statusLine: '',
    identify: async () => null,
  };
  return <VlmContext.Provider value={value}>{children}</VlmContext.Provider>;
}
