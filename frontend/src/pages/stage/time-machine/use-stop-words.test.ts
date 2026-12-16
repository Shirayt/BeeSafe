import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { saidStopWord, useStopWords } from './use-stop-words.ts';

const WORDS = ['עצור', 'stop'];

test('a stop word is found anywhere in what was said, in any case', () => {
  expect(saidStopWord('בבקשה עצור כבר', WORDS)).toBe(true);
  expect(saidStopWord('STOP it', WORDS)).toBe(true);
  expect(saidStopWord('שלום', WORDS)).toBe(false);
  expect(saidStopWord('', WORDS)).toBe(false);
});

/** A speech recognition that does what the test tells it */
class FakeRecognition {
  static last: FakeRecognition | null = null;
  static count = 0;
  lang = '';
  continuous = false;
  interimResults = false;
  onresult: ((event: { resultIndex: number; results: [[{ transcript: string }]] }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  onstart: (() => void) | null = null;
  stopped = false;
  constructor() {
    FakeRecognition.last = this;
    FakeRecognition.count++;
  }
  start() {
    this.onstart?.();
  }
  stop() {
    this.stopped = true;
  }
  hear(transcript: string) {
    this.onresult?.({ resultIndex: 0, results: [[{ transcript }]] });
  }
}

beforeEach(() => {
  FakeRecognition.last = null;
  FakeRecognition.count = 0;
  Object.assign(window, { SpeechRecognition: FakeRecognition });
});
afterEach(() => {
  Reflect.deleteProperty(window, 'SpeechRecognition');
});

test('with no speech recognition in the browser, it says so and does nothing', () => {
  Reflect.deleteProperty(window, 'SpeechRecognition');
  const { result } = renderHook(() => useStopWords('he-IL', WORDS, vi.fn()));
  expect(result.current.supported).toBe(false);
  act(() => {
    result.current.start();
  });
  expect(result.current.status).toBe('off');
});

test('it listens in the language asked for, and calls onStop for each stop word heard', () => {
  const onStop = vi.fn();
  const { result } = renderHook(() => useStopWords('he-IL', WORDS, onStop));
  act(() => {
    result.current.start();
  });
  expect(result.current.status).toBe('listening');
  expect(FakeRecognition.last?.lang).toBe('he-IL');
  act(() => {
    FakeRecognition.last?.hear('שלום');
    FakeRecognition.last?.hear('עצור');
  });
  expect(onStop).toHaveBeenCalledTimes(1);
});

test('after a silence the browser ends the session, and a new one starts while it is wanted', () => {
  const { result } = renderHook(() => useStopWords('he-IL', WORDS, vi.fn()));
  act(() => {
    result.current.start();
  });
  act(() => {
    FakeRecognition.last?.onend?.();
  });
  expect(FakeRecognition.count).toBe(2);
  act(() => {
    result.current.stop();
  });
  expect(result.current.status).toBe('off');
  expect(FakeRecognition.last?.stopped).toBe(true);
  act(() => {
    FakeRecognition.last?.onend?.();
  });
  expect(FakeRecognition.count).toBe(2);
});

test('a refused microphone is explained, and it does not start again', () => {
  const { result } = renderHook(() => useStopWords('he-IL', WORDS, vi.fn()));
  act(() => {
    result.current.start();
  });
  act(() => {
    FakeRecognition.last?.onerror?.({ error: 'not-allowed' });
    FakeRecognition.last?.onend?.();
  });
  expect(result.current.errorKey).toBe('notAllowed');
  expect(result.current.status).toBe('off');
  expect(FakeRecognition.count).toBe(1);
});

test('a silence is not an error', () => {
  const { result } = renderHook(() => useStopWords('he-IL', WORDS, vi.fn()));
  act(() => {
    result.current.start();
    FakeRecognition.last?.onerror?.({ error: 'no-speech' });
  });
  expect(result.current.errorKey).toBeNull();
});

test('the microphone goes off when the tab is hidden', () => {
  const { result } = renderHook(() => useStopWords('he-IL', WORDS, vi.fn()));
  act(() => {
    result.current.start();
  });
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  Reflect.deleteProperty(document, 'hidden');
  expect(result.current.status).toBe('off');
  expect(result.current.errorKey).toBe('tabHidden');
});
