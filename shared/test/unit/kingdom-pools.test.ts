import { describe, expect, test } from 'vitest';
import { kingdomPools } from '../../src/unit/kingdom-pools.ts';
import { LIMITS_V5, type BeeKingdom, type SortMessage } from '../../src/unit/unit-v5.ts';
import { problemsOfBeeKingdom } from '../../src/unit/validate-v5.ts';
import { setAt } from '../fixtures/edit.ts';

const message = (n: number, flag = false, extra: Partial<SortMessage> = {}): SortMessage => ({
  from: `from ${String(n)}`,
  text: `text ${String(n)}`,
  flag,
  why: 'why',
  ...(flag && { sign: 'sign' }),
  ...extra,
});
const pool = (prefix: number, count = 8): SortMessage[] =>
  Array.from({ length: count }, (_, i) => message(prefix + i, i % 2 === 0));

const kingdom = (extra: Partial<BeeKingdom> = {}): BeeKingdom => ({ messages: pool(0), ...extra });

describe('the messages each world plays', () => {
  test('every world plays the common pool, and the boss the same one once', () => {
    const s2 = kingdom();
    const pools = kingdomPools(s2);
    expect(pools.garden).toEqual(s2.messages);
    expect(pools.city).toBe(pools.garden);
    expect(pools.night).toBe(pools.garden);
    expect(pools.boss).toEqual(s2.messages);
  });

  test('a world with its own messages plays them, and the boss plays the pools of the three worlds', () => {
    const night = pool(100);
    const s2 = kingdom({ worlds: [{ world: 'night', messages: night }] });
    const pools = kingdomPools(s2);
    expect(pools.night).toEqual(night);
    expect(pools.garden).toEqual(s2.messages);
    expect(pools.boss).toEqual([...(s2.messages ?? []), ...night]);
  });

  test('the boss plays its own messages when it has them, and an opening alone changes no pool', () => {
    const own = pool(200);
    const s2 = kingdom({
      worlds: [
        { world: 'city', opening: 'a line' },
        { world: 'boss', messages: own },
      ],
    });
    const pools = kingdomPools(s2);
    expect(pools.city).toEqual(s2.messages);
    expect(pools.boss).toEqual(own);
  });

  test('without a common pool, each of the three worlds plays its own, and the boss plays all three', () => {
    const [garden, city, night] = [pool(0), pool(100), pool(200)];
    const s2: BeeKingdom = {
      worlds: [
        { world: 'garden', messages: garden },
        { world: 'city', messages: city },
        { world: 'night', messages: night },
      ],
    };
    const pools = kingdomPools(s2);
    expect([pools.garden, pools.city, pools.night]).toEqual([garden, city, night]);
    expect(pools.boss).toEqual([...garden, ...city, ...night]);
    expect(problemsOfBeeKingdom(s2)).toEqual([]);
    /* A world left without a pool has nothing to play */
    expect(
      problemsOfBeeKingdom({ worlds: s2.worlds?.slice(0, 2) }).map(({ path, code }) => `${path} ${code}`),
    ).toEqual(['s2.messages missing-list']);
  });

  test('the game takes only the first 20 of a pool', () => {
    const pools = kingdomPools(kingdom({ messages: pool(0, 30) }));
    expect(pools.garden).toHaveLength(LIMITS_V5.messages.use);
    expect(pools.boss).toHaveLength(LIMITS_V5.messages.use);
  });
});

describe('what makes a Bee Kingdom playable', () => {
  const problems = (s2: unknown) => problemsOfBeeKingdom(s2).map(({ path, code }) => `${path} ${code}`);

  test('a common pool of enough of each kind is', () => {
    expect(problems(kingdom())).toEqual([]);
  });

  test('the basic level counts only what is left after the cut to 20 and without the grey cases', () => {
    const grey = pool(0, 8).map((each) => ({ ...each, hardOnly: true }));
    const s2 = kingdom({ messages: [...grey, ...pool(50, 6)] });
    expect(problems(s2)).toEqual([]);
    expect(problems(kingdom({ messages: [...grey.slice(0, 2), ...pool(50, 4)] }))).toContain(
      's2.messages too-few-matching',
    );
    /* A red flag after the 20th is never played */
    const late = [...Array.from({ length: 20 }, (_, i) => message(i, false)), message(90, true)];
    expect(problems(kingdom({ messages: late }))).toContain('s2.messages too-few-matching');
  });

  test('a world with its own pool is checked as well, like a pool of too few', () => {
    const weak = { messages: pool(0), worlds: [{ world: 'city', messages: [message(1), message(2)] }] };
    expect(problems(weak)).toContain('s2.worlds.0.messages too-few');
    const noFlags = kingdom({
      worlds: [{ world: 'city', messages: Array.from({ length: 6 }, (_, i) => message(i, false)) }],
    });
    expect(problems(noFlags)).toEqual(['s2.worlds.0.messages too-few-matching']);
  });

  test('marks need their words in the text, and the other fields are those of the template', () => {
    const s2 = kingdom();
    setAt(s2, 'messages.0.marks', [{ sign: 'a sign', words: 'text 0' }]);
    expect(problems(s2)).toEqual([]);
    setAt(s2, 'messages.0.marks', [{ sign: 'a sign', words: 'not there' }]);
    expect(problems(s2)).toEqual(['s2.messages.0.marks.0.words not-in-text']);
    setAt(s2, 'messages.0.marks', [{ sign: 'a sign' }]);
    expect(problems(s2)).toEqual(['s2.messages.0.marks.0.words missing-text']);
  });

  test('a world that is not one of the four, and a boss opening, are as in a unit', () => {
    expect(problems(kingdom({ worlds: [{ world: 'boss', opening: 'the cloud' }] }))).toEqual([]);
    expect(problems({ ...kingdom(), worlds: [{ world: 'moon' }] })).toEqual([
      's2.worlds.0.world not-allowed',
    ]);
  });
});
