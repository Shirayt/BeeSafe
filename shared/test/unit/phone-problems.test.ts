import { expect, test } from 'vitest';
import { LIMITS } from '../../src/unit/limits.ts';
import { phoneIds } from '../../src/unit/phone-problems.ts';
import { problems, type UnitProblem } from '../../src/unit/problems.ts';
import { LINKS_TO_WIN } from '../../src/unit/schema.ts';
import { translationProblems } from '../../src/unit/translation.ts';
import { upgrade } from '../../src/unit/upgrade.ts';
import { removeAt, setAt } from '../fixtures/edit.ts';
import { bully, templateUnits } from '../fixtures/ready-units.ts';

/* Stage 1 of the demo unit "bully": clues 0 nickname, 1 photo, 2 excluded, 3 laughs, 4 threat, 5 withdrawal; three
   decoys without IDs; links 0 nickname–photo, 1 photo–laughs, 2 nickname–threat, 3 excluded–withdrawal */
const brief = (found: UnitProblem[]) => found.map(({ path, code }) => `${path} ${code}`);

test('the ready units with decoys and links have no problems', () => {
  const withLinks = templateUnits.filter((unit) => unit.s1.links);
  expect(withLinks.map(({ id }) => id)).toEqual(expect.arrayContaining(['bully', 'share']));
  for (const unit of withLinks) expect(problems(unit), unit.id).toEqual([]);
});

test('decoys and links are optional: a unit of version 4 is still valid', () => {
  const unit = bully();
  removeAt(unit, 's1.decoys');
  removeAt(unit, 's1.links');
  unit.s1.clues.forEach((_clue, i) => {
    for (const field of ['id', 'screen', 'from', 'time', 'day', 'picture'] as const)
      removeAt(unit, `s1.clues.${String(i)}.${field}`);
  });
  removeAt(unit, 's1.owner');
  removeAt(unit, 's1.groupName');
  expect(problems(unit)).toEqual([]);
});

test('an item without an ID has the ID stage 1 always gave it: c or d, and its place', () => {
  expect(phoneIds([{}, { id: 'threat' }, {}], 'c')).toEqual(['c0', 'threat', 'c2']);
  expect(phoneIds([{}, {}], 'd')).toEqual(['d0', 'd1']);
});

test.each([
  ['an ID in a shape a saved board cannot hold', 's1.clues.0.id', 'Nick name', 'bad-id'],
  ['two clues with one ID', 's1.clues.1.id', 'nickname', 'duplicate-id'],
  ['a decoy with the ID of a clue', 's1.decoys.0.id', 'threat', 'duplicate-id'],
] as const)('%s', (_name, path, value, code) => {
  const unit = bully();
  setAt(unit, path, value);
  expect(brief(problems(unit))).toContain(`${path} ${code}`);
});

test('a link must join two clues that exist, and two different ones', () => {
  const unit = bully();
  setAt(unit, 's1.links.0.b', 'd0');
  setAt(unit, 's1.links.1.b', 'photo');
  expect(brief(problems(unit))).toEqual(
    expect.arrayContaining(['s1.links.0.b unknown-clue', 's1.links.1 self-link']),
  );
});

test('a link may only join clues the game uses: the first ones, up to its limit', () => {
  const unit = bully();
  const extra = { ...unit.s1.clues[0], id: 'seventh' };
  setAt(unit, 's1.clues', [...unit.s1.clues, extra]);
  expect(unit.s1.clues.length).toBeGreaterThan(LIMITS.clues[1]);
  setAt(unit, 's1.links.0.b', 'seventh');
  expect(brief(problems(unit))).toContain('s1.links.0.b unknown-clue');
});

test('two links that join the same two clues, in either order, are one link', () => {
  const unit = bully();
  setAt(unit, 's1.links.2.a', 'photo');
  setAt(unit, 's1.links.2.b', 'nickname');
  expect(brief(problems(unit))).toEqual(['s1.clues.4 clue-not-linked', 's1.links.2 duplicate-link']);
});

test('the answer and the wrong explanations are all different, whatever their spaces and case', () => {
  const unit = bully();
  const answer = unit.s1.links?.[0]?.answer ?? '';
  setAt(unit, 's1.links.0.wrong.1', ` ${answer.toUpperCase()}  `);
  expect(brief(problems(unit))).toEqual(['s1.links.0.wrong duplicate-option']);
});

test('a link has two or three wrong explanations', () => {
  const unit = bully();
  setAt(unit, 's1.links.0.wrong', ['only one']);
  expect(brief(problems(unit))).toContain('s1.links.0.wrong too-few');
  setAt(unit, 's1.links.0.wrong', ['a', 'b', 'c', 'd']);
  expect(brief(problems(unit))).toContain('s1.links.0.wrong too-many');
});

test(`links, when given, are at least ${String(LINKS_TO_WIN)}, and every clue is in one`, () => {
  const unit = bully();
  setAt(unit, 's1.links', unit.s1.links?.slice(0, 2));
  expect(brief(problems(unit))).toEqual(
    expect.arrayContaining(['s1.links too-few', 's1.clues.2 clue-not-linked', 's1.clues.5 clue-not-linked']),
  );
});

test('the content cannot change how many links win, or the XP: stage 1 has no such fields', () => {
  const unit = bully();
  setAt(unit, 's1.linksToWin', 2);
  setAt(unit, 's1.xp', { perLink: 100 });
  expect(brief(problems(unit))).toEqual(['s1.linksToWin unknown-field', 's1.xp unknown-field']);
});

test('a clue or a decoy is in one of the places the phone has, with a picture from the catalogue', () => {
  const unit = bully();
  setAt(unit, 's1.clues.0.screen', 'mail');
  setAt(unit, 's1.decoys.0.picture', 'https://example.com/a.png');
  expect(brief(problems(unit))).toEqual(['s1.clues.0.screen not-allowed', 's1.decoys.0.picture not-allowed']);
});

test('a unit from version 4 is a unit of version 5 with nothing else changed', () => {
  const unit = { ...bully(), templateVersion: 4 };
  expect(upgrade(unit)).toEqual({ ...unit, templateVersion: 5 });
});

/* A translation of the demo unit: every text changed, the rest as it is (the IDs, a link's clues, the places and the
   pictures) */
const FIXED = new Set(['id', 'screen', 'a', 'b', 'picture']);
function translated(): Record<string, unknown> {
  const texts = new Map<string, string>();
  const walk = (value: unknown, key: string): unknown => {
    if (typeof value === 'string') {
      if (FIXED.has(key)) return value;
      if (!texts.has(value)) texts.set(value, `ar ${String(texts.size)}`);
      return texts.get(value);
    }
    if (Array.isArray(value)) return value.map((item) => walk(item, key));
    if (value && typeof value === 'object')
      return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, walk(item, name)]));
    return value;
  };
  return { ...(walk(bully(), '') as Record<string, unknown>), lang: 'ar' };
}

test('a translation of stage 1 keeps every ID, link, place and picture, so saved boards work in both', () => {
  expect(translationProblems(bully(), translated())).toEqual([]);
  for (const [path, value] of [
    ['s1.clues.0.id', 'لقب'],
    ['s1.links.0.a', 'صورة'],
    ['s1.clues.0.screen', 'chat'],
  ] as const) {
    const translation = translated();
    setAt(translation, path, value);
    expect(translationProblems(bully(), translation), path).toEqual([
      expect.objectContaining({ path, code: 'value' }),
    ]);
  }
});
