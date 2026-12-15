/* The four worlds of stage 2 as the old page laid them out (legacy/js/pages/stage-2.js, LV). Places are in tiles
   of TILE pixels: c = a column from the start of the world, r = a row from the top */

/** A tile's size, in the game's pixels */
export const TILE = 16;
/** A world's width and height, in tiles */
export const COLUMNS = 212;
export const ROWS = 14;
/** Below this, in pixels, QueenB has fallen */
export const FALL_Y = 216 + 30;

export type WorldTheme = 'garden' | 'city' | 'night' | 'boss';

/** From column `start` to `end`, a roof at row `roof`, and ground below it */
export type Building = readonly [start: number, end: number, roof: number];
/** `count` blocks in a row, from column `c` at row `r` */
export type BlockRow = readonly [c: number, r: number, count: number];
export type Tile = readonly [c: number, r: number];
/** `count` nectar drops in an arc from column `c`, at row `r` and up to two rows higher in its middle */
export type DropArc = readonly [c: number, count: number, r: number];
/** Nectar drops in a column at `c`, from row `from` up to row `to` */
export type DropColumn = readonly [c: number, from: number, to: number];

/** A platform that moves to and fro: a cable car (along x) or a lift (along y), once each `period` steps */
export interface PlatformLayout {
  axis: 'x' | 'y';
  c: number;
  r: number;
  /** Where it goes: the column of a cable car, the row of a lift */
  to: number;
  /** Its width, in tiles */
  width: number;
  period: number;
}

export interface WorldLayout {
  theme: WorldTheme;
  buildings: readonly Building[];
  blocks: readonly BlockRow[];
  /** Single blocks */
  singles: readonly Tile[];
  /** Mushrooms that bounce QueenB up (the night) */
  mushrooms: readonly Tile[];
  arcs: readonly DropArc[];
  dropColumns: readonly DropColumn[];
  /** Honey jars: a heart each */
  jars: readonly Tile[];
  /** Where the creatures walk, by column, in order */
  creatures: readonly number[];
  /** The checkpoint flower's column, and the hive's */
  checkpoint: number;
  hive: number;
  platforms: readonly PlatformLayout[];
}

