import { createContext, use } from 'react';
import { BuddyBus } from './buddy-bus.ts';

/* Without a provider (a page rendered alone in a test) the bee is not there, and what a page says is heard by nobody */
export const BuddyContext = createContext<BuddyBus>(new BuddyBus());

export const useBuddyBus = (): BuddyBus => use(BuddyContext);
