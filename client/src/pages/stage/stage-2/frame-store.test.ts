import { expect, test, vi } from 'vitest';
import { FrameStore } from './frame-store.ts';

test('tells its readers only when the value changes', () => {
  const store = new FrameStore({ hearts: 3 });
  const reader = vi.fn();
  const stop = store.subscribe(reader);
  store.set({ hearts: 3 });
  expect(reader).not.toHaveBeenCalled();
  store.set({ hearts: 2 });
  expect(reader).toHaveBeenCalledOnce();
  expect(store.get()).toEqual({ hearts: 2 });
  stop();
  store.set({ hearts: 1 });
  expect(reader).toHaveBeenCalledOnce();
});
