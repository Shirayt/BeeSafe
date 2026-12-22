// The drafts the mock provider writes for one unfamiliar topic, kept as files so the frontend's tests can play them through the
// four game builders without importing server code. This test fails when the mock changes: run it with UPDATE_GENERATED=1 and then prettier --write on the files.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { measureDraft } from '../../src/generation/evaluation.ts';
import { mockUnit } from '../../src/generation/mock-provider.ts';

const TOPICS = {
  he: 'מסעדת רובוטים בחלל',
  ar: 'مطعم الروبوتات في الفضاء',
  en: 'A robot restaurant in space',
} as const;
const file = (lang: string) => new URL(`../fixtures/generated/${lang}.json`, import.meta.url);

test.each(['he', 'ar', 'en'] as const)('the saved %s draft is what the mock writes now', (lang) => {
  const draft = mockUnit({ topic: TOPICS[lang], ageGroup: '13-15', lang });
  if (process.env.UPDATE_GENERATED) writeFileSync(file(lang), `${JSON.stringify(draft, null, 2)}\n`);
  expect(JSON.parse(readFileSync(file(lang), 'utf8'))).toEqual(draft);
});

/* The prompt asks stage 3 to write to the phone owner without a gendered form; the mock follows its own prompt */
const GENDERED_TO_OWNER = {
  he: /(?<!\p{L})(?:שלם|שלמי|שלח|שלחי|שואל|שואלת|שולח|שולחת)(?!\p{L})/u,
  ar: /(?<!\p{L})(?:ادفع|ادفعي|أرسل|أرسلي)(?!\p{L})/u,
} as const;

test.each(['he', 'ar'] as const)(
  'the %s mock writes stage 3 to every student, without a gendered form',
  (lang) => {
    const { s3 } = mockUnit({ topic: TOPICS[lang], ageGroup: '13-15', lang });
    const texts = s3.warnings.flatMap(({ text, why, reply }) => [text, why, reply]);
    for (const text of texts) expect(text).not.toMatch(GENDERED_TO_OWNER[lang]);
  },
);

test.each(['he', 'ar', 'en'] as const)('the %s mock names its main friend in stages 1, 2 and 3', (lang) => {
  const request = { topic: TOPICS[lang], ageGroup: '13-15', lang } as const;
  expect(measureDraft(mockUnit(request), request).friendInStages).toBe(1);
});
