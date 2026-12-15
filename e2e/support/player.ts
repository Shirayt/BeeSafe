// A new player for each test, so tests do not share progress: the ID the client keeps in localStorage, and the
// API called directly with it to set the player up before the page opens.
import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import type { JsonValue, StageStateKey, UpdatePlayerRequest } from '@beesafe/shared';

export interface TestPlayer {
  id: string;
  /** Changes the player through the API, as the app would */
  update: (changes: UpdatePlayerRequest) => Promise<void>;
  saveScore: (unitId: string, stage: number, xp: number) => Promise<void>;
  /** What a stage keeps in a unit beyond its score (stage 2's worlds) */
  saveStageState: (unitId: string, key: StageStateKey, value: JsonValue) => Promise<void>;
}

export async function newPlayer(page: Page, request: APIRequestContext): Promise<TestPlayer> {
  const id = randomUUID();
  await page.addInitScript((playerId) => {
    localStorage.setItem('sqPlayerId', playerId);
  }, id);
  const headers = { 'X-Player-Id': id };
  const ok = (response: { ok: () => boolean; status: () => number; url: () => string }) => {
    if (!response.ok()) throw new Error(`${response.url()}: ${String(response.status())}`);
  };
  return {
    id,
    update: async (changes) => {
      ok(await request.patch('/api/me', { headers, data: changes }));
    },
    saveScore: async (unitId, stage, xp) => {
      ok(await request.put(`/api/me/scores/${unitId}/${String(stage)}`, { headers, data: { xp } }));
    },
    saveStageState: async (unitId, key, value) => {
      ok(await request.put(`/api/me/units/${unitId}/state/${key}`, { headers, data: { value } }));
    },
  };
}
