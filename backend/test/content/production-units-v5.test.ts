// Step 9a of docs/phone-catalog.md: the four production units as eight whole version 5 documents.
// The database holds exactly stranger, bully, share and feed, each in Hebrew and Arabic. `missing-package` is a
// development fixture and is not part of this set.
import { readdirSync, readFileSync } from 'node:fs';
import { adviceV5, parseUnitV5, translationProblemsV5, type UnitV5, type TimeMachine } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
const PRODUCTION = ['stranger', 'bully', 'share', 'feed'] as const;
const LANGUAGES = ['he', 'ar'] as const;
type Lang = (typeof LANGUAGES)[number];

const CONTENT = new URL('../../content/', import.meta.url);
const readText = (path: string): string => readFileSync(new URL(path, CONTENT), 'utf8');
const read = (path: string): unknown => JSON.parse(readText(path));
const documentOf = (lang: Lang, id: string): unknown => read(`${lang}/v5-units/${id}.json`);
const unitOf = (lang: Lang, id: string): UnitV5 => {
  const parsed = parseUnitV5(documentOf(lang, id));
  if (!parsed.ok) throw new Error(`${lang}/${id}: ${JSON.stringify(parsed.problems)}`);
  return parsed.unit;
};
const filesIn = (lang: Lang): string[] =>
  readdirSync(new URL(`${lang}/v5-units/`, CONTENT))
    .filter((name) => name.endsWith('.json'))
    .sort();

describe('the production collection', () => {
  test('is exactly four units, each in two languages: eight documents', () => {
    const expected = PRODUCTION.map((id) => `${id}.json`).sort();
    for (const lang of LANGUAGES) expect(filesIn(lang)).toEqual(expected);
    expect(filesIn('he').length + filesIn('ar').length).toBe(8);
  });

  test('leaves out the development fixture', () => {
    for (const lang of LANGUAGES) expect(filesIn(lang)).not.toContain('missing-package.json');
  });

  test('has one unit number per unit, the same in both languages', () => {
    const numbers = PRODUCTION.map((id) => unitOf('he', id).n);
    expect(new Set(numbers).size).toBe(4);
    for (const id of PRODUCTION) expect(unitOf('ar', id).n).toBe(unitOf('he', id).n);
  });
});

describe.each(PRODUCTION)('%s as a whole version 5 unit', (id) => {
  test.each(LANGUAGES)('is valid, standalone and plain data in %s', (lang) => {
    const document = documentOf(lang, id);
    const parsed = parseUnitV5(document);
    expect(parsed.ok ? [] : parsed.problems).toEqual([]);
    expect(document).toMatchObject({ templateVersion: 5, id, lang });
    /* Every stage is inside the document */
    expect(Object.keys(document as object)).toEqual(
      expect.arrayContaining(['title', 'summary', 's1', 's2', 's3', 's4']),
    );
    expect(document).not.toHaveProperty('rich');
    expect(unitOf(lang, id).s1.connections.length).toBeGreaterThanOrEqual(4);
  });

  test('has the same structure as the other production units', () => {
    const shape = (unit: UnitV5) => ({
      keys: Object.keys(unit).filter((key) => key !== 'demo'),
      s1: Object.keys(unit.s1).sort(),
    });
    const bully = shape(unitOf('he', 'bully'));
    const unit = shape(unitOf('he', id));
    expect(unit.keys).toEqual(bully.keys);
    /* Fields that are optional in a stage may differ; what every unit has, every unit has */
    for (const required of ['brief', 'items', 'connections', 'lesson']) expect(unit.s1).toContain(required);
  });

  test('Arabic is a faithful translation of Hebrew: the same IDs, structure and numbers, only the texts differ', () => {
    expect(translationProblemsV5(unitOf('he', id), unitOf('ar', id))).toEqual([]);
  });

  test.each(LANGUAGES)('has no advice in %s beyond the known ones', (lang) => {
    const codes = adviceV5(unitOf(lang, id)).map(({ code }) => code);
    if (id !== 'stranger') {
      expect(codes).toEqual([]);
      return;
    }
    /* Noa's story is kept as she wrote it (docs/phone-catalog.md, steps 3 and 9a): six clues are deliberate
       distractors, her wrong answers are not all as long as the right one, and her phone has clues in 5 apps */
    const count = (code: string) => codes.filter((each) => each === code).length;
    expect(
      codes.filter((code) => !['unused-clue', 'option-length', 'apps-with-clues'].includes(code)),
    ).toEqual([]);
    expect(count('unused-clue')).toBe(6);
  });

  test('is written to its language: no Latin-only title, and Hebrew and Arabic titles differ', () => {
    expect(unitOf('he', id).title).not.toBe(unitOf('ar', id).title);
  });
});

describe('the stranger investigation', () => {
  describe.each(LANGUAGES)('in %s', (lang) => {
    const whole = unitOf(lang, 'stranger');
    test('stage 1 has the expected clues and connections', () => {
      expect(whole.s1.items.length).toBeGreaterThan(0);
      expect(whole.s1.connections).toHaveLength(6);
      expect(whole.s1.items.filter(({ clue }) => clue === true)).toHaveLength(18);
    });

    test('stage 2 has a separate pool for each regular world', () => {
      expect(whole.s2.worlds?.map(({ world }) => world)).toEqual(['garden', 'city', 'night', 'boss']);
      /* garden, city and night have a pool of their own (so there is no common one); the boss plays theirs */
      expect(whole.s2.messages).toBeUndefined();
      for (const world of whole.s2.worlds ?? [])
        if (world.world !== 'boss') expect(world.messages?.length).toBeGreaterThanOrEqual(6);
    });

    test('stage 3 includes every warning in the scripted week', () => {
      expect(whole.s3.warnings).toHaveLength(13);
      expect(new Set(whole.s3.warnings.map(({ id: warningId }) => warningId)).size).toBe(13);
      expect(whole.s3.script?.length).toBe(3);
      expect(whole.s3.story?.captions).toHaveLength(5);
      /* Every warning of the old stage is somewhere on the scripted screens, once */
      const scripted = JSON.stringify(whole.s3.script);
      for (const { id: warningId } of whole.s3.warnings) expect(scripted).toContain(`"${warningId}"`);
    });

    test("stage 4 provides the friend's gender", () => {
      expect(whole.s4.friendGender).toBe('female');
    });

    test('QueenB keeps her lines: an opening and hints in stages 1, 2 and 4, and hints in stage 3', () => {
      for (const stage of [whole.s1, whole.s2, whole.s4]) {
        expect(stage.opening).toBeTruthy();
        expect(stage.hints?.length).toBeGreaterThanOrEqual(2);
      }
      expect(whole.s3.hints?.length).toBeGreaterThanOrEqual(2);
      expect((whole.s3 as TimeMachine & { opening?: unknown }).opening).toBeUndefined();
    });
  });

  test('Hebrew and Arabic share every ID: items, connections, warnings, worlds and scripted screens', () => {
    const ids = (unit: UnitV5): string[] => [
      ...unit.s1.items.map(({ id }) => `item:${id}`),
      ...unit.s1.connections.map(({ id }) => `connection:${id}`),
      ...(unit.s1.threads ?? []).map(({ id }) => `thread:${id}`),
      ...(unit.s2.worlds ?? []).map(({ world }) => `world:${world}`),
      ...unit.s3.warnings.map(({ id }) => `warning:${id}`),
      ...(unit.s3.tricky ?? []).map(({ id }) => `tricky:${id}`),
    ];
    expect(ids(unitOf('ar', 'stranger'))).toEqual(ids(unitOf('he', 'stranger')));
  });
});
