/** What <QueenB> can be asked to draw, apart from her look */
import type { BeeSlot } from '@beesafe/shared';

export type Expression = 'happy' | 'think' | 'sad' | 'wink' | 'joy';

/** The part of the drawing (its viewBox) that shows one slot's item on its own, in the closet. As CROP in queenb.js */
export const CROPS = {
  eyes: '52 82 96 60',
  lashes: '52 80 96 60',
  cheeks: '46 92 108 60',
  face: '50 82 100 64',
  ear: '26 80 148 76',
  tips: '46 4 108 70',
  shoes: '54 170 92 38',
  stripes: '30 120 140 85',
} as const satisfies Partial<Record<BeeSlot, string>>;

export type CropSlot = keyof typeof CROPS;

export const isCropSlot = (slot: BeeSlot): slot is CropSlot => slot in CROPS;
