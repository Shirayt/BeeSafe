import type { JsonValue, StageState } from '@beesafe/shared';
import type { StageStateId, StageStateRepository } from '../stage-state.repository.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

const isState =
  ({ playerId, unitId, key }: StageStateId) =>
  (state: StageState): boolean =>
    state.playerId === playerId && state.unitId === unitId && state.key === key;

export class LocalStageStateRepository implements StageStateRepository {
  readonly #store: Store;
  readonly #options: LocalOptions;

  constructor(store: Store, options: LocalOptions) {
    this.#store = store;
    this.#options = options;
  }

  async listByPlayers(playerIds: readonly string[]): Promise<StageState[]> {
    const wanted = new Set(playerIds);
    const states = await this.#store.read((data) =>
      data.stageState.filter((state) => wanted.has(state.playerId)),
    );
    return structuredClone(states);
  }

  async find(key: StageStateId): Promise<StageState | null> {
    const state = await this.#store.read((data) => data.stageState.find(isState(key)));
    return state ? structuredClone(state) : null;
  }

  async save({ playerId, unitId, key, value }: StageStateId & { value: JsonValue }): Promise<StageState> {
    const state: StageState = {
      playerId,
      unitId,
      key,
      value: structuredClone(value),
      updatedAt: timestamp(this.#options),
    };
    await this.#store.write((data) => {
      data.stageState = [...data.stageState.filter((saved) => !isState(state)(saved)), state];
    });
    return structuredClone(state);
  }

  async deleteByUnit(playerId: string, unitId: string): Promise<number> {
    return this.#store.write((data) => {
      const before = data.stageState.length;
      data.stageState = data.stageState.filter(
        (state) => state.playerId !== playerId || state.unitId !== unitId,
      );
      return before - data.stageState.length;
    });
  }
}
