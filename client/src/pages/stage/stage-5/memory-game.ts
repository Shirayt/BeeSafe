/* The rules of stage 5's memory game, as stage-5.js had them: the levels, the deck of a unit, the deal, the board
   and the XP. Nothing here plays a sound, waits or draws: the page does */
import { isRichUnit, LIMITS, type StoredUnit } from '@beesafe/shared';
import type { MemoryPair, Stage5Text } from '../../../content/types.ts';
import { shuffle } from '../../../lib/shuffle.ts';
import type { Level } from '../kit/LevelButtons.tsx';

export interface LevelRules {
  seconds: number;
  /** All the cards are shown for a moment before the clock starts */
  peek: boolean;
}

export const LEVELS: Readonly<Record<Level, LevelRules>> = {
  easy: { seconds: 90, peek: true },
  hard: { seconds: 75, peek: false },
};

/** A unit in the template has its 7th and 8th pairs in the challenging level only */
const BASIC_PAIRS = 6;

/** What a unit plays: its pairs, and the skills its certificate names */
export interface Deck {
  pairs: readonly MemoryPair[];
  skills: readonly string[];
}

/** The rich unit plays the content's pairs; a unit in the template its own s5 */
export function deckFor(unit: StoredUnit, content: Stage5Text): Deck {
  if (isRichUnit(unit)) return { pairs: content.pairs, skills: content.skills };
  const pairs = unit.s5.pairs
    .slice(0, LIMITS.pairs[1])
    .map(({ situation, response, lesson, stage }, i): MemoryPair => ({
      situation,
      response,
      lesson: lesson ?? `${situation}: ${response}`,
      ...(stage !== undefined && { stage }),
      ...(i >= BASIC_PAIRS && { hardOnly: true }),
    }));
  return { pairs, skills: unit.s5.skills ?? content.otherUnits.skills };
}

/** The pairs dealt in a level */
export const pairsIn = (deck: Deck, level: Level): readonly MemoryPair[] =>
  deck.pairs.filter((pair) => level === 'hard' || !pair.hardOnly);

/** `s` = the situation card, `r` = the response card (their classes in stage-5.css) */
export type CardKind = 's' | 'r';

export interface MemoryCard {
  /** The pair's place among the pairs dealt */
  pair: number;
  kind: CardKind;
  text: string;
}

/** The key of the label of a card's kind: "situation" or "what to do" */
export const kindLabelKey = (kind: CardKind) =>
  kind === 's' ? ('stage5.card.situation' as const) : ('stage5.card.response' as const);

/** Both cards of every pair, shuffled */
export const deal = (pairs: readonly MemoryPair[], random: () => number = Math.random): MemoryCard[] =>
  shuffle(
    pairs.flatMap((pair, i): MemoryCard[] => [
      { pair: i, kind: 's', text: pair.situation },
      { pair: i, kind: 'r', text: pair.response },
    ]),
    random,
  );

/** The board; cards are named by their place */
export interface MemoryBoard {
  cards: readonly MemoryCard[];
  /** Face up: the cards turned now, and all of them while they are peeked at */
  up: ReadonlySet<number>;
  /** The cards of the pairs found */
  matched: ReadonlySet<number>;
  /** Two cards that are not a pair, shaking before they turn back */
  wrong: ReadonlySet<number>;
  /** The cards turned this turn, in order: one or two */
  open: readonly number[];
  /** No card can be turned: while peeking, and while two open cards are being checked */
  locked: boolean;
  /** The pairs found, in the order they were found */
  found: readonly number[];
  /** Turns of two cards */
  tries: number;
  /** Pairs found in a row */
  streak: number;
}

export const newBoard = (cards: readonly MemoryCard[], { peeking }: { peeking: boolean }): MemoryBoard => ({
  cards,
  up: new Set(),
  matched: new Set(),
  wrong: new Set(),
  open: [],
  locked: peeking,
  found: [],
  tries: 0,
  streak: 0,
});

export type MemoryAction =
  /** One card shown while peeking */
  | { type: 'peek'; card: number }
  /** The peek is over: every card turns back, and the game starts */
  | { type: 'endPeek' }
  | { type: 'turn'; card: number }
  /** The two open cards are a pair */
  | { type: 'match' }
  /** The two open cards are not a pair: they shake */
  | { type: 'miss' }
  /** …and then turn back */
  | { type: 'turnBack' };

const added = (set: ReadonlySet<number>, ...values: number[]) => new Set([...set, ...values]);

/** The board after `action`; the same board when the action does nothing */
export function memoryReducer(board: MemoryBoard, action: MemoryAction): MemoryBoard {
  switch (action.type) {
    case 'peek':
      return { ...board, up: added(board.up, action.card) };
    case 'endPeek':
      return { ...board, up: new Set(), locked: false };
    case 'turn': {
      const { card } = action;
      if (board.locked || board.up.has(card) || board.matched.has(card) || !board.cards[card]) return board;
      const open = [...board.open, card];
      const up = added(board.up, card);
      if (open.length < 2) return { ...board, up, open };
      return {
        ...board,
        up,
        open,
        locked: true,
        tries: board.tries + 1,
        streak: isPair(board.cards, open) ? board.streak : 0,
      };
    }
    case 'match': {
      const [first, second] = board.open;
      if (first === undefined || second === undefined) return board;
      const card = board.cards[first];
      if (!card) return board;
      return {
        ...board,
        matched: added(board.matched, first, second),
        open: [],
        locked: false,
        found: [...board.found, card.pair],
        streak: board.streak + 1,
      };
    }
    case 'miss':
      return { ...board, wrong: new Set(board.open) };
    case 'turnBack': {
      const up = new Set(board.up);
      for (const card of board.open) up.delete(card);
      return { ...board, up, wrong: new Set(), open: [], locked: false };
    }
  }
}

/** Whether the two cards at `open` are the two sides of one pair */
export function isPair(cards: readonly MemoryCard[], open: readonly number[]): boolean {
  const [first, second] = open.map((card) => cards[card]);
  return first !== undefined && second !== undefined && first !== second && first.pair === second.pair;
}

/** What turning two cards decided, once both are open */
export function outcome(board: MemoryBoard): 'match' | 'miss' | null {
  if (board.open.length < 2) return null;
  return isPair(board.cards, board.open) ? 'match' : 'miss';
}

export const MATCH_XP = 15;

/** A pair's XP, by the streak it makes (counting it): double after another pair */
export const matchXp = (streak: number): number => MATCH_XP * (streak > 1 ? 2 : 1);

/** When a clock of `seconds` started now ends, on performance.now()'s scale */
export const deadlineIn = (seconds: number): number => performance.now() + seconds * 1000;

/** The milliseconds left until `deadline` */
export const msUntil = (deadline: number): number => deadline - performance.now();

/** The XP for the time left at the end: a point a second, counted up */
export const timeBonus = (msLeft: number): number => Math.max(0, Math.ceil(msLeft / 1000));
