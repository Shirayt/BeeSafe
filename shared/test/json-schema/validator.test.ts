// Tests for how Ajv is set up (validator.ts), not for Ajv itself, which is tested by its own project.
import { describe, expect, test } from 'vitest';
import type { SchemaNode } from '../../src/json-schema/schema-node.ts';
import { assertValidSchema, fits, validate, withoutAdditional } from '../../src/json-schema/validator.ts';

const person: SchemaNode = {
  type: 'object',
  properties: {
    name: { type: 'string', pattern: '\\S', maxLength: 5 },
    pets: { type: 'array', items: { type: 'string' }, minItems: 1 },
  },
  required: ['name', 'pets'],
  additionalProperties: false,
};

const errorsOf = (schema: SchemaNode, data: unknown) =>
  validate(schema, data).map(({ instancePath, keyword, params }) => ({ instancePath, keyword, params }));

describe('validate', () => {
  test('a value that fits the schema has no errors', () => {
    expect(validate(person, { name: 'Noa', pets: ['cat'] })).toEqual([]);
    expect(fits(person, { name: 'Noa', pets: ['cat'] })).toBe(true);
  });

  test('reports every error, each at its place as a JSON Pointer', () => {
    expect(errorsOf(person, { name: ' ', pets: [1], age: 3 })).toEqual(
      expect.arrayContaining([
        { instancePath: '/name', keyword: 'pattern', params: { pattern: '\\S' } },
        { instancePath: '/pets/0', keyword: 'type', params: { type: 'string' } },
        { instancePath: '', keyword: 'additionalProperties', params: { additionalProperty: 'age' } },
      ]),
    );
  });

  test('each error carries the value and the schema it is about', () => {
    const [error] = validate(person, { name: 'too long', pets: ['cat'] });
    expect(error?.data).toBe('too long');
    expect(error?.parentSchema).toEqual(person.properties?.name);
  });

  test('maxLength counts characters as people see them, so an emoji is one', () => {
    expect(fits({ type: 'string', maxLength: 2 }, '🐝🐝')).toBe(true);
  });

  test('leaves out what only says how a test inside contains or if came out', () => {
    const schema: SchemaNode = {
      type: 'array',
      items: {
        type: 'object',
        properties: { flag: { type: 'boolean' }, sign: { type: 'string' } },
        if: { required: ['flag'], properties: { flag: { const: true } } },
        then: { required: ['sign'] },
      },
      contains: { type: 'object', required: ['flag'], properties: { flag: { const: true } } },
      minContains: 1,
    };
    expect(errorsOf(schema, [{ flag: false }])).toEqual([
      { instancePath: '', keyword: 'contains', params: { minContains: 1 } },
    ]);
    expect(errorsOf(schema, [{ flag: true }])).toEqual([
      { instancePath: '/0', keyword: 'required', params: { missingProperty: 'sign' } },
    ]);
  });

  test('keeps the errors of a field that is named if or contains', () => {
    const schema: SchemaNode = {
      type: 'object',
      properties: { if: { type: 'string' }, contains: { type: 'string' } },
    };
    expect(errorsOf(schema, { if: 1, contains: 2 })).toEqual([
      { instancePath: '/if', keyword: 'type', params: { type: 'string' } },
      { instancePath: '/contains', keyword: 'type', params: { type: 'string' } },
    ]);
  });
});

describe('the template keywords', () => {
  test('x-substringOf: one text must appear inside another', () => {
    const schema: SchemaNode = { type: 'object', 'x-substringOf': { words: 'text' } };
    expect(fits(schema, { text: 'send me a photo', words: 'a photo' })).toBe(true);
    expect(errorsOf(schema, { text: 'send me a photo', words: 'your address' })).toEqual([
      { instancePath: '', keyword: 'x-substringOf', params: { property: 'words', of: 'text' } },
    ]);
  });

  test('x-maxUsed, x-recommended and x-askClaude are allowed, and check nothing', () => {
    const schema: SchemaNode = {
      type: 'array',
      'x-maxUsed': 1,
      'x-recommended': 1,
      'x-askClaude': false,
    };
    expect(fits(schema, [1, 2, 3])).toBe(true);
  });

  test('strict mode: a keyword Ajv does not know is refused, so a typo is never skipped', () => {
    expect(() => {
      assertValidSchema({ type: 'string', maxLenght: 3 } as SchemaNode);
    }).toThrow(/unknown keyword: "maxLenght"/);
  });
});

describe('withoutAdditional', () => {
  test('drops only the fields the schema does not allow, also in list items', () => {
    const list: SchemaNode = { type: 'array', items: person };
    expect(withoutAdditional(list, [{ name: 'x', pets: [], age: 1 }, 'x'])).toEqual([
      { name: 'x', pets: [] },
      'x',
    ]);
  });

  test('never changes its input', () => {
    const data = { name: 'x', pets: ['a'], age: 3 };
    expect(withoutAdditional(person, data)).toEqual({ name: 'x', pets: ['a'] });
    expect(data).toEqual({ name: 'x', pets: ['a'], age: 3 });
  });
});
