/**
 * What is missing or wrong in a unit, by the template. Each problem is `{ path, code, params }`:
 *
 * - `path`: where the field is, for example `s2.messages.3.sign`; `''` is the unit itself
 * - `code`: the kind of problem, one of PROBLEM_CODES. Code decides by it (the unit creation page, by what a
 *   teacher can fix), and the client turns it into a message in the user's language
 * - `params`: the details, for example `{ max: 40, length: 41 }`; each code has its own (ProblemParams)
 */
import { fieldAt, fields } from '../json-schema/fields.ts';
import type { SchemaNode } from '../json-schema/schema-node.ts';
import { fits, validate, type SchemaError } from '../json-schema/validator.ts';
import { isRecord } from '../records.ts';
import { closestName } from './closest-name.ts';
import { phoneProblems, type PhoneProblemParams } from './phone-problems.ts';
import { MATCHING_GROUPS, unitSchema, type MatchingGroup } from './schema.ts';

type NoParams = Record<string, never>;

export interface ProblemParams extends PhoneProblemParams {
  'missing-unit': NoParams;
  'missing-part': NoParams;
  'missing-list': NoParams;
  'missing-text': NoParams;
  'missing-value': NoParams;
  'wrong-type': { expected: 'boolean' | 'integer' };
  'too-few': { min: number; count: number };
  'too-many': { max: number; count: number };
  'too-few-matching': { min: number; count: number; what: MatchingGroup };
  'too-long': { max: number; length: number };
  'not-allowed': { allowed: (string | number | boolean)[] };
  'not-in-text': { of: string };
  /* A field the template does not have. The game does not read it, so it is most likely a misspelled name */
  'unknown-field': { suggestion?: string };
}

export type ProblemCode = keyof ProblemParams;

export type UnitProblem = {
  [Code in ProblemCode]: { path: string; code: Code; params: ProblemParams[Code] };
}[ProblemCode];

/* A record and not a list, so the compiler says when a code is added to ProblemParams and not here */
const CODES: Record<ProblemCode, true> = {
  'missing-unit': true,
  'missing-part': true,
  'missing-list': true,
  'missing-text': true,
  'missing-value': true,
  'wrong-type': true,
  'too-few': true,
  'too-many': true,
  'too-few-matching': true,
  'too-long': true,
  'not-allowed': true,
  'not-in-text': true,
  'unknown-field': true,
  'bad-id': true,
  'duplicate-id': true,
  'unknown-clue': true,
  'clue-not-linked': true,
  'self-link': true,
  'duplicate-link': true,
  'duplicate-option': true,
};
export const PROBLEM_CODES = Object.keys(CODES) as ProblemCode[];

function problem<Code extends ProblemCode>(
  path: string,
  code: Code,
  params: ProblemParams[Code],
): UnitProblem {
  return { path, code, params } as UnitProblem;
}

/* ===== Reading Ajv's errors ===== */

/* '/s2/messages/3' (a JSON Pointer, as Ajv gives it) → 's2.messages.3' (the path the client marks the field by) */
const pathOf = (pointer: string): string =>
  pointer
    .split('/')
    .slice(1)
    .map((key) => key.replace(/~1/g, '/').replace(/~0/g, '~'))
    .join('.');
const join = (path: string, key: string): string => (path ? `${path}.${key}` : key);
/* 's2.messages.3.sign' → 's2.messages[].sign', the field's path in the schema */
const fieldPathOf = (path: string): string => path.replace(/\.\d+(?=\.|$)/g, '[]');

/* A missing field, by its type in the template */
const missingCode = (schema: SchemaNode | undefined): ProblemCode => {
  const byType: Partial<Record<string, ProblemCode>> = {
    object: 'missing-part',
    array: 'missing-list',
    string: 'missing-text',
  };
  return (schema?.type && byType[schema.type]) ?? 'missing-value';
};

const parentOf = (error: SchemaError): SchemaNode => error.parentSchema ?? {};
const countOf = (data: unknown): number => (Array.isArray(data) ? data.length : 0);
/* Characters as people see them, so an emoji is one, as in the JSON Schema spec */
const lengthOf = (data: unknown): number => (typeof data === 'string' ? Array.from(data).length : 0);
const numberParam = (error: SchemaError, name: string): number => {
  const value: unknown = error.params[name];
  if (typeof value !== 'number') throw new Error(`Ajv's "${error.keyword}" error has no number "${name}"`);
  return value;
};
const isMatchingGroup = (value: unknown): value is MatchingGroup =>
  MATCHING_GROUPS.some((group) => group === value);

