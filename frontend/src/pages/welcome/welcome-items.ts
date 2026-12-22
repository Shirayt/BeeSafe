import type { BeeSlot } from '@beesafe/shared';
import { CLOSET_ITEMS, type ClosetItem } from '../../queenb/items.ts';
import { isUnlocked, type BeeStats } from '../../queenb/unlock.ts';

/** The tabs of dressing QueenB in the welcome */
export const DRESS_TABS = ['color', 'head', 'other'] as const;
export type DressTab = (typeof DRESS_TABS)[number];

/** The slots of each tab. "Other" is what she wears besides the hat: around her neck and on her face */
export const TAB_SLOTS = {
  color: ['color'],
  head: ['head'],
  other: ['neck', 'face'],
} as const satisfies Record<DressTab, readonly BeeSlot[]>;

/** The slots the welcome dresses, for the random look */
export const DRESSED_SLOTS = ['color', 'head', 'neck', 'face'] as const satisfies readonly BeeSlot[];

/** The items of `slot` the player can wear now, by the closet's own rule (unlock.ts) */
export const openItems = (slot: BeeSlot, stats: BeeStats, allOpen: boolean): readonly ClosetItem[] =>
  CLOSET_ITEMS[slot].filter((item) => isUnlocked(item, stats, allOpen));

/** What BeeSafe is, as the welcome's four cells */
export const TILES = ['units', 'xp', 'closet', 'help'] as const;
export type Tile = (typeof TILES)[number];
