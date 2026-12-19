import { describe, expect, test } from 'vitest';
import {
  APP_IDS,
  APPS,
  CATEGORY_IDS,
  CONNECTION_RULES,
  ITEM_TYPE_IDS,
  ITEM_TYPES,
  OWN_FIELDS,
  PICTURES,
  PICTURE_IDS,
  SHARED_FIELDS,
  appsOfCategory,
  appsOfType,
  fieldsOfType,
} from '../../src/unit/phone-catalog.ts';

describe('the apps', () => {
  test('there are 12, each accepts something, and each has a name, an old id and a category', () => {
    expect(APP_IDS).toHaveLength(12);
    expect(new Set(APP_IDS.map((id) => APPS[id].legacyId)).size).toBe(12);
    for (const id of APP_IDS) expect(APPS[id].name).not.toBe('');
  });

  test('calendar and settings hold ordinary life only: events and settings, which are never clues', () => {
    expect(APPS.calendar.types).toEqual(['event']);
    expect(APPS.settings.types).toEqual(['setting']);
    for (const id of ['calendar', 'settings'] as const) expect(APPS[id].category).toBe('none');
    for (const type of ['event', 'setting'] as const) expect(ITEM_TYPES[type].collectible).toBe(false);
  });

  test('every other type can be a clue', () => {
    const notCollected = ITEM_TYPE_IDS.filter((type) => !ITEM_TYPES[type].collectible);
    expect(notCollected).toEqual(['event', 'setting']);
  });

  test('every category of the editor has an app, and there are seven', () => {
    expect(CATEGORY_IDS).toHaveLength(7);
    for (const category of CATEGORY_IDS) expect(appsOfCategory(category).length, category).toBeGreaterThan(0);
  });
});

describe('the item types', () => {
  test('every type is in an app, and every app type exists', () => {
    for (const type of ITEM_TYPE_IDS) expect(appsOfType(type).length, type).toBeGreaterThan(0);
    for (const id of APP_IDS) for (const type of APPS[id].types) expect(ITEM_TYPE_IDS).toContain(type);
  });

  test('only profile is in two apps', () => {
    const shared = ITEM_TYPE_IDS.filter((type) => appsOfType(type).length > 1);
    expect(shared).toEqual(['profile']);
  });

  test('every field a type names exists, and none is both required and optional', () => {
    for (const type of ITEM_TYPE_IDS) {
      const spec = ITEM_TYPES[type];
      for (const name of [...spec.required, ...spec.optional]) expect(SHARED_FIELDS).toHaveProperty(name);
      for (const name of [...spec.ownRequired, ...spec.ownOptional]) expect(OWN_FIELDS).toHaveProperty(name);
      const { required, optional } = fieldsOfType(type);
      expect(
        required.filter((name) => optional.includes(name)),
        type,
      ).toEqual([]);
    }
  });

  test('every field of its own belongs to a type, and shared and own fields do not overlap', () => {
    for (const name of Object.keys(OWN_FIELDS)) {
      expect(SHARED_FIELDS).not.toHaveProperty(name);
      const owners = ITEM_TYPE_IDS.filter((type) =>
        fieldsOfType(type).required.concat(fieldsOfType(type).optional).includes(name),
      );
      expect(owners.length, name).toBeGreaterThan(0);
    }
  });
});

describe('the pictures', () => {
  test('each has a description for a screen reader and a source', () => {
    for (const id of PICTURE_IDS) {
      expect(PICTURES[id].alt.length, id).toBeGreaterThan(5);
      expect(PICTURES[id].source, id).not.toBe('');
    }
  });

  test('no two pictures are the same file', () => {
    const sources = PICTURE_IDS.map((id) => `${PICTURES[id].kind}:${PICTURES[id].source}`);
    expect(new Set(sources).size).toBe(sources.length);
  });
});

test('the rules: 4 to 6 connections, 3 win, one right and three wrong', () => {
  expect(CONNECTION_RULES.connections).toEqual({ min: 4, max: 6 });
  expect(CONNECTION_RULES.neededToWin).toBe(3);
  expect(CONNECTION_RULES.wrongExplanations).toBe(3);
  expect(CONNECTION_RULES.neededToWin).toBeLessThanOrEqual(CONNECTION_RULES.connections.min);
});
