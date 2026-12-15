import { describe, expect, it } from 'vitest';
import { stage3Content } from '../legacy';
import { LATE_MS, clockOf, colorOf, isSign, judgeStop, signsOf, starsFor, summaryByDay } from './engine';
import type { Message, WarningSign } from './types';

const sign: WarningSign = { t: 'איפה את?', f: 'location', label: 'מיקום', why: 'כי', me: 'לא' };
const normal: Message = { t: 'היי' };
const none = new Set<string>();

describe('the content from js/content/he/stage-3.js', () => {
  it('has three screens, in the order the game plays them', () => {
    expect(stage3Content.levels.map((l) => l.type)).toEqual(['dm', 'group', 'notify']);
  });

  it('gives every warning sign a unique id, a name, an explanation and an answer', () => {
    const signs = signsOf(stage3Content.levels);
    expect(signs.length).toBeGreaterThan(0);
    expect(new Set(signs.map((s) => s.f)).size).toBe(signs.length);
    const flagged = stage3Content.levels.flatMap((l) => l.msgs.filter((m) => m.f));
    expect(flagged.every(isSign)).toBe(true);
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
    const levels = stage3Content.levels;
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
