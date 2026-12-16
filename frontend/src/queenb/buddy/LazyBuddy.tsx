import { lazy, Suspense, useState, useSyncExternalStore } from 'react';
import { useBuddyBus } from './buddy-context.ts';

/* Her own bundle, loaded after the first page that has her has shown: the page never waits for her, and without her
   (a bundle that does not load) it works as it is */
const Buddy = lazy(() =>
  import('./Buddy.tsx').then(
    ({ Buddy: loaded }) => ({ default: loaded }),
    () => ({ default: () => null }),
  ),
);

/** QueenB's chat bee, loaded when a page that has her first says it is there, and kept for the visit */
export function LazyBuddy() {
  const bus = useBuddyBus();
  const place = useSyncExternalStore(bus.subscribe, bus.getPlace);
  const [wanted, setWanted] = useState(false);
  if (place && !wanted) setWanted(true);
  if (!wanted) return null;
  return (
    <Suspense fallback={null}>
      <Buddy />
    </Suspense>
  );
}
