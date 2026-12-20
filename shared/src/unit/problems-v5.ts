/**
 * What is wrong in a version 5 unit. Each problem is `{ path, code, params }`, like problems.ts for version 4:
 *
 * - `path`: where, for example `s1.items.3.threadId`; `''` is the unit itself
 * - `code`: the kind of problem, one of PROBLEM_CODES_V5. The client turns it into a message in the user's language
 * - `params`: the details, each code has its own (ProblemParamsV5)
 *
 * Its own file, with its own codes, because version 5 has problems version 4 cannot have (a reference to an item
 * that is not there, a pair that repeats). The two are merged when the site switches to version 5.
 */
import type { AppId, ItemTypeId } from './phone-catalog.ts';

type NoParams = Record<string, never>;

/** What a reference points at */
export type ReferenceTarget = 'threads' | 'notebooks' | 'items' | 'posts' | 'photos' | 'warnings' | 'tricky';

export interface ProblemParamsV5 {
  'missing-unit': NoParams;
  'missing-part': NoParams;
  'missing-list': NoParams;
  'missing-text': NoParams;
  'missing-value': NoParams;
  'wrong-type': { expected: 'object' | 'list' | 'text' | 'boolean' | 'integer' | 'number' };
  'too-few': { min: number; count: number };
  'too-many': { max: number; count: number };
  /** A list that must have exactly this many (three wrong explanations, 24 hours) */
  'wrong-count': { expected: number; count: number };
  'too-few-matching': { min: number; count: number; what: 'redFlags' | 'safeMessages' };
  'too-long': { max: number; length: number };
  'out-of-range': { min: number; max: number };
  'not-allowed': { allowed: (string | number | boolean)[] };
  /** A value written in a form it must have: an ID in English, a date as 14.03, a time as 18:05 */
  'bad-format': { expected: 'id' | 'date' | 'time' | 'color' | 'iso-date' };
  'unknown-field': { suggestion?: string };
  /** A field the catalog has, for another type of item */
  'not-for-type': { type: ItemTypeId };
  /** A field a scripted message of this kind does not have: a plain one has no `ref`, a warning takes its text from `ref` */
  'not-for-kind': { kind: 'plain' | 'warning' | 'tricky' };
  /** An item of ordinary life (a calendar event, a setting) marked as a clue: it is never collected */
  'not-collectible': { type: ItemTypeId };
  'wrong-app-type': { app: AppId; type: ItemTypeId; allowed: ItemTypeId[] };
  'unknown-picture': { suggestion?: string };
  'duplicate-id': { id: string; first: string };
  'unknown-reference': { to: ReferenceTarget; id: string };
  /** The reference points at an item of a type that cannot be there: a comment under a note */
  'wrong-reference-type': { to: ReferenceTarget; id: string; found: string };
  /** The phone has room for one of this: a second would never be shown, so a student could not find it */
  'only-one': {
    what: 'instagram-profile' | 'screen-time-report' | 'draft-in-chat' | 'own-pixo-profile';
    first: string;
  };
  'not-a-clue': { id: string };
  'same-clue': NoParams;
  /** The pair of clues is already a connection, in either order: `first` is the path of the earlier one */
  'repeated-pair': { first: string };
  /** An explanation that says the same as another of the connection: `with` is the path of the other */
  'repeated-option': { with: string };
  'not-in-text': { of: string };
  /** A warning or tricky message the scripted screens never show, so the student could never meet it */
  'not-used': { id: string };
}

export type ProblemCodeV5 = keyof ProblemParamsV5;

export type ProblemV5 = {
  [Code in ProblemCodeV5]: { path: string; code: Code; params: ProblemParamsV5[Code] };
}[ProblemCodeV5];

/* A record and not a list, so the compiler says when a code is added to ProblemParamsV5 and not here */
const CODES: Record<ProblemCodeV5, true> = {
  'missing-unit': true,
  'missing-part': true,
  'missing-list': true,
  'missing-text': true,
  'missing-value': true,
  'wrong-type': true,
  'too-few': true,
  'too-many': true,
  'wrong-count': true,
  'too-few-matching': true,
  'too-long': true,
  'out-of-range': true,
  'not-allowed': true,
  'bad-format': true,
  'unknown-field': true,
  'not-for-type': true,
  'not-for-kind': true,
  'not-collectible': true,
  'wrong-app-type': true,
  'unknown-picture': true,
  'duplicate-id': true,
  'unknown-reference': true,
  'wrong-reference-type': true,
  'only-one': true,
  'not-a-clue': true,
  'same-clue': true,
  'repeated-pair': true,
  'repeated-option': true,
  'not-in-text': true,
  'not-used': true,
};
export const PROBLEM_CODES_V5 = Object.keys(CODES) as ProblemCodeV5[];

/** Advice: something the case can do better, though it can be played as it is */
export interface AdviceV5 {
  path: string;
  code: 'apps-with-clues' | 'unused-clue' | 'option-length';
  params: Record<string, string | number | string[]>;
}
