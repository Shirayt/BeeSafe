import { describe, expect, test } from 'vitest';
import { at, example, fieldAt, fields } from '../../src/json-schema/fields.ts';
import type { SchemaNode } from '../../src/json-schema/schema-node.ts';

const person: SchemaNode = {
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

describe('fields', () => {
  test('lists every field with its path, in the order of the schema', () => {
    expect(fields(person).map(({ path, required }) => [path, required])).toEqual([
      ['name', true],
      ['role', false],
      ['pets', true],
      ['pets[]', false],
      ['adult', false],
    ]);
  });

  test('leaves out a field, and everything inside it, that the filter does not include', () => {
    expect(fields(person, (_, name) => name !== 'pets').map((field) => field.path)).toEqual([
      'name',
      'role',
      'adult',
    ]);
  });
});

describe('at and fieldAt', () => {
  test('find a field by its path', () => {
    expect(at(person, 'pets')?.maxItems).toBe(2);
    expect(fieldAt(person, 'pets[]').type).toBe('string');
  });

  test('a field that does not exist: at gives undefined, and fieldAt throws', () => {
    expect(at(person, 'nothing')).toBeUndefined();
    expect(() => fieldAt(person, 'nothing')).toThrow('The schema has no field "nothing"');
  });
});

describe('example', () => {
  test('builds an empty value of the right shape', () => {
    expect(example(person)).toEqual({ name: '', role: 'a', pets: [''], adult: true });
  });

  test('includes only the fields asked for', () => {
    expect(example(person, (_, name) => name !== 'role')).toEqual({ name: '', pets: [''], adult: true });
  });
});
