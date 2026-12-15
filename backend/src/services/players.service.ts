import type { Player, UpdatePlayerRequest } from '@beesafe/shared';
import { UnprocessableError } from '../errors/app-error.ts';
import type { PlayersRepository } from '../repositories/players.repository.ts';
import type { UnitsService } from './units.service.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

/* 'YYYY-MM-DD' ↔ the number of the day, counted in UTC so that it is the same on every server */
const dayNumber = (date: string): number => Date.parse(`${date}T00:00:00Z`) / DAY_MS;

export class PlayersService {
  readonly #players: PlayersRepository;
  readonly #units: UnitsService;
  readonly #now: () => Date;

  constructor({ players, units, now }: { players: PlayersRepository; units: UnitsService; now: () => Date }) {
    this.#players = players;
    this.#units = units;
    this.#now = now;
  }

  /** The player, created with the starting values on the first request */
  async get(playerId: string): Promise<Player> {
    return this.#players.findOrCreate(playerId);
  }

  /** Changes the fields sent (JSON Merge Patch); the bee's look by slot. A current unit must exist */
  async update(playerId: string, changes: UpdatePlayerRequest): Promise<Player> {
    if (typeof changes.currentUnitId === 'string') await this.#units.require(changes.currentUnitId);
    await this.#players.findOrCreate(playerId);
    const updated = await this.#players.update(playerId, changes);
    /* The player was found or created above, and players are never deleted */
    if (!updated) throw new Error(`The player "${playerId}" disappeared during an update`);
    return updated;
  }

  /**
   * Counts a visit on the player's day `today` (YYYY-MM-DD), for the streak, as the map did: the day after the
   * last visit adds one, a later day starts again at 1, and a day already counted changes nothing. A day before
   * the last visit (the clock moved back) changes nothing either, rather than ending the streak.
   * `today` must be at most a day from the server's own date: every time zone is within a day of UTC
   */
  async recordVisit(playerId: string, today: string): Promise<Player> {
    const day = dayNumber(today);
    const serverDay = Math.floor(this.#now().getTime() / DAY_MS);
    if (Number.isNaN(day) || Math.abs(day - serverDay) > 1)
      throw new UnprocessableError('invalid_date', `${today} is not today's date anywhere in the world`);
    const player = await this.get(playerId);
    const last = player.lastVisit === null ? null : dayNumber(player.lastVisit);
    if (last !== null && day <= last) return player;
    const streak = last === day - 1 ? Math.max(player.streak, 1) + 1 : 1;
    const updated = await this.#players.update(playerId, { streak, lastVisit: today });
    if (!updated) throw new Error(`The player "${playerId}" disappeared during a visit`);
    return updated;
  }
}
