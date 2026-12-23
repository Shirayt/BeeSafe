import { afterEach, expect, test, vi } from 'vitest';
import { createSounds } from './sounds.ts';

/* A small fake of Web Audio: what the sounds ask it for */
function fakeAudio() {
  const started: string[] = [];
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const node = () => ({ connect: <T>(next: T) => next });
  class FakeAudioContext {
    currentTime = 0;
    sampleRate = 100;
    destination = {};
    createOscillator() {
      const oscillator = {
        ...node(),
        type: '',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        start: () => {
          started.push('tone');
        },
        stop: vi.fn(),
      };
      return oscillator;
    }
    createGain() {
      return { ...node(), gain: param() };
    }
    createBiquadFilter() {
      return { ...node(), type: '', Q: param(), frequency: param() };
    }
    createBuffer(_channels: number, length: number) {
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return { ...node(), buffer: null, start: () => started.push('noise') };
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

test('the splat is a burst of noise over a low thump, and a muted one is silent', () => {
  const started = fakeAudio();
  const sounds = createSounds();
  sounds.splat();
  expect(started.sort()).toEqual(['noise', 'tone']);
  sounds.setMuted(true);
  sounds.splat();
  expect(started).toHaveLength(2);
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
    createSounds().splat();
  }).not.toThrow();
});
