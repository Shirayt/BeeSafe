import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useShowCurrent } from './use-show-current.ts';

/* A path whose stage with QueenB is at `top` in the window, 150px high */
function pathWithQueenB(top: number) {
  const path = document.createElement('div');
  path.innerHTML = '<div class="row"><span class="buddy"></span></div>';
  const row = path.querySelector<HTMLElement>('.row');
  if (!row) throw new Error('Expected the row');
  row.getBoundingClientRect = () => ({ top, bottom: top + 150 }) as DOMRect;
  const scrollIntoView = vi.fn();
  row.scrollIntoView = scrollIntoView;
  document.body.append(path);
  return { ref: { current: path }, scrollIntoView };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

test('the page does not move when it opens, even with QueenB out of sight', () => {
  const { ref, scrollIntoView } = pathWithQueenB(2000);
  renderHook(() => {
    useShowCurrent(ref, false);
  });
  vi.advanceTimersByTime(3000);
  expect(scrollIntoView).not.toHaveBeenCalled();
});

test('after a stage is finished, the page follows QueenB down to the next one when it is out of sight', () => {
  const { ref, scrollIntoView } = pathWithQueenB(2000);
  renderHook(() => {
    useShowCurrent(ref, true);
  });
  vi.advanceTimersByTime(1000);
  expect(scrollIntoView).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);
  expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'nearest' }));
});

test('it stays when the next stage is already seen, or when the player has touched the page', () => {
  const seen = pathWithQueenB(100);
  renderHook(() => {
    useShowCurrent(seen.ref, true);
  });
  vi.advanceTimersByTime(1200);
  expect(seen.scrollIntoView).not.toHaveBeenCalled();

  const touched = pathWithQueenB(2000);
  renderHook(() => {
    useShowCurrent(touched.ref, true);
  });
  window.dispatchEvent(new Event('wheel'));
  vi.advanceTimersByTime(1200);
  expect(touched.scrollIntoView).not.toHaveBeenCalled();
});
