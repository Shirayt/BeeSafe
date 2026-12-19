import { expect, test } from 'vitest';
import { example, fieldAt, fields } from '../../src/json-schema/fields.ts';
import type { SchemaNode } from '../../src/json-schema/schema-node.ts';
import { assertValidSchema } from '../../src/json-schema/validator.ts';
import { STAGES } from '../../src/stages.ts';
import { LIMITS } from '../../src/unit/limits.ts';
import { migrations } from '../../src/unit/migrations.ts';
import { games, SCREENS, unitSchema, VERSION } from '../../src/unit/schema.ts';
import { readyUnits, templateUnits } from '../fixtures/ready-units.ts';

test('the schema compiles in Ajv strict mode', () => {
  expect(() => {
    assertValidSchema(unitSchema);
  }).not.toThrow();
});

test('every version has a migration step, and every ready unit has the current version', () => {
  expect(VERSION).toBe(5);
  for (let version = 2; version <= VERSION; version++)
    expect(migrations[version], `version ${String(version)}`).toBeTypeOf('function');
  for (const unit of readyUnits) expect(unit.templateVersion, unit.id).toBe(VERSION);
});

test('each stage has its game part in the unit, in order, and every game is used', () => {
  expect(unitSchema.required).toEqual(expect.arrayContaining(STAGES.map((stage) => stage.key)));
  for (const { n, key, gameId } of STAGES)
    expect(fieldAt(unitSchema, key).description).toBe(`שלב ${String(n)}, ${games[gameId].description ?? ''}`);
  expect(Object.keys(games).sort()).toEqual(STAGES.map((stage) => stage.gameId).sort());
});

test('every field in the schema says what it is for', () => {
  for (const { path, schema } of fields(unitSchema))
    if (!path.endsWith('[]')) expect(schema.description?.trim(), `${path} has no description`).toBeTruthy();
});

test('every ready unit says which language it is written in, and the site fills it, not Claude', () => {
  for (const unit of readyUnits) expect(unit.lang, unit.id).toBe('he');
  expect(fieldAt(unitSchema, 'lang').readOnly).toBe(true);
});

test('the ready units keep the length limits the games need', () => {
  for (const unit of templateUnits) {
    for (const action of [...unit.s4.helpful, ...unit.s4.harmful])
      expect(action.text.length, `${unit.id ?? ''}: "${action.text}"`).toBeLessThanOrEqual(25);
  }
});

/* The games read LIMITS, so its shape and numbers stay */
test('LIMITS, built from the schema, has the numbers the games use', () => {
  expect(LIMITS).toEqual({
    clues: [4, 6],
    decoys: [0, 4],
    links: [3, 6],
    messages: [6, 20],
    redFlags: 3,
    safeMessages: 3,
    warnings: [2, 6],
    tricky: [0, 4],
    helpful: [6, 10],
    harmful: [4, 8],
    captions: 5,
    skills: 4,
    maxLength: { action: 40, skill: 20 },
  });
  expect(SCREENS).toEqual(['chat', 'group', 'alerts']);
});

/* The JSON shape Claude is asked for is built from the schema */
test('the example unit for Claude has exactly the fields Claude is asked to write', () => {
  const asked = (schema: SchemaNode) => !schema.readOnly && schema['x-askClaude'] !== false;
  expect(example(unitSchema, asked)).toEqual({
    title: '',
    summary: '',
    s1: {
      case: '',
      intro: '',
      owner: '',
      groupName: '',
      clues: [
        { id: '', title: '', text: '', why: '', screen: 'chat', from: '', time: '', day: '', step: '' },
      ],
      decoys: [{ id: '', text: '', why: '', screen: 'chat', from: '', time: '', day: '' }],
      links: [{ a: '', b: '', answer: '', wrong: [''], hint: '' }],
    },
    s2: { messages: [{ from: '', text: '', flag: true, why: '', sign: '', words: '' }] },
    s3: {
      chatName: '',
      groupName: '',
      warnings: [{ from: '', app: '', text: '', sign: '', why: '', reply: '' }],
      tricky: [{ from: '', text: '', why: '' }],
    },
    s4: { friend: '', scenario: '', helpful: [{ text: '', why: '' }], harmful: [{ text: '', why: '' }] },
    skills: [''],
  });
});

test('the schema and LIMITS cannot be changed by the code that imports them', () => {
  expect(Object.isFrozen(unitSchema)).toBe(true);
  expect(Object.isFrozen(fieldAt(unitSchema, 's2.messages'))).toBe(true);
  expect(Object.isFrozen(games.swarm)).toBe(true);
  expect(Object.isFrozen(LIMITS.maxLength)).toBe(true);
});
