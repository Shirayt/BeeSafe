/**
 * Builds what QueenB's chat knows of where the player is (GameContext). Everything comes from the server: the
 * unit through the v5 catalog, with the same access as every other read of it (a student only an assigned unit, a
 * teacher a ready-made one or their own), the progress through ProgressService, and the
 * texts about the games from the shared guides (@beesafe/shared GAME_GUIDES). The client says only where it is.
 *
 * What a stage's game shows is read by the game's adapter (games/), which reads only fields FIELD_VISIBILITY
 * allows. Students and teachers get the same context: a teacher sees no answer either.
 */
import {
  DEFAULT_LANG,
  DEFAULT_UNIT_ID,
  GAME_GUIDES,
  STAGES,
  type ChatPlace,
  type GameGuides,
  type GameId,
  type Stage,
  type StageNumber,
  type UnitViewV5,
} from '@beesafe/shared';
import { NotFoundError } from '../../errors/app-error.ts';
import type { EducationRepositories } from '../../repositories/education.ts';
import type { PlayersService } from '../../services/players.service.ts';
import type { ProgressService } from '../../services/progress.service.ts';
import type { UnitViewer } from '../../services/unit-access.ts';
import type { UnitsV5Catalog } from '../../services/units-v5-catalog.service.ts';
import type { GameContext, StageContext, StageSummary, UnitContext } from './game-context.ts';
import type { GameAdapter, PartOf } from './games/game-adapter.ts';
import { GAME_ADAPTERS } from './games/index.ts';
import { gameFacts, gameSummary, type GamePage } from './games/game-facts.ts';
import { clip, present } from './games/texts.ts';

/** What builds the context; the chat service knows only this, so a test can give its own */
export interface ChatContextSource {
  build(viewer: UnitViewer, place: ChatPlace, lang: string): Promise<GameContext>;
}

export interface GameContextDependencies {
  units: Pick<UnitsV5Catalog, 'get'>;
  players: PlayersService;
  progress: ProgressService;
  /** The player's account, for the address form they chose. Without it, none is known */
  accounts?: Pick<EducationRepositories['accounts'], 'find'>;
}

/** The guides in `lang`, or whole in Hebrew, as the client's content sections are (content.ts) */
function guidesIn(lang: string): { guidesLang: string; guides: GameGuides } {
  const guidesLang = Object.hasOwn(GAME_GUIDES, lang) ? (lang as keyof typeof GAME_GUIDES) : DEFAULT_LANG;
  return { guidesLang, guides: GAME_GUIDES[guidesLang] };
}

export class GameContextBuilder implements ChatContextSource {
  readonly #units: Pick<UnitsV5Catalog, 'get'>;
  readonly #players: PlayersService;
  readonly #progress: ProgressService;
  readonly #accounts: GameContextDependencies['accounts'];

  constructor({ units, players, progress, accounts }: GameContextDependencies) {
    this.#accounts = accounts;
    this.#units = units;
    this.#players = players;
    this.#progress = progress;
  }

