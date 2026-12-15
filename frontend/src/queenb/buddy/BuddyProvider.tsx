import { useState, type ReactNode } from 'react';
import { BuddyBus } from './buddy-bus.ts';
import { BuddyContext } from './buddy-context.ts';

/** One bee for the whole visit: the pages say where they are to it, and it keeps the chat of the visit in memory */
export function BuddyProvider({ children }: { children: ReactNode }) {
  const [bus] = useState(() => new BuddyBus());
  return <BuddyContext value={bus}>{children}</BuddyContext>;
}
