import type { FeedAppId, FeedTab } from '../../../content/types.ts';

/** What the phone shows: the lock screen, the home screen, or an app, with what is open in it */
export interface Screen {
  app: 'lock' | 'home' | FeedAppId;
  /** In an app's list: the thread, the note, or the photo (its place, or `burst`) open */
  arg?: string;
}

export interface PixoState {
  tab: FeedTab;
  /** The posts turned to "behind the scenes", by their place */
  flipped: ReadonlySet<number>;
  /** The posts whose "why am I seeing this?" is open */
  whys: ReadonlySet<number>;
}

/** Where a tap in the phone goes */
export interface PhoneNavigation {
  go: (screen: Screen) => void;
  setTab: (tab: FeedTab) => void;
  toggleFlipped: (post: number) => void;
  toggleWhy: (post: number) => void;
}
