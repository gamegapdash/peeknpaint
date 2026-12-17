import type { SpotGuess } from '@/lib/guess';

export function preloadSpotModel(): Promise<'ready' | 'off' | 'error'> {
  return Promise.resolve('off');
}

export function watchCamera(_onGuess: (guess: SpotGuess | null) => void): Promise<(() => void) | null> {
  return Promise.resolve(null);
}
