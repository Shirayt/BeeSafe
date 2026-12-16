import { expect, test } from 'vitest';
import { isRecord } from '../../src/records.ts';
import { problems } from '../../src/unit/problems.ts';
import { VERSION } from '../../src/unit/schema.ts';
import { upgrade, withoutUnknownFields } from '../../src/unit/upgrade.ts';
import { removeAt, setAt } from '../fixtures/edit.ts';
import { bully } from '../fixtures/ready-units.ts';
import { bullyInVersion1 } from '../fixtures/old-units.ts';

test('a unit saved in the old template upgrades to the new one', () => {
  const upgraded = upgrade(bullyInVersion1());
  expect(upgraded).toEqual(bully());
  expect(problems(upgraded)).toEqual([]);
});

test('upgrade leaves a unit in the new template as it is, and never changes its input', () => {
  const unit = bully();
  expect(upgrade(unit)).toEqual(bully());
  expect(unit).toEqual(bully());
  const old = bullyInVersion1();
  const before = structuredClone(old);
  upgrade(old);
  expect(old).toEqual(before);
});

test('an old unit without a red-flag sign gets the general sign name', () => {
  const unit = bully();
  const { messages: oldMessages } = unit.s2;
  for (const message of oldMessages) {
    delete message.sign;
    delete message.words;
  }
  setAt(unit, 's2', { items: oldMessages });
  removeAt(unit, 'templateVersion');
  const upgraded = upgrade(unit);
  const messages = isRecord(upgraded) && isRecord(upgraded.s2) ? upgraded.s2.messages : undefined;
  expect(messages).toEqual(
    oldMessages.map(({ ...message }) => ({ ...message, ...(message.flag && { sign: 'סימן אזהרה' }) })),
  );
});

/* upgrade only renames old fields. It must not fill in what a unit in the new template is missing, or a missing
   field would pass the check */
test('upgrade does not hide a missing sign in a unit already in the new template', () => {
  const unit = bully();
  const i = unit.s2.messages.findIndex((message) => message.flag);
  removeAt(unit, `s2.messages.${String(i)}.sign`);
  removeAt(unit, 's3.warnings.0.sign');
  const found = problems(upgrade(unit));
  expect(found).toContainEqual({ path: `s2.messages.${String(i)}.sign`, code: 'missing-text', params: {} });
  expect(found).toContainEqual({ path: 's3.warnings.0.sign', code: 'missing-text', params: {} });
});

/* Units saved after the template changed on 2026-12-12 but before versions existed have no version and the new
   shape. They count as version 1, so the step to version 2 must leave a unit in the new shape as it is */
test('a unit in the new shape without a version only gets the version', () => {
  const unit = bully();
  removeAt(unit, 'templateVersion');
  expect(upgrade(unit)).toEqual(bully());
});

test('a unit from version 2 is in Hebrew, and gets lang "he"', () => {
  const unit = bully();
  removeAt(unit, 'lang');
  setAt(unit, 'templateVersion', 2);
  expect(upgrade(unit)).toEqual(bully());
});

/* A unit from a newer version of the site cannot be converted back, so it is left as it is and reported */
test('a unit from a newer template version is left as it is, and problems reports it', () => {
  const unit = { ...bully(), templateVersion: VERSION + 1, s2: { items: [] } };
  expect(upgrade(unit)).toEqual(unit);
  expect(problems(upgrade(unit))).toContainEqual({
    path: 'templateVersion',
    code: 'not-allowed',
    params: { allowed: [VERSION] },
  });
});

test('something that is not a unit is returned as it is', () => {
  for (const notAUnit of [null, 'x', 3, [1]]) expect(upgrade(notAUnit)).toEqual(notAUnit);
});

/* A unit from outside, such as Claude's: fields the template does not have are dropped, not kept */
test('withoutUnknownFields keeps only the template fields, and never changes its input', () => {
  const unit = bully();
  setAt(unit, 's3.chatname', 'x');
  setAt(unit, 's2.messages.0.emoji', '🙂');
  setAt(unit, 's3.story', { plea: 'x', mood: 'x' });
  setAt(unit, 'extra', 1);
  const before = structuredClone(unit);
  const cleaned = withoutUnknownFields(unit);
  expect(unit).toEqual(before);
  expect(cleaned).toEqual({ ...bully(), s3: { ...bully().s3, story: { plea: 'x' } } });
  expect(problems(cleaned)).toEqual([]);
  expect(withoutUnknownFields(bully())).toEqual(bully());
});

/* Version 4 (2026-12-16) removed the memory game: its skills went up to the unit, and its pairs were dropped */
test('a unit from version 3 loses its memory game and keeps its skills, now on the unit', () => {
  const unit: Record<string, unknown> = {
    ...bully(),
    templateVersion: 3,
    s5: { pairs: [{ situation: 'מצב', response: 'תגובה' }], skills: bully().skills },
  };
  delete unit.skills;
  expect(upgrade(unit)).toEqual(bully());
});

test('the skills of the unit win over the ones in a memory game it still has', () => {
  const unit = { ...bully(), templateVersion: 3, s5: { skills: ['א', 'ב', 'ג', 'ד'] } };
  expect(upgrade(unit)).toEqual(bully());
});

test('a unit from version 3 without skills, or with a broken memory game, upgrades without throwing', () => {
  const noSkills: Record<string, unknown> = { ...bully(), templateVersion: 3, s5: { pairs: 'x' } };
  delete noSkills.skills;
  const upgraded = upgrade(noSkills);
  expect(isRecord(upgraded) && 's5' in upgraded).toBe(false);
  expect(isRecord(upgraded) && 'skills' in upgraded).toBe(false);
  expect(() => upgrade({ ...bully(), templateVersion: 3, s5: 7 })).not.toThrow();
  expect(upgrade({ ...bully(), templateVersion: 3, s5: { skills: 'x' } })).not.toHaveProperty('s5');
});
