import { afterEach, expect, test, vi } from 'vitest';
import { createSounds } from './sounds.ts';

/* A small fake of Web Audio: what the sounds ask it for */
function fakeAudio() {
  const started: number[] = [];
  class FakeAudioContext {
    currentTime = 0;
    destination = {};
    createOscillator() {
      const oscillator = {
        type: '',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: () => ({ connect: vi.fn() }),
        start: () => {
          started.push(1);
        },
        stop: vi.fn(),
      };
      return oscillator;
    }
    createGain() {
      return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() } };
    }
  }
  vi.stubGlobal('AudioContext', FakeAudioContext);
  return started;
}

afterEach(() => {
  vi.useRealTimers();
});

test('a sound plays, and a muted one does not', () => {
  const started = fakeAudio();
  const sounds = createSounds();
  sounds.tone(440, 0.2);
  sounds.setMuted(true);
  sounds.chirp(440, 0.2);
  expect(started).toHaveLength(1);
});

test('a melody plays its notes one after another', () => {
  vi.useFakeTimers();
  const played: number[] = [];
  createSounds().melody([1, 2, 3], 90, (frequency) => played.push(frequency));
  vi.advanceTimersByTime(90);
  expect(played).toEqual([1, 2]);
  vi.advanceTimersByTime(90);
  expect(played).toEqual([1, 2, 3]);
});

test('without audio in the browser the page goes on in silence', () => {
  vi.stubGlobal('AudioContext', undefined);
  expect(() => {
    createSounds().tone(440, 0.2);
  }).not.toThrow();
});
