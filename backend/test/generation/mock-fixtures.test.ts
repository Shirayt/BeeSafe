// The drafts the mock provider writes for one unfamiliar topic, kept as files so the frontend's tests can play them through the
// four game builders without importing server code. This test fails when the mock changes: run it with UPDATE_GENERATED=1 and then prettier --write on the files.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { mockUnit } from '../../src/generation/mock-provider.ts';

const TOPICS = { he: 'מסעדת רובוטים בחלל', ar: 'مطعم الروبوتات في الفضاء' } as const;
const file = (lang: string) => new URL(`../fixtures/generated/${lang}.json`, import.meta.url);

test.each(['he', 'ar'] as const)('the saved %s draft is what the mock writes now', (lang) => {
  const draft = mockUnit({ topic: TOPICS[lang], ageGroup: '13-15', lang });
  if (process.env.UPDATE_GENERATED) writeFileSync(file(lang), `${JSON.stringify(draft, null, 2)}\n`);
  expect(JSON.parse(readFileSync(file(lang), 'utf8'))).toEqual(draft);
});
