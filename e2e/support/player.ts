import type { APIRequestContext, Page } from '@playwright/test';
import type { JsonValue, StageStateKey, UpdatePlayerRequest } from '@beesafe/shared';

export interface TestPlayer {
  headers: { Origin: string };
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

export async function credentialsFor(
  request: APIRequestContext,
  origin: string,
  role: 'teacher' | 'student',
  firstLogin = false,
  withAssignments = true,
) {
  const provision = await request.post('/__test/accounts', {
    headers: { Origin: origin },
    data: { role, firstLogin, withAssignments },
  });
  if (!provision.ok()) throw new Error('Local account provisioning failed: ' + String(provision.status()));
  return (await provision.json()) as { idNumber: string; password: string };
}

export async function newPlayer(
  page: Page,
  setup: APIRequestContext,
  role: 'teacher' | 'student' = 'student',
): Promise<TestPlayer> {
  const health = await setup.get('/api/health');
  const origin = new URL(health.url()).origin;
  const headers = { Origin: origin };
  const request = page.request;
  const credentials = await credentialsFor(setup, origin, role);
  const login = await request.post('/api/auth/login', { headers, data: credentials });
  if (!login.ok()) throw new Error('Local sign-in failed: ' + String(login.status()));
  const ok = (response: { ok: () => boolean; status: () => number; url: () => string }) => {
    if (!response.ok()) throw new Error(`${response.url()}: ${String(response.status())}`);
  };
  return {
    headers,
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
