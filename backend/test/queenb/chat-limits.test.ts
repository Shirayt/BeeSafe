import { expect, test } from 'vitest';
import { AppError } from '../../src/errors/app-error.ts';
import { ChatLimits } from '../../src/queenb/chat-limits.ts';

const start = new Date('2026-12-20T10:00:00Z');
const at = (ms: number) => new Date(start.getTime() + ms);
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

function expectLimited(take: () => void) {
  expect(take).toThrow(AppError);
  try {
    take();
  } catch (error) {
    expect(error).toMatchObject({ status: 429, code: 'chat_rate_limited' });
  }
}

test('a player may send perMinute messages in a minute, and more once the minute has passed', () => {
  const limits = new ChatLimits({ perMinute: 3, perDay: 100, allPerDay: 1000 });
  for (let i = 0; i < 3; i++) limits.take('a', at(i * SECOND));
  expectLimited(() => {
    limits.take('a', at(10 * SECOND));
  });
  /* Another player has a limit of their own */
  limits.take('b', at(10 * SECOND));
  /* The first message left the window */
  limits.take('a', at(MINUTE + SECOND));
});

test('a player may send perDay messages in a day', () => {
  const limits = new ChatLimits({ perMinute: 100, perDay: 4, allPerDay: 1000 });
  for (let i = 0; i < 4; i++) limits.take('a', at(i * HOUR));
  expectLimited(() => {
    limits.take('a', at(5 * HOUR));
  });
  limits.take('a', at(24 * HOUR + 1));
});

test('all players together may send allPerDay messages in a day', () => {
  const limits = new ChatLimits({ perMinute: 100, perDay: 100, allPerDay: 3 });
  limits.take('a', at(0));
  limits.take('b', at(1));
  limits.take('c', at(2));
  expectLimited(() => {
    limits.take('d', at(3));
  });
});

test('a refused message is not counted, so waiting is enough', () => {
  const limits = new ChatLimits({ perMinute: 1, perDay: 2, allPerDay: 1000 });
  limits.take('a', at(0));
  /* Refused by the minute: it must not use up the day */
  for (let i = 1; i < 5; i++)
    expectLimited(() => {
      limits.take('a', at(i * SECOND));
    });
  limits.take('a', at(MINUTE + SECOND));
  expectLimited(() => {
    limits.take('a', at(3 * MINUTE));
  });
});
