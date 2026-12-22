/**
 * The game guides: what a player is told about each stage and its game before and while playing it. The stage's
 * name and goal, the game's instructions, and QueenB's hints. They hold no answer: a hint leads the thinking and
 * does not give it, so they are safe to show anyone, and to give QueenB's chat as context.
 *
 * Both the client and the server use these localized guides for v5 units.
 */
import { DEFAULT_LANG } from '../languages.ts';
import type { StageNumber } from '../model/progress.ts';
import { ar } from './ar/game-guides.ts';
import { he } from './he/game-guides.ts';

/** What people see about a stage. Its number is its place in the list (STAGES) */
export interface StageGuide {
  name: string;
  /** The kind of game, as the map shows it */
  game: string;
  /** What the stage teaches */
  goal: string;
}

export interface TitledGuide {
  title: string;
  text: string;
}

/** One of the two parts of stage 4's how-to-play. {friend} stands for the friend's name */
export type HowToPlayStep = TitledGuide;

/** Each game's instructions, by its ID in STAGES */
export interface GameInstructions {
  evidence: { steps: readonly string[] };
  sort: { brief: TitledGuide };
  'time-machine': { brief: TitledGuide };
  swarm: { howToPlay: readonly [HowToPlayStep, HowToPlayStep] };
}

export interface GameGuides {
  /** In the order of STAGES */
  stages: readonly StageGuide[];
  /** A unit’s own hints take precedence over these defaults. */
  hints: Readonly<Record<StageNumber, readonly string[]>>;
  games: GameInstructions;
}

/** The guides by language. Each language has them whole */
export const GAME_GUIDES = { he, ar } as const satisfies Record<string, GameGuides>;

/** The guides in `lang`, or in Hebrew when there are none in it: whole, so a guide never mixes two languages */
export const gameGuidesFor = (lang: string): GameGuides =>
  Object.hasOwn(GAME_GUIDES, lang)
    ? GAME_GUIDES[lang as keyof typeof GAME_GUIDES]
    : GAME_GUIDES[DEFAULT_LANG];
