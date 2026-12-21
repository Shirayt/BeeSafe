/**
 * What a game gives QueenB's context: one adapter per game, so a game added to STAGES does not compile without
 * one (games/index.ts). An adapter reads only the fields in its `fields`, which FIELD_VISIBILITY must allow (a test
 * checks), and names each by its path there.
 */
import type { FIELD_VISIBILITY, GameGuides, GameId, Stage, StoredUnit, Unit } from '@beesafe/shared';
import type { VisibleStage } from '../game-context.ts';
import type { GamePage } from './game-facts.ts';

export type StageKeyOf<G extends GameId> = Extract<Stage, { gameId: G }>['key'];
/** The game's part of a unit (`unit.s2` for sort) */
export type PartOf<G extends GameId> = Unit[StageKeyOf<G>];
export type FieldPath<G extends GameId> = keyof (typeof FIELD_VISIBILITY)[G] & string;

export interface GameAdapter<G extends GameId> {
  gameId: G;
  /** The page that plays the stage for this unit, as the client chooses it (stage-pages.ts), for its facts */
  page(unit: StoredUnit): GamePage;
  /** Every field of the part it reads. None may be an `answer` */
  fields: readonly FieldPath<G>[];
  /** How the game is played, for this unit: a rich unit and the others have pages of their own */
  instructions(guides: GameGuides, unit: StoredUnit, part: PartOf<G> | undefined): string[];
  /** What the game shows of the part */
  visible(part: PartOf<G>): Extract<VisibleStage, { gameId: G }>;
  /** The unit's own hints for the stage, when it has them */
  hints(part: PartOf<G>): readonly string[] | undefined;
  /** The sentence the stage ends with, given only once it is finished */
  lesson(part: PartOf<G>): string | undefined;
}