  /**
   * The context of `place`. In a stage, a unit the player may not see is a 404, as everywhere; on the map, a
   * current unit they can no longer see (no longer assigned) is left out
   */
  async build(viewer: UnitViewer, place: ChatPlace, lang: string): Promise<GameContext> {
    const context = await this.#place(viewer, place, lang);
    /* How QueenB addresses the player, as they chose at their first login: never their name or anything else */
    const addressForm = (await this.#accounts?.find(viewer.playerId))?.addressForm ?? null;
    return { ...context, addressForm };
  }

  async #place(viewer: UnitViewer, place: ChatPlace, lang: string): Promise<GameContext> {
    const { guidesLang, guides } = guidesIn(lang);
    if (place.kind === 'closet') return { place: 'closet', guidesLang, unit: null, stage: null };
    if (place.kind === 'map') {
      const { currentUnitId } = await this.#players.get(viewer.playerId);
      const unit = await this.#visibleUnit(viewer, currentUnitId ?? DEFAULT_UNIT_ID, lang);
      return {
        place: 'map',
        guidesLang,
        unit: unit && unitContext(unit, guides, await this.#finished(viewer, unit.id)),
        stage: null,
      };
    }
    const { unit } = await this.#units.get(viewer, place.unitId, lang);
    const finished = await this.#finished(viewer, unit.id);
    const stage = STAGES.find(({ n }) => n === place.stage);
    if (!stage) throw new Error(`There is no stage ${String(place.stage)}`);
    return {
      place: 'stage',
      guidesLang,
      unit: unitContext(unit, guides, finished),
      stage: stageContext(unit, stage, guides, guidesLang, finished.has(stage.n)),
    };
  }

  async #visibleUnit(viewer: UnitViewer, unitId: string, lang: string): Promise<UnitViewV5['unit'] | null> {
    try {
      return (await this.#units.get(viewer, unitId, lang)).unit;
    } catch (error) {
      if (error instanceof NotFoundError) return null;
      throw error;
    }
  }

  /** The stages of the unit the player has a score in: a stage is finished once its score is saved */
  async #finished(viewer: UnitViewer, unitId: string): Promise<Set<StageNumber>> {
    const scores = await this.#progress.listScores(viewer);
    return new Set(scores.filter((score) => score.unitId === unitId).map(({ stage }) => stage));
  }
}

/** The page that plays `stage` of `unit`, as the client chooses it */
const pageOf = ({ gameId }: Stage): GamePage => GAME_ADAPTERS[gameId].page;

function summaryOf(stage: Stage, guides: GameGuides, done: boolean): StageSummary {
  const { n, gameId } = stage;
  const guide = guides.stages[n - 1];
  return {
    n,
    gameId,
    name: guide?.name ?? '',
    game: guide?.game ?? '',
    goal: guide?.goal ?? '',
    about: gameSummary(pageOf(stage), guides),
    done,
  };
}

/* Of the unit's own fields, only these: the rest is the site's (id, n, demo, rich) or for the certificate */
function unitContext(unit: UnitViewV5['unit'], guides: GameGuides, finished: Set<StageNumber>): UnitContext {
  return {
    id: unit.id,
    title: clip(unit.title),
    summary: clip(unit.summary),
    lang: unit.lang,
    stages: STAGES.map((stage) => summaryOf(stage, guides, finished.has(stage.n))),
  };
}

/** The stage, read by its game’s adapter. */
function stageContext(
  unit: UnitViewV5['unit'],
  stage: Stage,
  guides: GameGuides,
  lang: string,
  done: boolean,
): StageContext {
  switch (stage.gameId) {
    case 'evidence':
      return readStage(GAME_ADAPTERS.evidence, unit.s1, stage, guides, lang, done);
    case 'sort':
      return readStage(GAME_ADAPTERS.sort, unit.s2, stage, guides, lang, done);
    case 'time-machine':
      return readStage(GAME_ADAPTERS['time-machine'], unit.s3, stage, guides, lang, done);
    case 'swarm':
      return readStage(GAME_ADAPTERS.swarm, unit.s4, stage, guides, lang, done);
  }
}

function readStage<G extends GameId>(
  adapter: GameAdapter<G>,
  part: PartOf<G>,
  stage: Stage,
  guides: GameGuides,
  lang: string,
  done: boolean,
): StageContext {
  const hints = adapter.hints(part) ?? guides.hints[stage.n];
  const lesson = done ? adapter.lesson(part) : undefined;
  return {
    ...summaryOf(stage, guides, done),
    instructions: adapter.instructions(guides, part).map((line) => clip(line)),
    /* From the game's page, in the guides' language: the friend's name is the one the stage shows */
    facts: gameFacts(adapter.page, lang, {
      friend: 'friend' in part ? present(part.friend) : undefined,
    }),
    hints: hints.map((hint) => clip(hint)).filter(Boolean),
    visible: adapter.visible(part),
    ...(lesson && { lesson }),
  };
}