export const WORLDS: readonly [WorldLayout, WorldLayout, WorldLayout, WorldLayout] = [
  {
    theme: 'garden',
    buildings: [
      [0, 23, 11],
      [27, 57, 11],
      [61, 95, 11],
      [99, 135, 11],
      [139, 171, 11],
      [175, 211, 11],
    ],
    blocks: [
      [18, 8, 3],
      [30, 7, 3],
      [44, 8, 4],
      [52, 8, 3],
      [66, 6, 3],
      [80, 8, 4],
      [90, 8, 3],
      [112, 7, 4],
      [120, 5, 3],
      [130, 8, 3],
      [150, 8, 3],
      [156, 6, 3],
      [166, 8, 3],
      [186, 7, 4],
    ],
    singles: [
      [117, 6],
      [76, 10],
      [77, 10],
      [77, 9],
      [142, 10],
      [143, 10],
      [143, 9],
      [143, 8],
      [160, 10],
    ],
    mushrooms: [],
    arcs: [
      [23, 5, 9],
      [57, 5, 9],
      [95, 5, 9],
      [135, 5, 9],
      [171, 5, 9],
      [31, 3, 6],
      [67, 3, 5],
      [113, 4, 6],
      [121, 3, 4],
      [157, 3, 5],
      [187, 4, 6],
      [8, 4, 10],
      [48, 3, 10],
      [86, 3, 10],
      [126, 3, 10],
      [164, 3, 10],
    ],
    dropColumns: [],
    jars: [
      [121, 5],
      [157, 5],
    ],
    creatures: [15, 36, 50, 72, 88, 108, 128, 148, 164, 182, 194],
    checkpoint: 104,
    hive: 203,
    platforms: [],
  },
  {
    theme: 'city',
    buildings: [
      [0, 20, 11],
      [24, 40, 10],
      [41, 52, 8],
      [65, 80, 9],
      [84, 98, 11],
      [99, 118, 10],
      [124, 145, 7],
      [149, 165, 9],
      [178, 211, 11],
    ],
    blocks: [
      [6, 8, 3],
      [36, 7, 3],
      [44, 5, 3],
      [70, 6, 3],
      [89, 8, 3],
      [106, 7, 3],
      [133, 4, 3],
      [153, 6, 3],
      [190, 8, 3],
    ],
    singles: [],
    mushrooms: [],
    arcs: [
      [20, 5, 8],
      [55, 7, 6],
      [80, 5, 7],
      [145, 5, 5],
      [168, 7, 6],
      [8, 4, 10],
      [27, 3, 9],
      [100, 3, 9],
      [150, 3, 8],
      [181, 4, 10],
      [127, 4, 6],
    ],
    dropColumns: [[120, 9, 6]],
    jars: [
      [71, 6],
      [134, 4],
    ],
    creatures: [13, 28, 47, 73, 91, 110, 131, 141, 157, 186, 196],
    checkpoint: 104,
    hive: 203,
    platforms: [
      { axis: 'x', c: 53, to: 61, r: 9, width: 4, period: 420 },
      { axis: 'y', c: 119, r: 10, to: 5, width: 3, period: 380 },
      { axis: 'x', c: 166, to: 174, r: 9, width: 4, period: 440 },
    ],
  },
  {
    theme: 'night',
    buildings: [
      [0, 25, 11],
      [29, 60, 11],
      [64, 92, 11],
      [96, 130, 11],
      [134, 170, 11],
      [174, 211, 11],
    ],
    blocks: [
      [20, 8, 3],
      [40, 5, 5],
      [70, 8, 3],
      [82, 7, 3],
      [110, 5, 5],
      [120, 8, 3],
      [150, 5, 4],
      [160, 8, 3],
      [195, 7, 3],
    ],
    singles: [],
    mushrooms: [
      [16, 10],
      [37, 10],
      [107, 10],
      [147, 10],
      [188, 10],
    ],
    arcs: [
      [25, 5, 9],
      [60, 5, 9],
      [92, 5, 9],
      [130, 5, 9],
      [170, 5, 9],
      [40, 5, 4],
      [110, 5, 4],
      [150, 4, 4],
      [5, 4, 10],
      [66, 3, 10],
      [100, 3, 10],
      [178, 3, 10],
    ],
    dropColumns: [
      [37, 8, 5],
      [107, 8, 5],
      [147, 8, 5],
    ],
    jars: [
      [42, 5],
      [112, 5],
    ],
    creatures: [12, 33, 50, 72, 86, 104, 118, 141, 158, 182, 198],
    checkpoint: 104,
    hive: 203,
    platforms: [],
  },
  {
    theme: 'boss',
    buildings: [[0, 31, 11]],
    blocks: [
      [5, 8, 4],
      [14, 6, 4],
      [23, 8, 4],
    ],
    singles: [],
    mushrooms: [],
    arcs: [
      [5, 4, 6],
      [14, 4, 4],
      [23, 4, 6],
    ],
    dropColumns: [],
    jars: [[15, 6]],
    /* The boss brings its creatures itself */
    creatures: [],
    /* Out of reach: the boss world has no checkpoint and no hive */
    checkpoint: 999,
    hive: 99_999,
    platforms: [],
  },
];

export type WorldIndex = 0 | 1 | 2 | 3;
export const WORLD_COUNT = WORLDS.length;
export const isWorldIndex = (n: number): n is WorldIndex => Number.isInteger(n) && n >= 0 && n < WORLD_COUNT;

/** What each level changes: the hearts, how slowly QueenB glides down, and whether creatures stop to talk */
export const LEVEL_RULES = {
  easy: { hearts: 3, glide: 0.85, stop: true },
  hard: { hearts: 2, glide: 1.5, stop: false },
} as const;

export type CreatureKind = 'lady' | 'fly' | 'snail';
/** The creatures of a world, in the order of its places */
export const CREATURE_KINDS: readonly CreatureKind[] = [
  'lady',
  'fly',
  'snail',
  'lady',
  'fly',
  'snail',
  'lady',
  'fly',
  'lady',
  'snail',
  'fly',
];
