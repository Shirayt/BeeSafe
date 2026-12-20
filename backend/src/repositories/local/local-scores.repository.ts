import type { StageScore } from '@beesafe/shared';
import type { ScoreId, ScoresRepository } from '../scores.repository.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

const isScore =
  ({ playerId, unitId, stage }: ScoreId) =>
  (score: StageScore): boolean =>
    score.playerId === playerId && score.unitId === unitId && score.stage === stage;

export class LocalScoresRepository implements ScoresRepository {
  readonly #store: Store;
  readonly #options: LocalOptions;

  constructor(store: Store, options: LocalOptions) {
    this.#store = store;
    this.#options = options;
  }

  async listByPlayer(playerId: string): Promise<StageScore[]> {
    const scores = await this.#store.read((data) =>
      data.stageScores.filter((score) => score.playerId === playerId),
    );
    return structuredClone(scores);
  }

  async listByPlayers(playerIds: readonly string[]): Promise<StageScore[]> {
    const wanted = new Set(playerIds);
    const scores = await this.#store.read((data) =>
      data.stageScores.filter((score) => wanted.has(score.playerId)),
    );
    return structuredClone(scores);
  }

  async find(key: ScoreId): Promise<StageScore | null> {
    const score = await this.#store.read((data) => data.stageScores.find(isScore(key)));
    return score ? structuredClone(score) : null;
  }

  async saveBest({ playerId, unitId, stage, bestXp }: ScoreId & { bestXp: number }): Promise<StageScore> {
    const key = { playerId, unitId, stage };
    const kept = await this.#store.write((data) => {
      const saved = data.stageScores.find(isScore(key));
      if (saved && saved.bestXp >= bestXp) return saved;
      const score: StageScore = { ...key, bestXp, updatedAt: timestamp(this.#options) };
      data.stageScores = [...data.stageScores.filter((other) => other !== saved), score];
      return score;
    });
    return structuredClone(kept);
  }

  async deleteByUnit(playerId: string, unitId: string): Promise<number> {
    return this.#store.write((data) => {
      const before = data.stageScores.length;
      data.stageScores = data.stageScores.filter(
        (score) => score.playerId !== playerId || score.unitId !== unitId,
      );
      return before - data.stageScores.length;
    });
  }
}
