import { expect, test } from 'vitest';
import { parseRichUnit, parseUnit } from '../../src/unit/parse-unit.ts';
import { removeAt } from '../fixtures/edit.ts';
import { bully } from '../fixtures/legacy-site.ts';
import { bullyInVersion1 } from '../fixtures/old-units.ts';

test('a valid unit comes back as it is', () => {
  expect(parseUnit(bully())).toEqual({ ok: true, unit: bully() });
});

test('a unit from an old template comes back upgraded', () => {
  expect(parseUnit(bullyInVersion1())).toEqual({ ok: true, unit: bully() });
});

test('a broken unit comes back with its problems', () => {
  const unit = bully();
  removeAt(unit, 'title');
  expect(parseUnit(unit)).toEqual({
    ok: false,
    problems: [{ path: 'title', code: 'missing-text', params: {} }],
  });
  expect(parseUnit(null)).toEqual({ ok: false, problems: [{ path: '', code: 'missing-unit', params: {} }] });
});

test('a rich unit may leave out stage parts, and nothing else', () => {
  const { s1: _s1, s2: _s2, s3: _s3, s5: _s5, ...rich } = { ...bully(), rich: true as const };
  expect(parseRichUnit(rich)).toEqual({ ok: true, unit: rich });
  expect(parseUnit(rich).ok).toBe(false);
  const { title: _title, ...noTitle } = rich;
  expect(parseRichUnit(noTitle)).toEqual({
    ok: false,
    problems: [{ path: 'title', code: 'missing-text', params: {} }],
  });
  const { rich: _rich, ...notRich } = rich;
  expect(parseRichUnit(notRich).ok).toBe(false);
});
