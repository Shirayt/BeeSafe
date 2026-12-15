/* The rules of the time machine, without React and without drawing, so they can be tested on their own. They are
   the rules of Shira's game (PR #5), moved here */
import type { TimeMachineLevel, TimeMachineMessage, WarningMessage } from '../../../content/types.ts';

/** A message with a warning sign */
export const isSign = (message: TimeMachineMessage): message is WarningMessage => message.f !== undefined;

/** A stop this long after a sign left the screen still catches it */
export const LATE_MS = 1600;
/** How long a missed sign stays on the screen when it is shown again, slowly */
export const MISSED_DWELL_MS = 4200;
/** XP for each sign caught, and for each star at the end */
export const XP_PER_SIGN = 15;
export const XP_PER_STAR = 10;

export const signsOf = (levels: readonly TimeMachineLevel[]): WarningMessage[] =>
  levels.flatMap((level) => level.msgs.filter(isSign));

/** The message on the screen now, and the last sign that left it */
export interface StopState {
  current: TimeMachineMessage | null;
  late: { msg: WarningMessage; leftAt: number } | null;
  caught: ReadonlySet<string>;
  now: number;
}

export type StopResult =
  | { kind: 'caught'; sign: WarningMessage }
  | { kind: 'normal'; msg: TimeMachineMessage }
  | { kind: 'nothing' };

/** What a stop (the hand button, the space key or "עצור!") means at this moment */
export function judgeStop({ current, late, caught, now }: StopState): StopResult {
  if (current && isSign(current) && !caught.has(current.f)) return { kind: 'caught', sign: current };
  if (late && now - late.leftAt < LATE_MS && !caught.has(late.msg.f))
    return { kind: 'caught', sign: late.msg };
  if (current && !isSign(current)) return { kind: 'normal', msg: current };
  return { kind: 'nothing' };
}

/** Each stop on a normal message takes this much off the score, up to MAX_PENALTY */
const PENALTY_PER_WRONG_STOP = 0.03;
const MAX_PENALTY = 0.25;

/** 1 to 3 stars: the share of signs caught, minus a little for each stop on a normal message */
export function starsFor(caught: number, total: number, wrongStops: number): 1 | 2 | 3 {
  const score = (total ? caught / total : 1) - Math.min(MAX_PENALTY, wrongStops * PENALTY_PER_WRONG_STOP);
  return score >= 0.85 ? 3 : score >= 0.5 ? 2 : 1;
}

/** What the game ends with: the stars, and the XP (15 for each sign, 10 for each star) */
export interface TimeMachineResult {
  stars: 1 | 2 | 3;
  xp: number;
  caught: number;
  total: number;
  wrongStops: number;
}

export function resultOf(caught: number, total: number, wrongStops: number): TimeMachineResult {
  const stars = starsFor(caught, total, wrongStops);
  return { stars, xp: XP_PER_SIGN * caught + stars * XP_PER_STAR, caught, total, wrongStops };
}

export interface DaySummary {
  level: TimeMachineLevel;
  caught: number;
  total: number;
  labels: string[];
}

/** For each screen of the week: how many of its signs were caught */
export function summaryByDay(levels: readonly TimeMachineLevel[], caught: ReadonlySet<string>): DaySummary[] {
  return levels.map((level) => {
    const signs = level.msgs.filter(isSign);
    return {
      level,
      caught: signs.filter((sign) => caught.has(sign.f)).length,
      total: signs.length,
      labels: signs.map((sign) => sign.label),
    };
  });
}

const COLORS = ['#9B6BFF', '#FF7A45', '#11A37F', '#3A6BFF', '#E0447A'] as const;

/** A colour that stays the same for a sender or an app, as on the old page */
export const colorOf = (name: string): string => {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return COLORS[sum % COLORS.length] ?? COLORS[0];
};

/** The time of day in minutes as HH:MM, also past midnight */
export const clockOf = (minutes: number): string => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
