import { router, type Href } from 'expo-router';
import { useCallback, useState } from 'react';

import { BrandedSplash } from '@/components/branded-splash';
import { hideAppSplash } from '@/lib/splash';
import { usePeekNPaint } from '@/store/use-peeknpaint';

/**
 * One splash: solid sky (native) → BrandedSplash (bear) → camera/onboarding.
 */
export default function Index() {
  const hydrated = usePeekNPaint((s) => s.hydrated);
  const seenOnboarding = usePeekNPaint((s) => s.seenOnboarding);
  const seenWelcome = usePeekNPaint((s) => s.seenWelcome);
  const [leaving, setLeaving] = useState(false);
  const [splashReady, setSplashReady] = useState(false);

  const onboarded = seenOnboarding || seenWelcome;

  const goNext = useCallback(() => {
    if (leaving || !hydrated || !splashReady) return;
    setLeaving(true);
    router.replace((onboarded ? '/camera' : '/onboarding') as Href);
  }, [hydrated, leaving, onboarded, splashReady]);

  return (
    <BrandedSplash
      ready={hydrated && splashReady}
      holdMs={onboarded ? 1200 : 2200}
      onReady={() => {
        hideAppSplash();
        setSplashReady(true);
      }}
      onDone={goNext}
    />
  );
}
