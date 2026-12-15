/* A unit: a topic and its games, in order. For the hackathon every unit has the same games in the same order
   (decision of 14/12); the shape already lets a unit choose its games and their order later. */
import { isGameId, resultProblems, type GameId, type GameResult, type Problems } from './game.ts';
import { timeMachineProblems, type TimeMachineInput } from './games/time-machine.ts';

/* The input each game expects. A game joins here when it moves to the new frontend */
export interface GameInputs {
  'time-machine': TimeMachineInput;
}

export type UnitGame = {
  [Id in keyof GameInputs]: { gameId: Id; input: GameInputs[Id] };
}[keyof GameInputs];

export interface Unit {
  id: string;
  title: string;
  /* Demo content is marked clearly (content rules) */
  demo?: boolean;
  games: UnitGame[];
}

/* Checks the input of each game that has a contract */
const INPUT_PROBLEMS: Record<keyof GameInputs, (input: unknown) => Problems> = {
  'time-machine': timeMachineProblems,
};

export function unitProblems(value: unknown): Problems {
  const unit = value as Partial<Unit> | null;
  if (!unit || typeof unit !== 'object') return ['unit is not an object'];
  const problems: Problems = [];
  if (typeof unit.id !== 'string' || !/^[a-z0-9-]+$/.test(unit.id))
    problems.push('id must be lowercase-with-dashes');
  if (typeof unit.title !== 'string' || !unit.title.trim()) problems.push('title is missing');
  if (!Array.isArray(unit.games) || !unit.games.length) return [...problems, 'games is empty'];
  unit.games.forEach((game, i) => {
    const check = INPUT_PROBLEMS[game.gameId as keyof GameInputs];
    if (!check) return void problems.push(`games[${i}].gameId "${game.gameId}" has no contract yet`);
    problems.push(...check(game.input).map((p) => `games[${i}] (${game.gameId}): ${p}`));
  });
  return problems;
}

/* What the frontend sends at the end of a game */
export interface ProgressSubmission {
  unitId: string;
  gameId: GameId;
  result: GameResult;
}

export function submissionProblems(value: unknown): Problems {
  const s = value as Partial<ProgressSubmission> | null;
  if (!s || typeof s !== 'object') return ['body is not an object'];
  const problems: Problems = [];
  if (typeof s.unitId !== 'string' || !s.unitId) problems.push('unitId is missing');
  if (!isGameId(s.gameId)) problems.push('gameId is not one of the games');
  problems.push(...resultProblems(s.result));
  return problems;
}
