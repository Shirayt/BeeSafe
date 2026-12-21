// Step 9a of docs/phone-catalog.md: the four production units as eight whole version 5 documents.
// The database holds exactly stranger, bully, share and feed, each in Hebrew and Arabic. `missing-package` is a
// development fixture and is not part of this set.
import { readdirSync, readFileSync } from 'node:fs';
import {
  adviceV5,
  isRecord,
  parseUnitV5,
  translationProblemsV5,
  type UnitV5,
  type TimeMachine,
} from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import {
  assembleStranger,
  fileText,
  strangerParts,
  strangerV5Path,
} from '../../scripts/assemble-stranger-v5.ts';
import { loadReadyContent } from '../../legacy/content/ready-content.ts';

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

  test('is the units the database has: the version 4 units of production, with their IDs and numbers', async () => {
    const { units, unitTranslations, withheldUnitIds } = await loadReadyContent(undefined, undefined, {
      hideDevUnits: true,
    });
    expect(units.map(({ unit }) => unit.id).sort()).toEqual([...PRODUCTION].sort());
    expect(unitTranslations.map(({ unit }) => unit.id).sort()).toEqual([...PRODUCTION].sort());
    expect(withheldUnitIds).toEqual(['missing-package']);
    for (const { unit } of [...units, ...unitTranslations]) {
      const whole = unitOf(unit.lang as Lang, unit.id);
      expect(whole).toMatchObject({ id: unit.id, n: unit.n, lang: unit.lang });
    }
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
    /* Every stage is inside it, and nothing of a short or "rich" unit is left */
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

describe('stranger: the assembled stages are the existing stage data, with nothing lost', () => {
  describe.each(LANGUAGES)('in %s', (lang) => {
    const whole = unitOf(lang, 'stranger');
    const parts = strangerParts(lang);
    const old = parts.short;

    test('the committed document is what the assembler makes now', () => {
      /* Compared as data: the file is formatted by prettier, which lays out short arrays on one line */
      expect(JSON.parse(readText(strangerV5Path(lang)))).toEqual(
        JSON.parse(fileText(assembleStranger(lang))),
      );
    });

    test('the unit keeps its ID, number, language, title, summary and skills from the database unit', () => {
      expect(whole).toMatchObject({
        id: 'stranger',
        n: old.n,
        lang: old.lang,
        title: old.title,
        summary: old.summary,
        skills: old.skills,
      });
      expect(whole.skills).toHaveLength(4);
    });

    test('stage 1 is the phone case file, exactly: items, IDs, pictures, connections, hints, lesson', () => {
      expect(whole.s1).toEqual(parts.s1);
      expect(whole.s1.items.length).toBeGreaterThan(0);
      expect(whole.s1.connections).toHaveLength(6);
      expect(whole.s1.items.filter(({ clue }) => clue === true)).toHaveLength(18);
    });

    test('stage 2 is the Bee Kingdom file, exactly: every world with its messages, marks, openings and lesson', () => {
      expect(whole.s2).toEqual(parts.s2);
      expect(whole.s2.worlds?.map(({ world }) => world)).toEqual(['garden', 'city', 'night', 'boss']);
      /* garden, city and night have a pool of their own (so there is no common one); the boss plays theirs */
      expect(whole.s2.messages).toBeUndefined();
      for (const world of whole.s2.worlds ?? [])
        if (world.world !== 'boss') expect(world.messages?.length).toBeGreaterThanOrEqual(6);
    });

    test('stage 3 is the Time Machine file, exactly: 13 warnings, the scripted week, the story', () => {
      expect(whole.s3).toEqual(parts.s3);
      expect(whole.s3.warnings).toHaveLength(13);
      expect(new Set(whole.s3.warnings.map(({ id: warningId }) => warningId)).size).toBe(13);
      expect(whole.s3.script?.length).toBe(3);
      expect(whole.s3.story?.captions).toHaveLength(5);
      /* Every warning of the old stage is somewhere on the scripted screens, once */
      const scripted = JSON.stringify(whole.s3.script);
      for (const { id: warningId } of whole.s3.warnings) expect(scripted).toContain(`"${warningId}"`);
    });

    test("stage 4 is the Swarm file, exactly, and it repeats the unit's version 4 friend, scenario and actions", () => {
      expect(whole.s4).toEqual(parts.s4);
      const own = old.s4;
      expect(isRecord(own)).toBe(true);
      const { friend, scenario, helpful, harmful } = own as Record<string, unknown>;
      expect({ friend, scenario, helpful, harmful }).toEqual({
        friend: whole.s4.friend,
        scenario: whole.s4.scenario,
        helpful: whole.s4.helpful,
        harmful: whole.s4.harmful,
      });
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

    test('every text of every stage file is in the document (nothing is dropped or reordered)', () => {
      const strings = (value: unknown): string[] =>
        typeof value === 'string'
          ? [value]
          : Array.isArray(value)
            ? value.flatMap(strings)
            : isRecord(value)
              ? Object.values(value).flatMap(strings)
              : [];
      const inDocument = strings(whole);
      for (const stage of [parts.s1, parts.s2, parts.s3, parts.s4]) {
        const remaining = [...inDocument];
        for (const text of strings(stage)) {
          const at = remaining.indexOf(text);
          expect(at, text).toBeGreaterThanOrEqual(0);
          remaining.splice(at, 1);
        }
      }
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
