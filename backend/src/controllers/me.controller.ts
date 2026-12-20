import type { PlayerResponse, ScoreResponse, ScoresResponse, StageStateResponse } from '@beesafe/shared';
import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { playerIdOf, unitViewerOf } from '../middleware/session.ts';
import { playerSchema } from '../schemas/records.ts';
import {
  recordVisitBody,
  saveScoreBody,
  saveStageStateBody,
  scoreParams,
  stageStateParams,
  unitParams,
  updatePlayerBody,
} from '../schemas/requests.ts';
import type { PlayersService } from '../services/players.service.ts';
import type { ProgressService } from '../services/progress.service.ts';

const publicPlayer = playerSchema.strip();

/** /api/me: the player asking, and what they saved */
export class MeController {
  readonly #players: PlayersService;
  readonly #progress: ProgressService;

  constructor(players: PlayersService, progress: ProgressService) {
    this.#players = players;
    this.#progress = progress;
  }

  /** GET /api/me */
  get: RequestHandler = async (_req, res) => {
    res.json({
      player: publicPlayer.parse(await this.#players.get(playerIdOf(res))),
    } satisfies PlayerResponse);
  };

  /** PATCH /api/me */
  update: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: updatePlayerBody });
    res.json({
      player: publicPlayer.parse(await this.#players.update(unitViewerOf(res), body)),
    } satisfies PlayerResponse);
  };

  /** POST /api/me/visits */
  recordVisit: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: recordVisitBody });
    res.json({
      player: publicPlayer.parse(await this.#players.recordVisit(playerIdOf(res), body.today)),
    } satisfies PlayerResponse);
  };

  /** GET /api/me/scores */
  listScores: RequestHandler = async (_req, res) => {
    res.json({ scores: await this.#progress.listScores(unitViewerOf(res)) } satisfies ScoresResponse);
  };

  /** PUT /api/me/scores/:unitId/:stage */
  saveScore: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: scoreParams, body: saveScoreBody });
    const score = await this.#progress.saveScore(unitViewerOf(res), params.unitId, params.stage, body.xp);
    res.json({ score } satisfies ScoreResponse);
  };

  /** DELETE /api/me/units/:unitId/progress → 204 */
  resetUnit: RequestHandler = async (req, res) => {
    const { params } = parseRequest(req, { params: unitParams });
    await this.#progress.resetUnit(unitViewerOf(res), params.unitId);
    res.status(204).end();
  };

  /** GET /api/me/units/:unitId/state/:key */
  getState: RequestHandler = async (req, res) => {
    const { params } = parseRequest(req, { params: stageStateParams });
    const state = await this.#progress.getState(unitViewerOf(res), params.unitId, params.key);
    res.json({ state } satisfies StageStateResponse);
  };

  /** PUT /api/me/units/:unitId/state/:key */
  saveState: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: stageStateParams, body: saveStageStateBody });
    const state = await this.#progress.saveState(
      unitViewerOf(res),
      params.unitId,
      params.key,
      body.value,
      body.units,
    );
    res.json({ state } satisfies StageStateResponse);
  };
}
