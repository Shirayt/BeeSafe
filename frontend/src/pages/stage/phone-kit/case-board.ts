import { LINKS_TO_WIN, type JsonValue } from '@beesafe/shared';
import type { CasePair, PhoneInvestigationText } from '../../../content/types.ts';
import type { CaseItem } from './case-item.ts';

/* Any LINKS_TO_WIN distinct links solve a case: the same 3 in every investigation, fixed by the game (shared) */
export { LINKS_TO_WIN };
export const XP_PER_LINK = 30;
export const XP_SOLVED = 50;

/** Two cards whose link was explained right. Its pair is the one of their keys */
export interface CaseLink {
  a: string;
  b: string;
}

/** What is on the board: the cards by item ID, in the order they were added, and the links found */
export interface CaseBoard {
  cards: readonly string[];
  links: readonly CaseLink[];
}

export const EMPTY_BOARD: CaseBoard = { cards: [], links: [] };

/** The version of the saved board's shape, so a later shape can still read an older one */
const BOARD_VERSION = 1;

/** The pair two items make, in either order, or undefined when they make none */
export const pairOf = <P extends CasePair>(
  first: CaseItem | undefined,
  second: CaseItem | undefined,
  pairs: readonly P[],
): P | undefined =>
  first?.key && second?.key
    ? pairs.find(({ a, b }) => (a === first.key && b === second.key) || (a === second.key && b === first.key))
    : undefined;

export const linkPair = <P extends CasePair>(
  link: CaseLink,
  items: ReadonlyMap<string, CaseItem>,
  pairs: readonly P[],
): P | undefined => pairOf(items.get(link.a), items.get(link.b), pairs);

/** The case is solved by any LINKS_TO_WIN links (readBoard and explain keep them distinct) */
export const isCaseSolved = (links: readonly CaseLink[]): boolean => links.length >= LINKS_TO_WIN;

export const isLinked = (board: CaseBoard, cardId: string): boolean =>
  board.links.some((link) => link.a === cardId || link.b === cardId);

export const hasLink = (
  board: CaseBoard,
  pair: CasePair,
  items: ReadonlyMap<string, CaseItem>,
  pairs: readonly CasePair[],
): boolean => board.links.some((link) => linkPair(link, items, pairs) === pair);

export const withCard = (board: CaseBoard, id: string): CaseBoard =>
  board.cards.includes(id) ? board : { ...board, cards: [...board.cards, id] };

/** Takes a card off the board; a card in a link stays */
export const withoutCard = (board: CaseBoard, id: string): CaseBoard =>
  isLinked(board, id) ? board : { ...board, cards: board.cards.filter((card) => card !== id) };

export const withLink = (board: CaseBoard, link: CaseLink): CaseBoard => ({
  ...board,
  links: [...board.links, link],
});

/**
 * What picking a card does to the two places of the link being made. A card picked again leaves its place; a card
 * with a place free takes it; with both taken, the new card takes the second's place. Two cards are then tried
 */
export type Picking =
  | { picked: readonly string[]; next: 'pickSecond' | 'cancelled' }
  | { picked: readonly [string, string]; next: 'try' };

export function pickCard(picked: readonly string[], id: string): Picking {
  if (picked.includes(id)) {
    const rest = picked.filter((card) => card !== id);
    return { picked: rest, next: rest.length ? 'pickSecond' : 'cancelled' };
  }
  const [first] = picked;
  if (first === undefined) return { picked: [id], next: 'pickSecond' };
  return { picked: [first, id], next: 'try' };
}

/** The board as it is saved (PUT /me/units/:unitId/state/case) */
export const boardValue = ({ cards, links }: CaseBoard): JsonValue => ({
  version: BOARD_VERSION,
  cards: [...cards],
  links: links.map(({ a, b }) => ({ a, b })),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A saved board, checked: the server keeps any JSON, and the story can change after the board was saved. Cards that
 * are not items, repeated cards, and links whose cards are missing, make no pair, or repeat a pair are dropped
 */
export function readBoard(
  value: unknown,
  items: ReadonlyMap<string, CaseItem>,
  pairs: readonly CasePair[],
): CaseBoard {
  if (!isRecord(value) || value.version !== BOARD_VERSION) return EMPTY_BOARD;
  const cards = Array.isArray(value.cards)
    ? [...new Set(value.cards.filter((id): id is string => typeof id === 'string' && items.has(id)))]
    : [];
  const links: CaseLink[] = [];
  const pairsFound = new Set<CasePair>();
  for (const link of Array.isArray(value.links) ? value.links : []) {
    if (!isRecord(link) || typeof link.a !== 'string' || typeof link.b !== 'string') continue;
    const { a, b } = link;
    const pair = pairOf(items.get(a), items.get(b), pairs);
    if (!pair || pairsFound.has(pair) || !cards.includes(a) || !cards.includes(b)) continue;
    pairsFound.add(pair);
    links.push({ a, b });
  }
  return { cards, links };
}

/**
 * QueenB's guiding question: about the first pair with one item on the board and not the other, whose link is not
 * found yet; else a question about linking two items
 */
export function guidingQuestion(
  board: CaseBoard,
  items: ReadonlyMap<string, CaseItem>,
  story: {
    /* A pair may bring its own question (a unit's link); else the story's, by the pair's `a` */
    pairs: readonly CasePair[];
    hints: PhoneInvestigationText['hints'];
  },
): string {
  const keys = new Set(board.cards.map((id) => items.get(id)?.key));
  const halfFound = story.pairs.find(
    (pair) => keys.has(pair.a) !== keys.has(pair.b) && !hasLink(board, pair, items, story.pairs),
  );
  const { byPair, otherPair, noPair } = story.hints;
  return halfFound ? (halfFound.hint ?? byPair[halfFound.a] ?? otherPair) : noPair;
}
