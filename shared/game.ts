/* The contract between a unit, a game and the server. Every game is generic: it gets its content as JSON
   (input), and reports one result at the end (onFinish). The server saves only that result, at the end of
   the game, as decided on 8/12. */

/* The 4 games of a unit (decision of 13/12). A unit lists them in its own order */
export const GAME_IDS = ['phone-investigation', 'mario-3d', 'time-machine', 'bee-collect'] as const;
export type GameId = (typeof GAME_IDS)[number];

export const isGameId = (value: unknown): value is GameId => GAME_IDS.includes(value as GameId);

/* What a game reports when it ends. details holds numbers only (how many caught, how many stops...),
   never what the student wrote or answered: the teacher's dashboard shows progress, not answers. */
export interface GameResult {
  stars: 1 | 2 | 3;
  xp: number;
  details: Record<string, number>;
}

/* What a game component gets. The game does not save anything itself */
export interface GameProps<Input> {
  input: Input;
  onFinish: (result: GameResult) => void;
}

/* A list of problems, empty when the value is fine. Used by the server on content it loads, and by the tests */
export type Problems = string[];

export function resultProblems(value: unknown): Problems {
  const r = value as Partial<GameResult> | null;
  if (!r || typeof r !== 'object') return ['result is not an object'];
  const problems: Problems = [];
  if (![1, 2, 3].includes(r.stars as number)) problems.push('stars must be 1, 2 or 3');
  if (!Number.isInteger(r.xp) || (r.xp as number) < 0) problems.push('xp must be a whole number, 0 or more');
  if (!r.details || typeof r.details !== 'object') problems.push('details must be an object');
  else if (Object.values(r.details).some((n) => typeof n !== 'number'))
    problems.push('details holds numbers only');
  return problems;
}
