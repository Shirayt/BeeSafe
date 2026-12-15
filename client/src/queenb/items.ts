/**
 * QueenB's closet: the items of each part of the bee, in the order the closet shows them. As
 * legacy/js/shared/queenb.js (ITEMS). An item's name is the text `queenb.items.<slot>.<id>`.
 *
 * `unlock`: what opens the item. Every condition given must be met. An item without `unlock` is open from the
 * start.
 */
import type { BeeSlot } from '@beesafe/shared';

export interface Unlock {
  /** XP gathered in every unit together */
  xp?: number;
  /** Units finished: the last stage has a score */
  certificates?: number;
  /** Days in a row with a visit */
  streak?: number;
}

export interface ClosetItem {
  id: string;
  /** The colour of the body (color) or of the stripes (stripes) */
  color?: string;
  /** A body in more than one colour: the colours from top to bottom (two) or diagonally (more) */
  gradient?: readonly string[];
  unlock?: Unlock;
}

export const CLOSET_ITEMS = {
  color: [
    { id: 'sun', color: '#FFD23F' },
    { id: 'peach', color: '#FFB38A' },
    { id: 'pink', color: '#FF9EC0' },
    { id: 'lav', color: '#B9A6FF' },
    { id: 'sky', color: '#9FD4FF' },
    { id: 'teal', color: '#6FDCCB' },
    { id: 'mint', color: '#A6E3B0' },
    { id: 'coral', color: '#FF7F6E', unlock: { xp: 40 } },
    { id: 'lime', color: '#C6EB5A', unlock: { xp: 80 } },
    { id: 'berry', color: '#D96BC6', unlock: { xp: 120 } },
    { id: 'night', color: '#5B5FB0', unlock: { xp: 180 } },
    { id: 'gold', color: '#F5C542', gradient: ['#FFE680', '#E8A317'], unlock: { xp: 300 } },
    { id: 'cotton', color: '#FFC2E0', gradient: ['#FFC2E0', '#B9D9FF'], unlock: { xp: 420 } },
    {
      id: 'rainbow',
      color: '#FFB0B0',
      gradient: ['#FF9EC0', '#FFD43B', '#A6E3B0', '#9FD4FF', '#B9A6FF'],
      unlock: { certificates: 1 },
    },
  ],
  eyes: [
    { id: 'round' },
    { id: 'sparkle', unlock: { xp: 30 } },
    { id: 'sleepy', unlock: { xp: 70 } },
    { id: 'anime', unlock: { xp: 150 } },
    { id: 'star', unlock: { xp: 240 } },
    { id: 'heart', unlock: { xp: 360 } },
    { id: 'gem', unlock: { streak: 5 } },
  ],
  lashes: [
    { id: 'none' },
    { id: 'short' },
    { id: 'long', unlock: { xp: 50 } },
    { id: 'curly', unlock: { xp: 120 } },
    { id: 'pink', unlock: { xp: 210 } },
    { id: 'blue', unlock: { xp: 290 } },
    { id: 'sparkle', unlock: { xp: 480 } },
  ],
  cheeks: [
    { id: 'pink' },
    { id: 'peach' },
    { id: 'none' },
    { id: 'hearts', unlock: { xp: 60 } },
    { id: 'freckles', unlock: { xp: 100 } },
    { id: 'stars', unlock: { xp: 260 } },
    { id: 'swirl', unlock: { xp: 390 } },
  ],
  head: [
    { id: 'none' },
    { id: 'crown' },
    { id: 'flower' },
    { id: 'cap' },
    { id: 'beanie', unlock: { xp: 60 } },
    { id: 'party', unlock: { xp: 90 } },
    { id: 'detective', unlock: { xp: 120 } },
    { id: 'phones', unlock: { xp: 200 } },
    { id: 'chef', unlock: { xp: 280 } },
    { id: 'beret', unlock: { xp: 340 } },
    { id: 'tiara', unlock: { xp: 450 } },
    { id: 'grad', unlock: { certificates: 1 } },
  ],
  face: [
    { id: 'none' },
    { id: 'glasses' },
    { id: 'sun', unlock: { xp: 90 } },
    { id: 'hearts', unlock: { xp: 240 } },
    { id: 'stars', unlock: { streak: 3 } },
    { id: 'mono', unlock: { xp: 380 } },
    { id: 'mask', unlock: { xp: 520 } },
  ],
  ear: [
    { id: 'none' },
    { id: 'studs', unlock: { xp: 25 } },
    { id: 'pearls', unlock: { xp: 110 } },
    { id: 'hoops', unlock: { xp: 180 } },
    { id: 'stars', unlock: { xp: 260 } },
    { id: 'cherries', unlock: { xp: 340 } },
    { id: 'hearts', unlock: { xp: 430 } },
    { id: 'drops', unlock: { certificates: 1 } },
  ],
  neck: [
    { id: 'none' },
    { id: 'bow' },
    { id: 'scarf' },
    { id: 'tie', unlock: { xp: 130 } },
    { id: 'pack', unlock: { xp: 150 } },
    { id: 'pearls', unlock: { xp: 200 } },
    { id: 'cape', unlock: { xp: 250 } },
    { id: 'lei', unlock: { xp: 360 } },
    { id: 'medal', unlock: { certificates: 1 } },
  ],
  wings: [
    { id: 'classic' },
    { id: 'pink', unlock: { xp: 70 } },
    { id: 'sparkle', unlock: { xp: 190 } },
    { id: 'rainbow', unlock: { xp: 320 } },
    { id: 'heart', unlock: { xp: 480 } },
    { id: 'crystal', unlock: { xp: 650 } },
  ],
  tips: [
    { id: 'balls' },
    { id: 'hearts', unlock: { xp: 45 } },
    { id: 'stars', unlock: { xp: 130 } },
    { id: 'flowers', unlock: { xp: 230 } },
    { id: 'bulbs', unlock: { xp: 400 } },
  ],
  stripes: [
    { id: 'navy', color: '#2B2D6E' },
    { id: 'purple', color: '#6B4FD8', unlock: { xp: 35 } },
    { id: 'pink', color: '#E0457B', unlock: { xp: 85 } },
    { id: 'teal', color: '#13897A', unlock: { xp: 150 } },
    { id: 'choc', color: '#6B3F2A', unlock: { xp: 210 } },
    { id: 'gold', color: '#D99A00', unlock: { xp: 500 } },
  ],
  shoes: [
    { id: 'feet' },
    { id: 'sneakers', unlock: { xp: 55 } },
    { id: 'rain', unlock: { xp: 140 } },
    { id: 'slippers', unlock: { xp: 230 } },
    { id: 'sparkle', unlock: { xp: 300 } },
    { id: 'skates', unlock: { xp: 420 } },
    { id: 'gold', unlock: { certificates: 1 } },
  ],
} as const satisfies Record<BeeSlot, readonly ClosetItem[]>;

