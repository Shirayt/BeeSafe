// Step 8 of docs/phone-catalog.md: bully, share and feed as whole version 5 units, in Hebrew and Arabic
// (backend/content/<language>/v5-units/<unit ID>.json). The site still plays their version 4 units until the cutover,
// so these files are not served; this is what says they are ready to be.
import { readFileSync } from 'node:fs';
import { adviceV5, parseUnitV5, translationProblemsV5, type UnitV5 } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';

const IDS = ['bully', 'share', 'feed'] as const;
const CONTENT = new URL('../../content/', import.meta.url);
const read = (path: string): unknown => JSON.parse(readFileSync(new URL(path, CONTENT), 'utf8'));
const unitOf = (lang: 'he' | 'ar', id: string): UnitV5 => {
  const parsed = parseUnitV5(read(`${lang}/v5-units/${id}.json`));
  if (!parsed.ok) throw new Error(`${lang}/${id}: ${JSON.stringify(parsed.problems)}`);
  return parsed.unit;
};
/** What of a version 4 unit this compares */
interface OldUnit {
  id: string;
  n: number;
  title: string;
  summary: string;
  skills: string[];
  s2: { messages: unknown[] };
  s3: { warnings: unknown[] };
  s4: { friend: string; helpful: unknown[]; harmful: unknown[] };
}
const LEGACY = new URL('../../legacy/data/', import.meta.url);
const oldUnits = (lang: 'he' | 'ar') =>
  JSON.parse(readFileSync(new URL(`${lang}/units.json`, LEGACY), 'utf8')) as OldUnit[];

describe.each(IDS)('%s as a version 5 unit', (id) => {
  const he = unitOf('he', id);
  const ar = unitOf('ar', id);

  test.each([
    ['he', he],
    ['ar', ar],
  ] as const)('in %s it is valid, and the case needs nothing the case could do better', (_lang, unit) => {
    expect(adviceV5(unit)).toEqual([]);
    expect(unit.s1.connections.length).toBeGreaterThanOrEqual(4);
    expect(unit.s1.connections.length).toBeLessThanOrEqual(6);
  });

  test('the Arabic unit is a faithful translation of the Hebrew one', () => {
    expect(translationProblemsV5(he, ar)).toEqual([]);
  });

  test.each([
    ['he', he],
    ['ar', ar],
  ] as const)(
    'in %s it keeps what the version 4 unit has (the title, skills, messages, warnings and actions)',
    (lang, unit) => {
      const old = oldUnits(lang).find((each) => each.id === id);
      expect(old).toBeDefined();
      expect(unit).toMatchObject({
        id,
        n: old?.n,
        title: old?.title,
        summary: old?.summary,
        skills: old?.skills,
      });
      expect(unit.s2.messages).toEqual(old?.s2.messages);
      expect(unit.s3.warnings.map(({ id: _id, ...rest }) => rest)).toEqual(old?.s3.warnings);
      expect(unit.s4.helpful).toEqual(old?.s4.helpful);
      expect(unit.s4.harmful).toEqual(old?.s4.harmful);
      expect(unit.s4.friend).toBe(old?.s4.friend);
    },
  );

  test('every stage has QueenB lines of its own (stage 3 has hints only)', () => {
    for (const unit of [he, ar]) {
      for (const stage of [unit.s1, unit.s2, unit.s4]) {
        expect(stage.opening).toBeTruthy();
        expect(stage.hints?.length).toBeGreaterThanOrEqual(2);
      }
      expect(unit.s3.hints?.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('uses no field of a rich unit and no special page: it is plain data', () => {
    for (const unit of [he, ar]) {
      expect(unit).not.toHaveProperty('rich');
      expect(unit.templateVersion).toBe(5);
    }
  });
});
