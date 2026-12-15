/* The only place the frontend talks to the backend (backend/src/routes/api.ts).
   In development Vite passes /api to the backend on port 8787 (vite.config.ts). */
import type { GameResult } from '../../../shared/game.ts';
import type { ProgressSubmission, Unit } from '../../../shared/unit.ts';

const BASE = import.meta.env.VITE_API_URL ?? '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
  if (!res.ok) throw new Error(`${init?.method ?? 'GET'} ${path}: ${res.status}`);
  return (await res.json()) as T;
}

export const api = {
  unit: (id: string) => request<Unit>(`/units/${encodeURIComponent(id)}`),
  /* Called once, when a game ends */
  saveProgress: (unitId: string, gameId: ProgressSubmission['gameId'], result: GameResult) =>
    request<unknown>('/progress', { method: 'POST', body: JSON.stringify({ unitId, gameId, result }) }),
};
