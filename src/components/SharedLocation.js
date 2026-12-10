'use client';

import { Suspense, useMemo, useSyncExternalStore } from 'react';
import { parsePoint } from '@/lib/roadside';
import DirectionsScreen from './DirectionsScreen';
import { Empty } from './States';

function subscribe(listener) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

/** The position travels after "#", so it never reaches the server or its logs. */
export default function SharedLocation() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const point = useMemo(() => parsePoint(hash), [hash]);

  if (hash === null) return null;
  if (!point) return <Empty title="This location link is not valid" />;
  return (
    <Suspense>
      <DirectionsScreen point={point} />
    </Suspense>
  );
}
