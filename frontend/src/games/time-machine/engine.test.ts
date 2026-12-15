import { describe, expect, it } from 'vitest';
import stranger from '../../../../content/he/units/stranger.json';
import { resultProblems } from '../../../../shared/game.ts';
import { timeMachineProblems } from '../../../../shared/games/time-machine.ts';
import {
  LATE_MS,
  clockOf,
  colorOf,
  isSign,
  judgeStop,
  resultOf,
  signsOf,
  starsFor,
  summaryByDay,
} from './engine';
import type { Message, TimeMachineInput, WarningSign } from './types';

const sign: WarningSign = { t: 'איפה את?', f: 'location', label: 'מיקום', why: 'כי', me: 'לא' };
const normal: Message = { t: 'היי' };
const none = new Set<string>();
const input = stranger.games.find((g) => g.gameId === 'time-machine')!.input as TimeMachineInput;

describe('the time machine in content/he/units/stranger.json', () => {
  it('fits the contract in shared/games/time-machine.ts', () => {
    expect(timeMachineProblems(input)).toEqual([]);
  });

  it('has three screens, in the order the game plays them, with warning signs on them', () => {
    expect(input.levels.map((l) => l.type)).toEqual(['dm', 'group', 'notify']);
    expect(signsOf(input.levels).length).toBeGreaterThan(0);
  });

  it('reports a sign without its explanation', () => {
    const broken = structuredClone(input);
    const sign: Partial<WarningSign> = broken.levels[0].msgs.find(isSign)!;
    delete sign.why;
    expect(timeMachineProblems(broken)).toHaveLength(1);
  });
});

describe('resultOf', () => {
  it('reports stars, XP and counts, in the shape the server accepts', () => {
    const result = resultOf(13, 13, 0);
    expect(result).toEqual({ stars: 3, xp: 225, details: { caught: 13, total: 13, wrongStops: 0 } });
    expect(resultProblems(result)).toEqual([]);
    expect(resultProblems(resultOf(0, 13, 40))).toEqual([]);
  });
});

describe('judgeStop', () => {
  it('catches the sign on the screen', () => {
    expect(judgeStop({ current: sign, late: null, caught: none, now: 0 })).toEqual({ kind: 'caught', sign });
  });

  it('does not catch the same sign twice', () => {
    const caught = new Set(['location']);
    expect(judgeStop({ current: sign, late: null, caught, now: 0 }).kind).toBe('nothing');
  });

  it('still catches a sign that just left the screen', () => {
    const late = { msg: sign, leftAt: 1000 };
    expect(judgeStop({ current: normal, late, caught: none, now: 1000 + LATE_MS - 1 }).kind).toBe('caught');
    expect(judgeStop({ current: normal, late, caught: none, now: 1000 + LATE_MS }).kind).toBe('normal');
  });

  it('marks a stop on a normal message, and ignores a stop with nothing on the screen', () => {
    expect(judgeStop({ current: normal, late: null, caught: none, now: 0 })).toEqual({
      kind: 'normal',
      msg: normal,
    });
    expect(judgeStop({ current: null, late: null, caught: none, now: 0 }).kind).toBe('nothing');
  });
});

describe('starsFor', () => {
  it('gives 3 stars for almost everything, 2 for half, 1 below that', () => {
    expect(starsFor(13, 13, 0)).toBe(3);
    expect(starsFor(7, 13, 0)).toBe(2);
    expect(starsFor(6, 13, 0)).toBe(1);
  });

  it('takes off a little for stops on normal messages, never more than 0.25', () => {
    expect(starsFor(13, 13, 6)).toBe(2);
    expect(starsFor(13, 13, 100)).toBe(2);
  });
});

describe('summaryByDay', () => {
  it('counts the signs caught on each screen', () => {
    const levels = input.levels;
    const first = signsOf([levels[0]])[0];
    const summary = summaryByDay(levels, new Set([first.f]));
    expect(summary[0].caught).toBe(1);
    expect(summary[0].labels).toContain(first.label);
    expect(summary.reduce((n, d) => n + d.total, 0)).toBe(signsOf(levels).length);
  });
});

describe('helpers', () => {
  it('writes the clock as HH:MM, also past midnight', () => {
    expect(clockOf(22 * 60 + 10)).toBe('22:10');
    expect(clockOf(24 * 60 + 5)).toBe('00:05');
  });

  it('gives a name the same color every time', () => {
    expect(colorOf('Star_Gamer12')).toBe(colorOf('Star_Gamer12'));
  });
});
