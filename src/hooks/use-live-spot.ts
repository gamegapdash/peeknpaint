import { useEffect, useRef, useState } from 'react';

import { GuessSmoother, type SpotGuess } from '@/lib/guess';
import { watchCamera } from '@/lib/spot-model';

export type SpotPhase = 'loading' | 'ready' | 'error' | 'off';

export function useLiveSpot(active: boolean) {
  const [phase, setPhase] = useState<SpotPhase>('loading');
  const [locked, setLocked] = useState<SpotGuess | null>(null);
  const smoother = useRef(new GuessSmoother());

  useEffect(() => {
    if (!active) return;
    let cancel = false;
    let halt: (() => void) | null = null;
    smoother.current = new GuessSmoother();
    setPhase('loading');
    setLocked(null);

    watchCamera((guess) => {
      if (!cancel) setLocked(smoother.current.push(guess));
    })
      .then((stop) => {
        if (cancel) {
          stop?.();
          return;
        }
        if (!stop) {
          setPhase('off');
          return;
        }
        halt = stop;
        setPhase('ready');
      })
      .catch(() => {
        if (!cancel) setPhase('error');
      });

    return () => {
      cancel = true;
      halt?.();
    };
  }, [active]);

  return { phase, locked };
}
