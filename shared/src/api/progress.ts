/** /api/me/scores and /api/me/units/:unitId: what the player saved in each unit */
import type { JsonValue, StageNumber, StageStateKey } from '../model/progress.ts';

export interface ScoreView {
  unitId: string;
  stage: StageNumber;
  bestXp: number;
  updatedAt: string;
}

/** GET /api/me/scores: every score of the player, in every unit */
export interface ScoresResponse {
  scores: ScoreView[];
}

/** PUT /api/me/scores/:unitId/:stage: the XP of a finished stage. The best XP is kept, so sending a lower one changes nothing */
export interface SaveScoreRequest {
  xp: number;
}

export interface ScoreResponse {
  score: ScoreView;
}

export interface StageStateView {
  key: StageStateKey;
  value: JsonValue;
  updatedAt: string;
}

/** GET and PUT /api/me/units/:unitId/state/:key. `state` is null when the stage saved nothing */
export interface StageStateResponse {
  state: StageStateView | null;
}

/** PUT /api/me/units/:unitId/state/:key: replaces what the stage saved under the key */
export interface SaveStageStateRequest {
  value: JsonValue;
  /**
   * Which units the app that saves was built for: `v5` from the version 5 client, absent from the live one. A version 5
   * server refuses a save without it, and the live server one with it (409 `client_outdated`), so a browser tab still
   * running the other build cannot write a board in the wrong shape (both shapes are board version 1)
   */
  units?: 'v5';
}

/* DELETE /api/me/units/:unitId/progress: deletes the player's scores and stage state in the unit. 204, no body */
