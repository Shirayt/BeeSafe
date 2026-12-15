/* The rules of the time machine, without React and without drawing, so they can be tested on their own */
import type { GameResult } from '../../../../shared/game.ts';
import { isSign } from '../../../../shared/games/time-machine.ts';
import type { Level, Message, WarningSign } from './types';

export { isSign };

/* A stop this long after a sign left the screen still catches it */
export const LATE_MS = 1600;
/* How long a missed sign stays on the screen when it is shown again, slowly */
export const MISSED_DWELL_MS = 4200;

export const signsOf = (levels: Level[]): WarningSign[] => levels.flatMap((l) => l.msgs.filter(isSign));

/* The message on the screen now, and the last sign that left it */
export interface StopState {
  current: Message | null;
  late: { msg: WarningSign; leftAt: number } | null;
  caught: ReadonlySet<string>;
  now: number;
}

export type StopResult =
  { kind: 'caught'; sign: WarningSign } | { kind: 'normal'; msg: Message } | { kind: 'nothing' };

/* What a stop (✋ or "עצור!") means at this moment */
export function judgeStop({ current, late, caught, now }: StopState): StopResult {
  if (current && isSign(current) && !caught.has(current.f)) return { kind: 'caught', sign: current };
  if (late && now - late.leftAt < LATE_MS && !caught.has(late.msg.f))
    return { kind: 'caught', sign: late.msg };
  if (current && !isSign(current)) return { kind: 'normal', msg: current };
  return { kind: 'nothing' };
}

/* 1 to 3 stars: the share of signs caught, minus a little for each stop on a normal message (at most 0.25) */
export function starsFor(caught: number, total: number, wrongStops: number): 1 | 2 | 3 {
  const score = (total ? caught / total : 1) - Math.min(0.25, wrongStops * 0.03);
  return score >= 0.85 ? 3 : score >= 0.5 ? 2 : 1;
}

/* What the game reports when it ends (the contract in shared/game.ts): 15 XP for each sign, 10 for each star */
export function resultOf(caught: number, total: number, wrongStops: number): GameResult {
  const stars = starsFor(caught, total, wrongStops);
  return { stars, xp: 15 * caught + stars * 10, details: { caught, total, wrongStops } };
}

/* Which photo from the future to show at the end: 4 is the best */
export function futurePhoto(caught: number, total: number): 2 | 3 | 4 {
  const ratio = total ? caught / total : 1;
  return ratio >= 0.9 ? 4 : ratio >= 0.6 ? 3 : 2;
}

export interface DaySummary {
  level: Level;
  caught: number;
  total: number;
  labels: string[];
}

export function summaryByDay(levels: Level[], caught: ReadonlySet<string>): DaySummary[] {
  return levels.map((level) => {
    const signs = level.msgs.filter(isSign);
    return {
      level,
      caught: signs.filter((s) => caught.has(s.f)).length,
      total: signs.length,
      labels: signs.map((s) => s.label),
    };
  });
}

/* A stable color per sender or app name, as on the current page */
const COLORS = ['#9B6BFF', '#FF7A45', '#11A37F', '#3A6BFF', '#E0447A'];
export const colorOf = (name: string): string =>
  COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length];

export const clockOf = (min: number): string => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
