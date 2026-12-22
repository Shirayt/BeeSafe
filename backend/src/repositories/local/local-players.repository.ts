import type { BeeLook, BeeLookPatch, Player, PlayerChanges } from '@beesafe/shared';
import type { PlayersRepository } from '../players.repository.ts';
import { inactiveAccount } from './local-data.ts';
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

function mergeLook(look: BeeLook, patch: BeeLookPatch): BeeLook {
  const merged: Record<string, string> = { ...look };
  for (const [slot, item] of Object.entries(patch)) {
    if (item === null) Reflect.deleteProperty(merged, slot);
    else merged[slot] = item;
  }
  return merged;
}

export class LocalPlayersRepository implements PlayersRepository {
  readonly #store: Store;
  readonly #options: LocalOptions;

  constructor(store: Store, options: LocalOptions) {
    this.#store = store;
    this.#options = options;
  }

  async findById(id: string): Promise<Player | null> {
    const player = await this.#store.read((data) => data.players.find((saved) => saved.id === id));
    return player ? structuredClone(player) : null;
  }

  async findOrCreate(id: string): Promise<Player> {
    /* Most calls find the player, so they only read: a write saves the whole data file */
    const found = await this.findById(id);
    if (found) return found;
    /* Looked up again inside the write, so two calls at once create one player */
    const player = await this.#store.write((data) => {
      const saved = data.players.find((candidate) => candidate.id === id);
      if (saved) return saved;
      const created: Player = {
        id,
        currentUnitId: null,
        streak: 0,
        lastVisit: null,
        beeLook: {},
        beeChosen: false,
        beeName: null,
        welcomeStep: null,
        allBeeItemsOpen: false,
        allStagesOpen: false,
        closetSeen: 0,
        createdAt: timestamp(this.#options),
      };
      data.players.push(created);
      data.accounts.push(inactiveAccount(created));
      return created;
    });
    return structuredClone(player);
  }

  async update(id: string, changes: PlayerChanges): Promise<Player | null> {
    const player = await this.#store.write((data) => {
      const saved = data.players.find((candidate) => candidate.id === id);
      if (!saved) return null;
      const { beeLook, ...rest } = structuredClone(changes);
      Object.assign(saved, rest);
      if (beeLook) saved.beeLook = mergeLook(saved.beeLook, beeLook);
      return saved;
    });
    return player ? structuredClone(player) : null;
  }
}
