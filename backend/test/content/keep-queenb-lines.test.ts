import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { kingdomFiles } from '../../scripts/convert-stranger-kingdom.ts';
import { fileText, STRANGER_PATHS, strangerFiles } from '../../scripts/convert-stranger-v5.ts';
import { withQueenBLines } from '../../scripts/keep-queenb-lines.ts';

test('a converter keeps the opening and hints the file already has, first, and changes nothing else', () => {
  const made = { brief: 'new', lesson: 'new' };
  const kept = withQueenBLines(made, { opening: 'פתיחה', hints: ['רמז'], brief: 'old' });
  expect(kept).toEqual({ opening: 'פתיחה', hints: ['רמז'], brief: 'new', lesson: 'new' });
  expect(Object.keys(kept)).toEqual(['opening', 'hints', 'brief', 'lesson']);
  expect(withQueenBLines(made, { hints: ['רמז'] })).toEqual({ hints: ['רמז'], ...made });
  expect(withQueenBLines(made, undefined)).toBe(made);
  expect(withQueenBLines(made, { opening: undefined })).toEqual(made);
});

test('running the phone case converter again keeps Noa’s QueenB lines in both languages', () => {
  const files = strangerFiles();
  for (const lang of ['he', 'ar'] as const) {
    const path = STRANGER_PATHS[lang];
    const written = JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8')) as {
      opening?: string;
      hints?: string[];
    };
    expect(written.opening).toBeTruthy();
    expect(written.hints?.length).toBeGreaterThan(1);
    const made = files[path] as { opening?: string; hints?: string[] };
    expect(made.opening).toBe(written.opening);
    expect(made.hints).toEqual(written.hints);
  }
});

test('running the Bee Kingdom converter again makes the files that are there, QueenB lines included', () => {
  for (const { file, value } of kingdomFiles()) {
    const written = JSON.parse(readFileSync(file, 'utf8')) as { opening?: string; hints?: string[] };
    expect(written.opening).toBeTruthy();
    expect(fileText(value)).toBe(fileText(written));
  }
});
