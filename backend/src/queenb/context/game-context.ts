/**
 * What QueenB's chat knows of where the player is: the page, the unit, the stage and its game, what the player
 * has finished, and what the game shows them. Built by GameContextBuilder from the server's own data, never from
 * what the client sends, and holding no answer (FIELD_VISIBILITY in @beesafe/shared). The same for students and
 * teachers.
 */
import type { AddressForm, GameId, StageNumber } from '@beesafe/shared';

export interface GameContext {
  place: 'map' | 'closet' | 'stage';
  /** The language of the guides (stage names, instructions, hints): the one asked for, or Hebrew */
  guidesLang: string;
  /** The unit of the stage, or on the map the player's current unit. null in the closet, or when it cannot be seen */
  unit: UnitContext | null;
  /** Only in a stage */
  stage: StageContext | null;
  /** How the player chose to be addressed (feminine, masculine, neutral); null or unset when they did not */
  addressForm?: AddressForm | null;
}

export interface UnitContext {
  id: string;
  title: string;
  summary: string;
  /** The language the unit's own texts are in: a translation of a ready-made unit, or as its teacher wrote it */
  lang: string;
  /** Every stage, in order, and whether the player has finished it */
  stages: StageSummary[];
}

export interface StageSummary {
  n: StageNumber;
  gameId: GameId;
  name: string;
  /** The kind of game, as the map shows it */
  game: string;
  /** What the stage teaches */
  goal: string;
  /** One sentence on what its game is (games/game-facts.ts gameSummary) */
  about: string;
  done: boolean;
}

export interface StageContext extends StageSummary {
  /** How the game is played, from the shared guides */
  instructions: string[];
  /** How the game really works, what the student sees and can do, and why (games/game-facts.ts): no answer */
  facts: string[];
  /** QueenB's hints for the stage: the unit's own, or the shared ones. Written not to give the answer */
  hints: string[];
  /** What the game shows of the unit's content; null when the unit has none for the stage (a rich unit) */
  visible: VisibleStage | null;
  /** The sentence the stage ends with, only once the player has finished it */
  lesson?: string;
}

/**
 * The texts the game shows, by game. A text whose list is the answer is only in a mixed list of texts, in an
 * order of their own (`texts`), never with the field or the list it came from
 */
export type VisibleStage =
  | { gameId: 'evidence'; case: string; intro: string }
  | { gameId: 'sort'; messages: { from: string; text: string }[] }
  | {
      gameId: 'time-machine';
      chatName?: string;
      groupName?: string;
      plea?: string;
      /** The messages to stop and those that only sound alarming, mixed */
      texts: string[];
    }
  | {
      gameId: 'swarm';
      friend: string;
      scenario: string;
      /** The actions that help and those that do not, mixed */
      texts: string[];
    };
