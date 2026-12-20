/**
 * The game guides: what a player is told about each stage and its game before and while playing it. The stage's
 * name and goal, the game's instructions, and QueenB's hints. They hold no answer: a hint leads the thinking and
 * does not give it, so they are safe to show anyone, and to give QueenB's chat as context.
 *
 * They are here, and not in frontend/src/content/, so that the client and the server read the same texts. The
 * client's content sections take them from here (frontend/src/content/<lang>/), so nothing changed for a player.
 *
 * `rich` = the ready-made unit with pages of its own (`stranger`, isRichUnit); `template` = every other unit,
 * played in the template's pages; `feed` = stage 1 of the unit `feed`, which has a page of its own.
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
  evidence: {
    /** The steps of the brief, for the rich unit */
    rich: { steps: readonly string[] };
    /** The brief's line, and the line next to the number of clues */
    template: { instructions: string; mission: string };
    feed: { mission: string };
  };
  sort: {
    /** The brief, for every unit */
    brief: TitledGuide;
    /** The city's opening for a unit in the template when none of its messages pretends */
    template: { cityIntro: TitledGuide };
  };
  'time-machine': {
    /** The brief, for every unit */
    brief: TitledGuide;
  };
  swarm: {
    rich: { howToPlay: readonly [HowToPlayStep, HowToPlayStep] };
    /** For a unit in the template, whose friend may be a boy or a girl */
    template: { howToPlay: readonly [HowToPlayStep, HowToPlayStep] };
  };
}

export interface GameGuides {
  /** In the order of STAGES */
  stages: readonly StageGuide[];
  hints: {
    /** The rich unit's hints, by stage; 'stage-4' is the page of that game and comes before the one of its number */
    rich: Readonly<Record<StageNumber | 'stage-4', readonly string[]>>;
    /** A unit in the template uses its own `sN.hints`, and these when it has none */
    template: Readonly<Record<StageNumber, readonly string[]>>;
  };
  games: GameInstructions;
}

/** The guides by language. Each language has them whole */
export const GAME_GUIDES = { he, ar } as const satisfies Record<string, GameGuides>;

/** The guides in `lang`, or in Hebrew when there are none in it: whole, so a guide never mixes two languages */
export const gameGuidesFor = (lang: string): GameGuides =>
  Object.hasOwn(GAME_GUIDES, lang)
    ? GAME_GUIDES[lang as keyof typeof GAME_GUIDES]
    : GAME_GUIDES[DEFAULT_LANG];