export type ItemOf<S extends BeeSlot> = (typeof CLOSET_ITEMS)[S][number];
export type ItemId<S extends BeeSlot> = ItemOf<S>['id'];

/** A whole look: an item in every slot */
export type FullLook = { [S in BeeSlot]: ItemId<S> };

/** The text key of an item's name */
export type ItemNameKey = { [S in BeeSlot]: `queenb.items.${S}.${ItemId<S>}` }[BeeSlot];

/** The slots as the closet's tabs show them, with their names (`queenb.slots.<slot>`) */
export const SLOT_NAME_KEYS = {
  color: 'queenb.slots.color',
  eyes: 'queenb.slots.eyes',
  lashes: 'queenb.slots.lashes',
  cheeks: 'queenb.slots.cheeks',
  head: 'queenb.slots.head',
  face: 'queenb.slots.face',
  ear: 'queenb.slots.ear',
  neck: 'queenb.slots.neck',
  wings: 'queenb.slots.wings',
  tips: 'queenb.slots.tips',
  stripes: 'queenb.slots.stripes',
  shoes: 'queenb.slots.shoes',
} as const satisfies Record<BeeSlot, `queenb.slots.${BeeSlot}`>;

/** The look before the player chooses anything: the first item of every slot */
export const DEFAULT_LOOK: FullLook = {
  color: 'sun',
  eyes: 'round',
  lashes: 'none',
  cheeks: 'pink',
  head: 'none',
  face: 'none',
  ear: 'none',
  neck: 'none',
  wings: 'classic',
  tips: 'balls',
  stripes: 'navy',
  shoes: 'feet',
};

/** The item `id` of a slot, or undefined when the slot has no such item */
export function findItem<S extends BeeSlot>(slot: S, id: string | undefined): ItemOf<S> | undefined {
  const items: readonly ItemOf<S>[] = CLOSET_ITEMS[slot];
  return items.find((item) => item.id === id);
}

/** The text key of an item's name. Every item of CLOSET_ITEMS has one: a test checks it */
export const itemNameKey = (slot: BeeSlot, id: string) => `queenb.items.${slot}.${id}` as ItemNameKey;

/**
 * A look with an item in every slot: the player's saved choices, and the default where there is none or where
 * the saved item no longer exists
 */
export function fullLook(look: Partial<Record<BeeSlot, string | undefined>>): FullLook {
  const result = { ...DEFAULT_LOOK };
  for (const slot of Object.keys(DEFAULT_LOOK) as BeeSlot[]) {
    const item = findItem(slot, look[slot]);
    if (item) (result as Record<BeeSlot, string>)[slot] = item.id;
  }
  return result;
}

/** An item and its slot, for the lists that mix slots */
export interface SlotItem {
  slot: BeeSlot;
  item: ClosetItem;
}

/** Every item that has to be unlocked (has `unlock`), in closet order */
export const SPECIAL_ITEMS: readonly SlotItem[] = Object.entries(CLOSET_ITEMS).flatMap(([slot, items]) =>
  items.filter((item: ClosetItem) => item.unlock).map((item) => ({ slot: slot as BeeSlot, item })),
);
