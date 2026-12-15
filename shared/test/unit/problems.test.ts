import { describe, expect, test } from 'vitest';
import { PROBLEM_CODES, problems, type UnitProblem } from '../../src/unit/problems.ts';
import { upgrade } from '../../src/unit/upgrade.ts';
import { BROKEN_UNITS } from '../fixtures/broken-units.ts';
import { removeAt, setAt } from '../fixtures/edit.ts';
import { bully, templateUnits } from '../fixtures/legacy-site.ts';

const findProblem = (found: UnitProblem[], path: string, code: string) =>
  found.find((problem) => problem.path === path && problem.code === code);

test('every ready unit in the template has no problems', () => {
  expect(templateUnits.length).toBeGreaterThanOrEqual(3);
  for (const unit of templateUnits) expect(problems(unit), unit.id).toEqual([]);
});

test('a unit at the length limits has no problems', () => {
  const unit = bully();
  setAt(unit, 's4.helpful.0.text', 'א'.repeat(40));
  setAt(unit, 's5.skills.0', 'א'.repeat(20));
  expect(problems(unit)).toEqual([]);
});

test('something that is not a unit is one problem: the unit is missing', () => {
  for (const notAUnit of [null, undefined, 'x', 3, []])
    expect(problems(notAUnit)).toEqual([{ path: '', code: 'missing-unit', params: {} }]);
});

describe('problems says where each mistake is, and what kind it is', () => {
  test.each(BROKEN_UNITS)('$name', ({ break: breakUnit, expected }) => {
    const unit = bully();
    breakUnit(unit);
    const [path, code, params] = expected(unit);
    const found = problems(unit);
    expect(findProblem(found, path, code), JSON.stringify(found)).toEqual({ path, code, params });
  });
});

test('every problem has a path, a known code and params, and nothing else', () => {
  const unit = bully();
  for (const { break: breakUnit } of BROKEN_UNITS) breakUnit(unit);
  const found = problems(unit);
  expect(found.length).toBeGreaterThanOrEqual(10);
  for (const problem of found) {
    expect(Object.keys(problem).sort()).toEqual(['code', 'params', 'path']);
    expect(PROBLEM_CODES).toContain(problem.code);
  }
});

test('problems come in the order a person reads the unit', () => {
  const unit = bully();
  setAt(unit, 'extra', 1);
  removeAt(unit, 's5.skills.2');
  removeAt(unit, 'title');
  setAt(unit, 's2.messages.3.flag', 'yes');
  unit.s2.messages = unit.s2.messages.slice(0, 5);
  setAt(unit, 's1.clues.1.screen', 'mail');
  expect(problems(unit).map(({ path, code }) => `${path} ${code}`)).toEqual([
    'title missing-text',
    's1.clues.1.screen not-allowed',
    's2.messages too-few',
    's2.messages.3.flag wrong-type',
    's2.messages too-few-matching',
    's5.skills.2 missing-text',
    'extra unknown-field',
  ]);
});

/* A unit saved in the browser or written by Claude can be broken in any way. upgrade must not throw, because one
   bad saved unit would break the list of all of them */
test('upgrade and problems do not throw on broken lists, and problems reports them', () => {
  const breaks: ((unit: unknown) => void)[] = [
    (u) => {
      setAt(u, 's1.clues.0', null);
    },
    (u) => {
      setAt(u, 's2.messages.0', 'טקסט');
    },
    (u) => {
      setAt(u, 's2.items', [null, 5]);
      removeAt(u, 's2.messages');
    },
    (u) => {
      setAt(u, 's3.rounds', [null]);
      removeAt(u, 's3.warnings');
    },
    (u) => {
      setAt(u, 'squad', { helpful: [null] });
      removeAt(u, 's4.helpful');
    },
    (u) => {
      setAt(u, 's4', 'x');
    },
  ];
  for (const breakUnit of breaks) {
    const unit = bully();
    /* Without a version the unit counts as version 1, so the migration runs on the broken lists */
    removeAt(unit, 'templateVersion');
    breakUnit(unit);
    expect(problems(upgrade(unit)).length, String(breakUnit)).toBeGreaterThan(0);
  }
  /* squad: null is removed by the migration, so the unit is valid again */
  const unit = bully();
  removeAt(unit, 'templateVersion');
  setAt(unit, 'squad', null);
  expect(problems(upgrade(unit))).toEqual([]);
});
