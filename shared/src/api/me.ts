/** /api/me: the current signed-in player. */
import type { BeeLookPatch, Player, WelcomeStep } from '../model/player.ts';

/** GET /api/me, and the answer to PATCH /api/me and POST /api/me/visits */
export interface PlayerResponse {
  player: Player;
}

/**
 * PATCH /api/me, as JSON Merge Patch (RFC 7396): only the fields sent change. In `beeLook` only the slots sent
 * change too, and a slot sent as null goes back to the default item. `currentUnitId` must name a unit that exists
 */
export interface UpdatePlayerRequest {
  currentUnitId?: string | null;
  beeLook?: BeeLookPatch;
  beeChosen?: boolean;
  /** Trimmed, 1 to BEE_NAME_MAX characters; null goes back to QueenB */
  beeName?: string | null;
  welcomeStep?: WelcomeStep | null;
  allBeeItemsOpen?: boolean;
  allStagesOpen?: boolean;
  closetSeen?: number;
}

/**
 * POST /api/me/visits: counts today's visit for the streak. `today` is the player's own date, YYYY-MM-DD, since
 * the day depends on where the player is. A date more than a day away from the server's is a 422 `invalid_date`
 */
export interface RecordVisitRequest {
  today: string;
}
