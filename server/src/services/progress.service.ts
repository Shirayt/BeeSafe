import type {
  JsonValue,
  ScoreView,
  StageNumber,
  StageState,
  StageStateKey,
  StageStateView,
} from '@beesafe/shared';
import type { PlayersRepository } from '../repositories/players.repository.ts';
import type { ScoresRepository } from '../repositories/scores.repository.ts';
import type { StageStateRepository } from '../repositories/stage-state.repository.ts';
import type { UnitsService } from './units.service.ts';

const toStateView = ({ key, value, updatedAt }: StageState): StageStateView => ({ key, value, updatedAt });

/** What a player saved in the units: the best XP of each stage, and what a stage saves beyond XP */
export class ProgressService {
  readonly #scores: ScoresRepository;
  readonly #stageState: StageStateRepository;
  readonly #players: PlayersRepository;
  readonly #units: UnitsService;

  constructor(dependencies: {
    scores: ScoresRepository;
    stageState: StageStateRepository;
    players: PlayersRepository;
    units: UnitsService;
  }) {
    this.#scores = dependencies.scores;
    this.#stageState = dependencies.stageState;
    this.#players = dependencies.players;
    this.#units = dependencies.units;
  }

  async listScores(playerId: string): Promise<ScoreView[]> {
    return (await this.#scores.listByPlayer(playerId)).map(({ unitId, stage, bestXp, updatedAt }) => ({
      unitId,
      stage,
      bestXp,
      updatedAt,
    }));
  }

  /**
   * Saves the XP of a finished stage. The best XP is kept: a lower one changes nothing. The read first only saves
   * a write in the usual case; saveBest decides, so two saves at the same time keep the higher
   */
  async saveScore(playerId: string, unitId: string, stage: StageNumber, xp: number): Promise<ScoreView> {
    await this.#units.require(unitId);
    const saved = await this.#scores.find({ playerId, unitId, stage });
    if (saved && saved.bestXp >= xp)
      return { unitId, stage, bestXp: saved.bestXp, updatedAt: saved.updatedAt };
    await this.#players.findOrCreate(playerId);
    const { bestXp, updatedAt } = await this.#scores.saveBest({ playerId, unitId, stage, bestXp: xp });
    return { unitId, stage, bestXp, updatedAt };
  }

  /**
   * Starts the unit again for the player: deletes its scores and what its stages saved, in that unit only. A unit
   * that no longer exists can be reset too, so its progress does not stay forever
   */
  async resetUnit(playerId: string, unitId: string): Promise<void> {
    await this.#scores.deleteByUnit(playerId, unitId);
    await this.#stageState.deleteByUnit(playerId, unitId);
  }

  /** What the stage saved under `key` in the unit, or null */
  async getState(playerId: string, unitId: string, key: StageStateKey): Promise<StageStateView | null> {
    await this.#units.require(unitId);
    const state = await this.#stageState.find({ playerId, unitId, key });
    return state && toStateView(state);
  }

  async saveState(
    playerId: string,
    unitId: string,
    key: StageStateKey,
    value: JsonValue,
  ): Promise<StageStateView> {
    await this.#units.require(unitId);
    await this.#players.findOrCreate(playerId);
    return toStateView(await this.#stageState.save({ playerId, unitId, key, value }));
  }
}
