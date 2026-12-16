import type { StoredUnit, Unit } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { createUnit } from '../../../content/he/create-unit.ts';
import {
  dateInputValue,
  defaultDueDate,
  draftFrom,
  parseDueDate,
  problemsByPath,
  readyTopics,
  recommendedCount,
  textAt,
  unitIdForTopic,
  withFlagToggled,
  withText,
} from './create-unit.ts';

const { topics } = createUnit;

/* Only what these rules read; the cast says so */
const unitWith = (fields: Record<string, unknown>): Unit => fields as unknown as Unit;

describe('the topic', () => {
  test.each([
    ['בריונות ברשת', 'bully'],
    ['חרם בקבוצה של הכיתה', 'bully'],
    ['שמירה על פרטיות ומיקום', 'share'],
    ['פילטרים ולייקים', 'feed'],
  ])('"%s" leads to the ready-made unit "%s"', (topic, unitId) => {
    expect(unitIdForTopic(topic, topics)).toBe(unitId);
  });

  test('a topic with no ready-made unit leads to none', () => {
    expect(unitIdForTopic('הונאות וקישורים חשודים', topics)).toBeNull();
    expect(unitIdForTopic('נושא שאין לו מילים', topics)).toBeNull();
  });

  test('only the topics with a ready-made unit are suggested without AI', () => {
    expect(readyTopics(topics).map(({ label }) => label)).toEqual([
      'בריונות ברשת',
      'שיתוף תמונות',
      'דימוי עצמי ופילטרים',
    ]);
  });
});

describe('the teacher’s copy of a ready-made unit', () => {
  const sample = {
    id: 'bully',
    n: 2,
    demo: true,
    templateVersion: 3,
    lang: 'he',
    title: 'מילים שפוגעות',
    s1: { case: 'תיק' },
  } as unknown as StoredUnit;

  test('has no field the site fills, and is a copy, not the sample itself', () => {
    const copy = draftFrom(sample);
    expect(copy).toEqual({ templateVersion: 3, lang: 'he', title: 'מילים שפוגעות', s1: { case: 'תיק' } });
    expect(copy?.s1).not.toBe((sample as unknown as Unit).s1);
  });

  test('a unit with pages of its own has no template content to copy', () => {
    expect(draftFrom({ ...sample, rich: true })).toBeNull();
  });
});

describe('editing a text by its path', () => {
  const unit = unitWith({
    title: 'שם',
    s2: { messages: [{ from: 'א', text: 'שלום', flag: false, why: 'כי' }] },
    s5: { skills: ['א', 'ב'] },
  });

  test('reads a text, and an empty one when there is none', () => {
    expect(textAt(unit, 's2.messages.0.text')).toBe('שלום');
    expect(textAt(unit, 's5.skills.1')).toBe('ב');
    expect(textAt(unit, 's2.messages.7.text')).toBe('');
    expect(textAt(unit, 's2.messages.0.flag')).toBe('');
  });

  test('sets a text in a copy and leaves the unit as it was', () => {
    const changed = withText(unit, 's2.messages.0.text', 'היי');
    expect(textAt(changed, 's2.messages.0.text')).toBe('היי');
    expect(textAt(unit, 's2.messages.0.text')).toBe('שלום');
  });

  test('an emptied field is removed, so it is reported as missing', () => {
    expect(withText(unit, 's2.messages.0.why', '')).toEqual(
      unitWith({
        title: 'שם',
        s2: { messages: [{ from: 'א', text: 'שלום', flag: false }] },
        s5: { skills: ['א', 'ב'] },
      }),
    );
  });

  test('an emptied item of a list stays, empty', () => {
    expect(textAt(withText(unit, 's5.skills.0', ''), 's5.skills.0')).toBe('');
    expect((withText(unit, 's5.skills.0', '').s5 as unknown as { skills: string[] }).skills).toHaveLength(2);
  });

  test('turns a message into a red flag and back', () => {
    const flagged = withFlagToggled(unit, 's2.messages.0');
    expect(flagged.s2.messages[0]?.flag).toBe(true);
    expect(withFlagToggled(flagged, 's2.messages.0').s2.messages[0]?.flag).toBe(false);
    expect(unit.s2.messages[0]?.flag).toBe(false);
  });
});

describe('dates', () => {
  test('the date field takes the date in the teacher’s own day', () => {
    expect(dateInputValue(new Date(2026, 11, 5, 23, 30))).toBe('2026-12-05');
  });

  test('the default due date is two weeks away, also across a month and a year', () => {
    expect(defaultDueDate(new Date(2026, 11, 20))).toBe('2027-01-03');
    expect(defaultDueDate(new Date(2026, 1, 20))).toBe('2026-03-06');
  });

  test('a cleared or broken field is no date', () => {
    expect(parseDueDate('')).toBeNull();
    expect(parseDueDate('2026-13-45')).toBeNull();
    expect(parseDueDate('2026-12-24')?.toISOString()).toBe('2026-12-24T00:00:00.000Z');
  });
});

test('the template says how many clues to write', () => {
  expect(recommendedCount('s1.clues')).toBeGreaterThan(0);
  expect(recommendedCount('no.such.field')).toBe(0);
});

test('the first problem of a field says what is wrong with it', () => {
  const byPath = problemsByPath([
    { path: 'title', code: 'missing-text', params: {} },
    { path: 'title', code: 'too-long', params: { max: 5, length: 9 } },
    { path: 'summary', code: 'missing-text', params: {} },
  ]);
  expect([...byPath.keys()]).toEqual(['title', 'summary']);
  expect(byPath.get('title')?.code).toBe('missing-text');
});
