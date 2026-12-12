// Tests for js/shared/json-schema.js, the small JSON Schema checker the unit template uses.
// Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadBrowserScripts, plain } from '../scripts/load-browser-scripts.mjs';

const { JsonSchema } = loadBrowserScripts(['js/shared/json-schema.js']);
const errorsOf = (schema, data) =>
  plain(JsonSchema.validate(schema, data)).map(({ instancePath, keyword, params }) => ({
    instancePath,
    keyword,
    params,
  }));

const person = {
  type: 'object',
  properties: {
    name: { type: 'string', pattern: '\\S', maxLength: 5 },
    role: { enum: ['a', 'b'] },
    pets: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 2 },
    adult: { type: 'boolean' },
  },
  required: ['name', 'pets'],
  additionalProperties: false,
};

test('a value that fits the schema has no errors', () => {
  assert.deepEqual(errorsOf(person, { name: 'דנה', role: 'a', pets: ['x'], adult: true }), []);
});

test('each keyword reports its error at the exact place, in JSON Pointer form', () => {
  const cases = [
    [{ pets: ['x'] }, { instancePath: '', keyword: 'required', params: { missingProperty: 'name' } }],
    [
      { name: 3, pets: ['x'] },
      { instancePath: '/name', keyword: 'type', params: { type: 'string' } },
    ],
    [
      { name: '  ', pets: ['x'] },
      { instancePath: '/name', keyword: 'pattern', params: { pattern: '\\S' } },
    ],
    [
      { name: 'אבגדה🙂', pets: ['x'] },
      { instancePath: '/name', keyword: 'maxLength', params: { limit: 5, length: 6 } },
    ],
    [
      { name: 'x', role: 'c', pets: ['x'] },
      { instancePath: '/role', keyword: 'enum', params: { allowedValues: ['a', 'b'] } },
    ],
    [
      { name: 'x', pets: [] },
      { instancePath: '/pets', keyword: 'minItems', params: { limit: 1, count: 0 } },
    ],
    [
      { name: 'x', pets: ['a', 'b', 'c'] },
      { instancePath: '/pets', keyword: 'maxItems', params: { limit: 2, count: 3 } },
    ],
    [
      { name: 'x', pets: ['a', 7] },
      { instancePath: '/pets/1', keyword: 'type', params: { type: 'string' } },
    ],
    [
      { name: 'x', pets: ['x'], adult: 'yes' },
      { instancePath: '/adult', keyword: 'type', params: { type: 'boolean' } },
    ],
    [
      { name: 'x', pets: ['x'], age: 3 },
      { instancePath: '', keyword: 'additionalProperties', params: { additionalProperty: 'age' } },
    ],
    [null, { instancePath: '', keyword: 'type', params: { type: 'object' } }],
  ];
  for (const [data, expected] of cases)
    assert.deepEqual(errorsOf(person, data), [expected], JSON.stringify(data));
});

test('a maxLength counts characters as people see them, so an emoji is one', () => {
  assert.deepEqual(errorsOf({ type: 'string', maxLength: 2 }, '🙂🙂'), []);
});

test('const, integer, contains with minContains, allOf, and if/then', () => {
  assert.deepEqual(errorsOf({ const: 2 }, 3), [
    { instancePath: '', keyword: 'const', params: { allowedValue: 2 } },
  ]);
  assert.deepEqual(errorsOf({ type: 'integer' }, 1.5), [
    { instancePath: '', keyword: 'type', params: { type: 'integer' } },
  ]);
  const flagged = { type: 'object', required: ['flag'], properties: { flag: { const: true } } };
  const list = {
    type: 'array',
    allOf: [{ contains: flagged, minContains: 2 }],
  };
  assert.deepEqual(errorsOf(list, [{ flag: true }, { flag: true }, 'x']), []);
  assert.deepEqual(errorsOf(list, [{ flag: true }, { flag: false }, null]), [
    { instancePath: '', keyword: 'contains', params: { minContains: 2, count: 1 } },
  ]);
  const message = {
    type: 'object',
    properties: { flag: { type: 'boolean' }, sign: { type: 'string' } },
    if: { required: ['flag'], properties: { flag: { const: true } } },
    then: { required: ['sign'] },
  };
  assert.deepEqual(errorsOf(message, { flag: false }), []);
  assert.deepEqual(errorsOf(message, { flag: true }), [
    { instancePath: '', keyword: 'required', params: { missingProperty: 'sign' } },
  ]);
});

test('x-substringOf: one text must appear inside another', () => {
  const message = { type: 'object', 'x-substringOf': { words: 'text' } };
  assert.deepEqual(errorsOf(message, { text: 'שלום לך', words: 'לך' }), []);
  assert.deepEqual(errorsOf(message, { text: 'שלום' }), []);
  assert.deepEqual(errorsOf(message, { text: 'שלום', words: 'ביי' }), [
    { instancePath: '', keyword: 'x-substringOf', params: { property: 'words', of: 'text' } },
  ]);
});

test('each error also gives the schema it came from, for the fuller message', () => {
  const [error] = JsonSchema.validate(person, { name: 'x', pets: ['x'], nmae: 1 });
  assert.deepEqual(Object.keys(error.parentSchema.properties), ['name', 'role', 'pets', 'adult']);
});

/* Like Ajv's strict mode: a keyword the checker does not know is a mistake in the schema, not something to skip */
test('a schema with a keyword the checker does not know is refused', () => {
  assert.throws(() => JsonSchema.validate({ type: 'string', maxlength: 3 }, 'x'), /maxlength/);
  assert.throws(
    () => JsonSchema.validate({ type: 'object', properties: { a: { minimum: 1 } } }, {}),
    /minimum/,
  );
  assert.throws(
    () => JsonSchema.validate({ type: 'object', additionalProperties: true }, {}),
    /additionalProperties/,
  );
  assert.doesNotThrow(() =>
    JsonSchema.validate(
      { title: 't', description: 'd', readOnly: true, 'x-recommended': 2, $comment: 'c' },
      1,
    ),
  );
});

test('withoutAdditional drops only the fields the schema does not allow, and never changes its input', () => {
  const data = { name: 'x', pets: ['a'], age: 3, extra: { deep: 1 } };
  const before = plain(data);
  assert.deepEqual(plain(JsonSchema.withoutAdditional(person, data)), { name: 'x', pets: ['a'] });
  assert.deepEqual(data, before);
  const nested = { type: 'array', items: person };
  assert.deepEqual(plain(JsonSchema.withoutAdditional(nested, [{ name: 'x', pets: [], age: 1 }, 'x'])), [
    { name: 'x', pets: [] },
    'x',
  ]);
});

test('fields lists every field with its path, and at finds one', () => {
  const fields = plain(JsonSchema.fields(person)).map(({ path, required }) => [path, required]);
  assert.deepEqual(fields, [
    ['name', true],
    ['role', false],
    ['pets', true],
    ['pets[]', false],
    ['adult', false],
  ]);
  assert.equal(JsonSchema.at(person, 'pets').maxItems, 2);
  assert.equal(JsonSchema.at(person, 'nothing'), undefined);
});

test('example builds an empty value of the right shape, with only the fields asked for', () => {
  assert.deepEqual(plain(JsonSchema.example(person)), { name: '', role: 'a', pets: [''], adult: true });
  assert.deepEqual(plain(JsonSchema.example(person, (schema, name) => name !== 'role')), {
    name: '',
    pets: [''],
    adult: true,
  });
});
