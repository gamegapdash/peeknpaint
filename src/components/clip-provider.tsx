import { createContext, useContext, type ReactNode } from 'react';

import type { ClipBank } from '@/lib/clip-bank';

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
  const value: ClipState = { phase: 'off', progress: 1, bank: null };
  return <ClipContext.Provider value={value}>{children}</ClipContext.Provider>;
}
