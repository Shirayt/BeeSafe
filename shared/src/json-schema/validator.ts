/**
 * JSON Schema validation with Ajv (https://ajv.js.org), set up for the unit template's schemas.
 *
 * - Draft 2020-12, and strict mode: a keyword Ajv does not know is an error when the schema is compiled, so a
 *   typo in a schema is never skipped in silence. The template's own keywords are registered here.
 * - `allErrors`: every error is reported, not only the first, so a teacher sees everything to fix at once.
 * - `verbose`: each error carries the value and the schema it is about, which problems.ts needs for its details.
 */
import Ajv2020, { type ErrorObject, type ValidateFunction } from 'ajv/dist/2020.js';
import { isRecord } from '../records.ts';
import { ANNOTATION_KEYWORDS, SUBSTRING_KEYWORD, type SchemaNode } from './schema-node.ts';

export type SchemaError = ErrorObject;

function createAjv(options: { removeAdditional: boolean }): Ajv2020 {
  const ajv = new Ajv2020({
    allErrors: true,
    verbose: true,
    strict: true,
    // An if/then such as if: { required: ['flag'], properties: { flag: { const: true } } }, then: { required:
    // ['sign'] } is about the object its parent describes: the parent gives the type and the fields. Repeating
    // them in each such subschema would add nothing, so these two parts of strict mode are off
    strictTypes: false,
    strictRequired: false,
    removeAdditional: options.removeAdditional,
  });
  ajv.addVocabulary([...ANNOTATION_KEYWORDS]);
  ajv.addKeyword({
    keyword: SUBSTRING_KEYWORD,
    type: 'object',
    schemaType: 'object',
    errors: true,
    validate: substringOf,
  });
  return ajv;
}

/* A keyword check as Ajv calls it: it returns whether data passes, and leaves its errors on itself */
interface KeywordCheck {
  (schema: Record<string, string>, data: Record<string, unknown>): boolean;
  errors?: Partial<ErrorObject>[];
}

/* x-substringOf: { words: 'text' } = the text in data.words must appear in data.text */
const substringOf: KeywordCheck = (schema, data) => {
  const failed = Object.entries(schema).filter(([property, of]) => {
    const part = data[property];
    const whole = data[of];
    return typeof part === 'string' && typeof whole === 'string' && !whole.includes(part);
  });
  substringOf.errors = failed.map(([property, of]) => ({
    keyword: SUBSTRING_KEYWORD,
    params: { property, of },
  }));
  return failed.length === 0;
};

const checker = createAjv({ removeAdditional: false });
const remover = createAjv({ removeAdditional: true });

/* Each schema is compiled once */
const compiled = new WeakMap<object, ValidateFunction>();
const removers = new WeakMap<object, ValidateFunction>();
function compile(
  cache: WeakMap<object, ValidateFunction>,
  ajv: Ajv2020,
  schema: SchemaNode,
): ValidateFunction {
  let validate = cache.get(schema);
  if (!validate) {
    validate = ajv.compile(schema);
    cache.set(schema, validate);
  }
  return validate;
}

/** Throws when the schema has a keyword or a value that Ajv's strict mode does not allow */
export function assertValidSchema(schema: SchemaNode): void {
  compile(compiled, checker, schema);
}

/** True when data fits the schema */
export const fits = (schema: SchemaNode, data: unknown): boolean => compile(compiled, checker, schema)(data);

/* Errors that only say how a test came out, not what is wrong with the data:
   - inside `contains` and `if`: an item that does not match `contains`, or data that does not match `if`, is
     not a mistake. The `contains` error itself (too few items match) is kept
   - `if` itself only says that its `then` failed, and the `then`'s own errors are in the list
   In the schema path, a field's name comes after `properties`, so a field named `if` or `contains` is not one */
const isOutcomeOnly = (error: SchemaError): boolean =>
  error.keyword === 'if' ||
  error.schemaPath
    .split('/')
    .some(
      (part, i, parts) =>
        (part === 'contains' || part === 'if') && i < parts.length - 1 && parts[i - 1] !== 'properties',
    );

/** The errors in data, by the schema; an empty list means it fits */
export function validate(schema: SchemaNode, data: unknown): SchemaError[] {
  const check = compile(compiled, checker, schema);
  return check(data) ? [] : (check.errors ?? []).filter((error) => !isOutcomeOnly(error));
}

/** A copy of data without the fields that `"additionalProperties": false` does not allow */
export function withoutAdditional<T>(schema: SchemaNode, data: T): T {
  const copy = structuredClone(data);
  if (isRecord(copy) || Array.isArray(copy)) compile(removers, remover, schema)(copy);
  return copy;
}
