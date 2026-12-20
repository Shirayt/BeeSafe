import type {
  JsonValue,
  ScoreView,
  StageNumber,
  StageState,
  StageStateKey,
  StageStateView,
} from '@beesafe/shared';
import { AppError } from '../errors/app-error.ts';
import type { ScoresRepository } from '../repositories/scores.repository.ts';
import type { StageStateRepository } from '../repositories/stage-state.repository.ts';
import type { UnitAccess, UnitViewer } from './unit-access.ts';

const toStateView = ({ key, value, updatedAt }: StageState): StageStateView => ({ key, value, updatedAt });

/** What a player saved in the units: the best XP of each stage, and what a stage saves beyond XP */
export class ProgressService {
  readonly #scores: ScoresRepository;
  readonly #stageState: StageStateRepository;
  readonly #units: UnitAccess;
  readonly #client: 'v5' | undefined;

  constructor(dependencies: {
    scores: ScoresRepository;
    stageState: StageStateRepository;
    units: UnitAccess;
    /** The client a save must come from: `v5` on a version 5 server, none on the live one (section 20, B8) */
    client?: 'v5';
  }) {
    this.#scores = dependencies.scores;
    this.#stageState = dependencies.stageState;
    this.#units = dependencies.units;
    this.#client = dependencies.client;
  }

  /** All of the player's earned scores, including ones whose units are no longer assigned. */
  async listScores(viewer: UnitViewer): Promise<ScoreView[]> {
    return (await this.#scores.listByPlayer(viewer.playerId)).map(({ unitId, stage, bestXp, updatedAt }) => ({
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
  async saveScore(viewer: UnitViewer, unitId: string, stage: StageNumber, xp: number): Promise<ScoreView> {
    const { playerId } = viewer;
    await this.#units.requireVisible(viewer, unitId);
    const saved = await this.#scores.find({ playerId, unitId, stage });
    if (saved && saved.bestXp >= xp)
      return { unitId, stage, bestXp: saved.bestXp, updatedAt: saved.updatedAt };
    const { bestXp, updatedAt } = await this.#scores.saveBest({ playerId, unitId, stage, bestXp: xp });
    return { unitId, stage, bestXp, updatedAt };
  }

  /**
   * Starts the unit again for the player: deletes its scores and what its stages saved, in that unit only. Students
   * need current access; a teacher can still clear an old unit that no longer exists
   */
  async resetUnit(viewer: UnitViewer, unitId: string): Promise<void> {
    const { playerId } = viewer;
    if (viewer.role === 'student') await this.#units.requireVisible(viewer, unitId);
    await this.#scores.deleteByUnit(playerId, unitId);
    await this.#stageState.deleteByUnit(playerId, unitId);
  }

  /** What the stage saved under `key` in the unit, or null */
  async getState(viewer: UnitViewer, unitId: string, key: StageStateKey): Promise<StageStateView | null> {
    const { playerId } = viewer;
    await this.#units.requireVisible(viewer, unitId);
    const state = await this.#stageState.find({ playerId, unitId, key });
    return state && toStateView(state);
  }

  async saveState(
    viewer: UnitViewer,
    unitId: string,
    key: StageStateKey,
    value: JsonValue,
    /** The marker the page sent, as it sent it: anything but this server's own is refused */
    client?: unknown,
  ): Promise<StageStateView> {
    /* First, before anything is read or written: a tab running the other build would save a board in the wrong shape */
    if (client !== this.#client)
      throw new AppError(409, 'client_outdated', 'This page was built for other units: reload it', {
        details: { expected: this.#client ?? 'v4', got: describeClient(client) },
      });
    const { playerId } = viewer;
    await this.#units.requireVisible(viewer, unitId);
    return toStateView(await this.#stageState.save({ playerId, unitId, key, value }));
  }
}

/** The marker a refused save came with, short enough to put in the error */
function describeClient(client: unknown): string {
  if (client === undefined) return 'v4';
  if (typeof client === 'string') return client.slice(0, 20);
  if (client === null || typeof client === 'boolean' || typeof client === 'number') return String(client);
  return 'object';
}
