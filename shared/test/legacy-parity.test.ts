// Until the old site is gone (phase 8 of docs/fullstack-plan.md), the unit template is written twice: in
// shared/src/unit and in legacy/js/shared. These tests fail when the two differ, so a change made in one place
// and not in the other is found. Deleted with legacy/.
import { describe, expect, test } from 'vitest';
import type { SchemaNode } from '../src/json-schema/schema-node.ts';
import { LIMITS } from '../src/unit/limits.ts';
import { problems, type UnitProblem } from '../src/unit/problems.ts';
import { SCREENS, unitSchema, VERSION } from '../src/unit/schema.ts';
import { upgrade, withoutUnknownFields } from '../src/unit/upgrade.ts';
import { BROKEN_UNITS } from './fixtures/broken-units.ts';
import { setAt } from './fixtures/edit.ts';
import { legacy } from './fixtures/legacy-site.ts';
import { bully, readyUnits } from './fixtures/ready-units.ts';
import { bullyInVersion1 } from './fixtures/old-units.ts';

const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/* The old site names a group of messages in Hebrew (its contains titles and its problem params); the new code
   names it by MATCHING_GROUPS, and the client translates it. The Hebrew is unitProblems.matching.<group> */
const legacyGroupName = (group: string): string => legacy.I18n.t(`unitProblems.matching.${group}`);

function withHebrewGroupNames(schema: SchemaNode): SchemaNode {
  return JSON.parse(JSON.stringify(schema), (key, value: unknown) =>
    key === 'title' && (value === 'redFlags' || value === 'safeMessages') ? legacyGroupName(value) : value,
  ) as SchemaNode;
}

/* The old problems, in the new shape: no message, and the group by its name */
const legacyProblems = (unit: unknown): UnitProblem[] =>
  plain(legacy.SQU.problems(unit)).map(({ path, code, params }) => {
    const what = Object.entries({ redFlags: 'redFlags', safeMessages: 'safeMessages' }).find(
      ([group]) => legacyGroupName(group) === params.what,
    )?.[1];
    return { path, code, params: what ? { ...params, what } : params } as UnitProblem;
  });

test('the schema is the same', () => {
  expect(legacy.UnitTemplate.VERSION).toBe(VERSION);
  expect(plain(legacy.UnitTemplate.schema)).toEqual(withHebrewGroupNames(unitSchema));
});

test('LIMITS and SCREENS are the same', () => {
  expect(plain(legacy.SQU.LIMITS)).toEqual(LIMITS);
  expect(plain(legacy.SQU.SCREENS)).toEqual(SCREENS);
});

describe('problems finds the same problems, in the same order', () => {
  test('in the ready units', () => {
    for (const unit of readyUnits) expect(problems(unit), unit.id).toEqual(legacyProblems(unit));
  });

  test.each(BROKEN_UNITS)('$name', ({ break: breakUnit }) => {
    const unit = bully();
    breakUnit(unit);
    expect(problems(unit)).toEqual(legacyProblems(unit));
  });

  test('in a unit broken in every way at once', () => {
    const unit = bully();
    for (const { break: breakUnit } of BROKEN_UNITS) breakUnit(unit);
    expect(problems(unit)).toEqual(legacyProblems(unit));
  });

  test('in something that is not a unit', () => {
    for (const notAUnit of [null, 'x', 3, []]) expect(problems(notAUnit)).toEqual(legacyProblems(notAUnit));
  });
});

test('upgrade gives the same unit', () => {
  const versions = [bullyInVersion1(), { ...bully(), templateVersion: 2, lang: undefined }, bully()];
  for (const unit of versions) expect(upgrade(plain(unit))).toEqual(plain(legacy.SQU.upgrade(plain(unit))));
});

test('withoutUnknownFields keeps the same fields', () => {
  const unit = bully();
  setAt(unit, 's3.chatname', 'x');
  setAt(unit, 's2.messages.0.emoji', '🙂');
  setAt(unit, 'extra', 1);
  expect(withoutUnknownFields(unit)).toEqual(plain(legacy.SQU.withoutUnknownFields(unit)));
});
