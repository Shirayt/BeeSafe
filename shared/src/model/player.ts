/**
 * A player: one browser, until there is login. The client creates the ID once and sends it with every request
 * (X-Player-Id). It tells players apart; it is not security.
 */

/** The parts of the bee a player dresses (QueenB's closet). The values are the IDs of closet items */
export const BEE_SLOTS = [
  'color',
  'eyes',
  'lashes',
  'cheeks',
  'head',
  'face',
  'ear',
  'neck',
  'wings',
  'tips',
  'stripes',
  'shoes',
] as const;
export type BeeSlot = (typeof BEE_SLOTS)[number];

/** The items the player chose. A slot that is not here shows the client's default item */
export type BeeLook = Partial<Record<BeeSlot, string>>;

export interface Player {
  /** A UUID, made by the client */
  id: string;
  /** The unit the map shows; null = the default unit (DEFAULT_UNIT_ID) */
  currentUnitId: string | null;
  /** Days in a row with a visit; 0 before the first visit is counted */
  streak: number;
  /** The day of the last counted visit, YYYY-MM-DD in the player's time zone, or null */
  lastVisit: string | null;
  beeLook: BeeLook;
  /** The player went through choosing the bee on the first visit */
  beeChosen: boolean;
  /** Demo switch: every closet item is open, whatever the progress */
  allBeeItemsOpen: boolean;
  /** Demo switch: every stage is open, not only the next one */
  allStagesOpen: boolean;
  /** How many closet items were open when the player last looked in the closet, to mark the new ones */
  closetSeen: number;
  /** ISO 8601 */
  createdAt: string;
}

/** A change to the bee's look: a slot with an item takes it, a slot with null goes back to the default item */
export type BeeLookPatch = Partial<Record<BeeSlot, string | null>>;

/**
 * What may change in a player after it is created. The bee's look changes by slot (BeeLookPatch), so two changes
 * to different slots at the same time keep both
 */
export type PlayerChanges = Partial<Omit<Player, 'id' | 'createdAt' | 'beeLook'>> & {
  beeLook?: BeeLookPatch;
};
