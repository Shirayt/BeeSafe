import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useTyping } from './use-typing.ts';

const LINE = 'היי, אני QueenB! בואו נצא לדרך.';

const motion = (reduce: boolean) => {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce') }));
};

beforeEach(() => {
  vi.useFakeTimers();
  motion(false);
});
afterEach(() => {
  vi.useRealTimers();
});

test('the line comes word by word; the rest is there all along, unseen, so the whole line keeps its place', () => {
  const { result } = renderHook(() => useTyping(LINE));
  expect(result.current.typed).toBe('');
  expect(result.current.typed + result.current.rest).toBe(LINE);
  act(() => {
    vi.advanceTimersByTime(80);
  });
  expect(result.current.typed).toBe('היי, ');
  expect(result.current.typed + result.current.rest).toBe(LINE);
  /* One word at a time: each next word is timed after the last one shows */
  for (let word = 0; word < 10; word++)
    act(() => {
      vi.advanceTimersByTime(80);
    });
  expect(result.current).toMatchObject({ typed: LINE, rest: '', done: true });
});

test('a press shows the whole line at once, and a new line starts again', () => {
  const { result, rerender } = renderHook(({ text }) => useTyping(text), { initialProps: { text: LINE } });
  act(() => {
    result.current.finish();
  });
  expect(result.current).toMatchObject({ typed: LINE, done: true });
  rerender({ text: 'שורה חדשה' });
  expect(result.current).toMatchObject({ typed: '', rest: 'שורה חדשה', done: false });
});

test('with less motion asked for, the whole line shows at once', () => {
  motion(true);
  const { result } = renderHook(() => useTyping(LINE));
  expect(result.current).toMatchObject({ typed: LINE, rest: '', done: true });
});
