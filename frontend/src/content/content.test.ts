import { STAGE_COUNT } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { PSEUDO_LANG } from '../i18n/languages.ts';
import { pseudoLocalize } from '../i18n/pseudo.ts';
import { contentFor } from './content.ts';
import { queenb } from './he/queenb.ts';
import { stages } from './he/stages.ts';

test('a section in Hebrew is the Hebrew one', () => {
  expect(contentFor('stages', 'he')).toEqual({ lang: 'he', data: stages });
});

test('a language without the section gets it whole in Hebrew, and says so', () => {
  expect(contentFor('stages', 'fr')).toEqual({ lang: 'he', data: stages });
});

test('in the test language the Hebrew content is made pseudo', () => {
  expect(contentFor('stages', PSEUDO_LANG)).toEqual({ lang: PSEUDO_LANG, data: pseudoLocalize(stages) });
});

test('there is a text for every stage', () => {
  expect(stages).toHaveLength(STAGE_COUNT);
});

test('QueenB has a line on the map for every stage', () => {
  expect(queenb.mapLines).toHaveLength(STAGE_COUNT);
  for (const line of queenb.mapLines) expect(line.trim()).not.toBe('');
});