/* An error from the unit schema as a problem in the unit. Every keyword the template uses is handled here */
function toProblem(error: SchemaError): UnitProblem {
  const path = pathOf(error.instancePath);
  const parent = parentOf(error);
  const { params } = error;
  switch (error.keyword) {
    /* The field's type comes from the template and not from parentSchema, because a field that is required only
       sometimes (if/then) is reported from the `then` */
    case 'required': {
      const missing = join(path, String(params.missingProperty));
      return problem(missing, missingCode(fieldAt(unitSchema, fieldPathOf(missing))), {});
    }
    case 'type': {
      const expected: unknown = params.type;
      return expected === 'boolean' || expected === 'integer'
        ? problem(path, 'wrong-type', { expected })
        : problem(path, missingCode(parent), {});
    }
    /* The template uses pattern only to say "not empty" */
    case 'pattern':
      return problem(path, 'missing-text', {});
    case 'minItems':
      return problem(path, 'too-few', { min: numberParam(error, 'limit'), count: countOf(error.data) });
    case 'maxItems':
      return problem(path, 'too-many', { max: numberParam(error, 'limit'), count: countOf(error.data) });
    case 'contains': {
      const group = parent.contains?.title;
      if (!parent.contains || !isMatchingGroup(group))
        throw new Error(`The "contains" at ${path} has no title from MATCHING_GROUPS`);
      const { contains } = parent;
      const items: unknown[] = Array.isArray(error.data) ? error.data : [];
      return problem(path, 'too-few-matching', {
        min: numberParam(error, 'minContains'),
        count: items.filter((item) => fits(contains, item)).length,
        what: group,
      });
    }
    case 'maxLength':
      return problem(path, 'too-long', { max: numberParam(error, 'limit'), length: lengthOf(error.data) });
    case 'enum':
      return problem(path, 'not-allowed', { allowed: [...(parent.enum ?? [])] });
    case 'const':
      return problem(path, 'not-allowed', { allowed: parent.const === undefined ? [] : [parent.const] });
    case 'x-substringOf':
      return problem(join(path, String(params.property)), 'not-in-text', { of: String(params.of) });
    case 'additionalProperties': {
      const name = String(params.additionalProperty);
      const suggestion = closestName(name, Object.keys(parent.properties ?? {}));
      return problem(join(path, name), 'unknown-field', suggestion ? { suggestion } : {});
    }
    default:
      throw new Error(`problems.ts has no problem code for the schema keyword "${error.keyword}"`);
  }
}

/* ===== The order a person reads the unit in ===== */

/* Each field's place in the schema, so problems come in the order the fields are listed */
const FIELD_ORDER = new Map(fields(unitSchema).map((field, i) => [field.path, i]));

/* The sort key of a problem: the place of each field on the way to it, and the item number in each list.
   A field the template does not have comes after the ones it has. A problem with what a list holds (too few red
   flags) needs the items read first, so it comes after the problems of the items */
function readingKey({ path, code }: UnitProblem): number[] {
  const key: number[] = [];
  let fieldPath = '';
  for (const part of path ? path.split('.') : []) {
    if (/^\d+$/.test(part)) {
      fieldPath += '[]';
      key.push(Number(part));
    } else {
      fieldPath = join(fieldPath, part);
      key.push(FIELD_ORDER.get(fieldPath) ?? Number.MAX_SAFE_INTEGER);
    }
  }
  if (code === 'too-few-matching') key.push(Number.MAX_SAFE_INTEGER);
  return key;
}

function compareKeys(a: number[], b: number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return difference;
  }
  /* A list's own problem (too few) comes before the problems of its items */
  return a.length - b.length;
}

/**
 * What is missing or wrong in the unit, in the order a person reads it: by the template, and by the rules of stage 1
 * between its fields (phone-problems.ts). An empty list means the unit is valid.
 * Run upgrade() first on a unit that may be from an older version.
 */
export function problems(unit: unknown): UnitProblem[] {
  if (!isRecord(unit)) return [problem('', 'missing-unit', {})];
  return [...validate(unitSchema, unit).map(toProblem), ...phoneProblems(unit)]
    .map((found) => ({ found, key: readingKey(found) }))
    .sort((a, b) => compareKeys(a.key, b.key))
    .map(({ found }) => found);
}
