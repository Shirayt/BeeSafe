/**
 * The rules of the unit creation page, with no React in them: which ready-made unit answers a topic, the copy a
 * teacher edits, and changing one text of it by its path (`s2.messages.3.text`).
 */
import { at, isRecord, unitSchema, type Unit, type UnitProblem } from '@beesafe/shared';
import type { StoredUnit } from '@beesafe/shared';
import type { UnitTopic } from '../../../content/types.ts';

/** The grades to choose from. `id` is what the page holds, `labelKey` is the button's text */
export const AGES = [
  { id: '4-6', labelKey: 'createUnit.age.grades4to6' },
  { id: '7-9', labelKey: 'createUnit.age.grades7to9' },
  { id: '10-12', labelKey: 'createUnit.age.grades10to12' },
] as const;

export type AgeId = (typeof AGES)[number]['id'];

export const DEFAULT_AGE: AgeId = '7-9';

/** How long the days to the due date start from today */
export const DEFAULT_DUE_DAYS = 14;

/** The topics that have a ready-made unit, which also work without AI */
export const readyTopics = (topics: readonly UnitTopic[]): UnitTopic[] =>
  topics.filter((topic) => topic.unitId !== undefined);

/** The ID of the ready-made unit that answers a topic the teacher wrote, by the words in it; null when none */
export const unitIdForTopic = (topic: string, topics: readonly UnitTopic[]): string | null =>
  topics.find((candidate) => candidate.words?.test(topic))?.unitId ?? null;

/**
 * The teacher's own copy of a ready-made unit, to edit and approve. Without the fields the site fills (the ID, the
 * number, the sample mark): it is a new unit, not the sample itself. A unit with pages of its own (rich) has no
 * template content to copy, so it gives none
 */
export function draftFrom(sample: StoredUnit): Unit | null {
  if ('rich' in sample && sample.rich) return null;
  const { id: _id, n: _n, demo: _demo, rich: _rich, mine: _mine, ...unit } = structuredClone(sample);
  return unit;
}

/** What the due date field holds for a date: YYYY-MM-DD, in the teacher's own time zone */
export function dateInputValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The default due date: two weeks from `today` */
export function defaultDueDate(today: Date): string {
  const due = new Date(today);
  due.setDate(due.getDate() + DEFAULT_DUE_DAYS);
  return dateInputValue(due);
}

/**
 * A date field's value as a date, or null when it is empty or not a date. The value has no time of day, which
 * `Date` reads as midnight in UTC, so it is shown in UTC too
 */
export function parseDueDate(value: string): Date | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** How many items of a list the template asks to write, for the line about the work in progress */
export const recommendedCount = (path: string): number => at(unitSchema, path)?.['x-recommended'] ?? 0;

/* ===== Editing a text by its path ===== */

const childOf = (node: unknown, key: string): unknown => {
  if (Array.isArray(node)) return node[Number(key)] as unknown;
  return isRecord(node) ? node[key] : undefined;
};

/** The text at `path` ('s2.messages.3.text'), or '' when there is none */
export function textAt(unit: Unit, path: string): string {
  const found = path.split('.').reduce<unknown>(childOf, unit);
  return typeof found === 'string' ? found : '';
}

/**
 * A copy of the unit with the text at `path` set. An empty text removes an optional field from an object, so a
 * required one is reported as missing and an optional one gets the game's general text; an empty item of a list
 * stays empty
 */
export function withText(unit: Unit, path: string, text: string): Unit {
  const copy = structuredClone(unit);
  const keys = path.split('.');
  const last = keys.pop();
  const container = keys.reduce<unknown>(childOf, copy);
  if (last === undefined) return copy;
  if (Array.isArray(container)) container[Number(last)] = text;
  else if (isRecord(container)) {
    if (text) container[last] = text;
    else Reflect.deleteProperty(container, last);
  }
  return copy;
}

/** A copy of the unit with a message of the sorting game turned into a red flag, or back into a safe message */
export function withFlagToggled(unit: Unit, path: string): Unit {
  const copy = structuredClone(unit);
  const message = path.split('.').reduce<unknown>(childOf, copy);
  if (isRecord(message)) message.flag = message.flag !== true;
  return copy;
}

/* ===== Problems, by where they are ===== */

/** The problems by the path of their field, for marking the fields. The first problem of a field says what */
export function problemsByPath(found: readonly UnitProblem[]): Map<string, UnitProblem> {
  const byPath = new Map<string, UnitProblem>();
  for (const problem of found) if (!byPath.has(problem.path)) byPath.set(problem.path, problem);
  return byPath;
}
