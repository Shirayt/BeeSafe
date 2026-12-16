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
  /** The player thanks or saves a post of the educator feed, or takes it back */
  react: (postId: string, kind: 'thanks' | 'save', on: boolean) => Promise<void>;
  /** A unit of the player's own, a copy of a ready-made one under another title: what a teacher has made */
  makeUnit: (copyOf: string, title: string) => Promise<string>;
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
    react: async (postId, kind, on) => {
      const path = `/api/feed/posts/${postId}/${kind}`;
      ok(await (on ? request.put(path, { headers }) : request.delete(path, { headers })));
    },
    makeUnit: async (copyOf, title) => {
      const found = await request.get(`/api/units/${copyOf}`, { headers });
      ok(found);
      const { unit: view } = (await found.json()) as { unit: { unit: Record<string, unknown> } };
      /* The fields the site fills are left out: the copy is a new unit */
      const { id: _id, n: _n, demo: _demo, rich: _rich, mine: _mine, ...unit } = view.unit;
      const created = await request.post('/api/units', { headers, data: { unit: { ...unit, title } } });
      ok(created);
      return ((await created.json()) as { unit: { unit: { id: string } } }).unit.unit.id;
    },
    saveStageState: async (unitId, key, value) => {
      ok(await request.put(`/api/me/units/${unitId}/state/${key}`, { headers, data: { value } }));
    },
  };
}
