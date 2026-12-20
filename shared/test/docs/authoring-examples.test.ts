import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { UnitV5 } from '../../src/unit/unit-v5.ts';
import { removeAt, setAt } from '../fixtures/edit.ts';
import { adviceV5, parseUnitV5, problemsV5 } from '../../src/unit/validate-v5.ts';
import { strangerV5 } from '../fixtures/v5-unit.ts';

/* The examples and the problems of docs/unit-authoring-contract.md stay true: this fails when they do not */

const read = (name: string): UnitV5 =>
  JSON.parse(readFileSync(new URL(`../../../docs/examples/${name}`, import.meta.url), 'utf8')) as UnitV5;

describe('the examples of the authoring contract', () => {
  test('the minimal unit is valid, plays as it is, and has no optional part', () => {
    const minimal = read('unit-minimal.json');
    expect(parseUnitV5(minimal).ok).toBe(true);
    expect(adviceV5(minimal)).toEqual([]);
    expect(Object.keys(minimal).sort()).toEqual([
      'lang',
      's1',
      's2',
      's3',
      's4',
      'summary',
      'templateVersion',
      'title',
    ]);
  });

  test('the complete unit is valid, and is the test fixture without the fields the site sets', () => {
    const complete = read('unit-complete.json');
    expect(problemsV5(complete)).toEqual([]);
    const { id: _id, n: _n, ...fixture } = strangerV5();
    expect(complete).toEqual(fixture);
  });

  /* What is written in the table of section 7 of the document */
  const broken: [string, (unit: UnitV5) => void, object][] = [
    [
      'no title',
      (u) => {
        removeAt(u, 'title');
      },
      { path: 'title', code: 'missing-text', params: {} },
    ],
    [
      'three connections',
      (u) => {
        u.s1.connections.pop();
      },
      { path: 's1.connections', code: 'too-few', params: { min: 4, count: 3 } },
    ],
    [
      'an email in the notes app',
      (u) => {
        setAt(u, 's1.items.0.type', 'email');
      },
      {
        path: 's1.items.0.type',
        code: 'wrong-app-type',
        params: { app: 'notes', type: 'email', allowed: ['note'] },
      },
    ],
    [
      'a connection of an item that is no clue',
      (u) => {
        setAt(u, 's1.items.0.clue', false);
      },
      { path: 's1.connections.0.a', code: 'not-a-clue', params: { id: 'note-order' } },
    ],
    [
      'a connection of an item that is not there',
      (u) => {
        setAt(u, 's1.connections.0.b', 'nope');
      },
      { path: 's1.connections.0.b', code: 'unknown-reference', params: { to: 'items', id: 'nope' } },
    ],
    [
      'two wrong explanations',
      (u) => {
        setAt(u, 's1.connections.0.wrong', ['a', 'b']);
      },
      { path: 's1.connections.0.wrong', code: 'wrong-count', params: { expected: 3, count: 2 } },
    ],
    [
      'a red flag without a sign',
      (u) => {
        removeAt(u, 's2.messages.0.sign');
      },
      { path: 's2.messages.0.sign', code: 'missing-text', params: {} },
    ],
    [
      'two safe messages',
      (u) => {
        setAt(u, 's2.messages.3.flag', true);
        setAt(u, 's2.messages.3.sign', 'x');
      },
      {
        path: 's2.messages',
        code: 'too-few-matching',
        params: { min: 3, count: 2, what: 'safeMessages' },
      },
    ],
    [
      'words that are not in the text',
      (u) => {
        setAt(u, 's2.messages.0.words', 'banana');
      },
      { path: 's2.messages.0.words', code: 'not-in-text', params: { of: 'text' } },
    ],
    [
      'an opening in stage 3',
      (u) => {
        setAt(u, 's3.opening', 'x');
      },
      { path: 's3.opening', code: 'unknown-field', params: {} },
    ],
    [
      'a misspelled field',
      (u) => {
        setAt(u, 's3.chatname', 'x');
      },
      { path: 's3.chatname', code: 'unknown-field', params: { suggestion: 'chatName' } },
    ],
    [
      'a bubble of 41 characters',
      (u) => {
        setAt(u, 's4.helpful.0.text', 'x'.repeat(41));
      },
      { path: 's4.helpful.0.text', code: 'too-long', params: { max: 40, length: 41 } },
    ],
    [
      'two harmful actions',
      (u) => {
        u.s4.harmful.splice(2);
      },
      { path: 's4.harmful', code: 'too-few', params: { min: 4, count: 2 } },
    ],
    [
      'version 4',
      (u) => {
        setAt(u, 'templateVersion', 4);
      },
      { path: 'templateVersion', code: 'not-allowed', params: { allowed: [5] } },
    ],
  ];

  test.each(broken)('%s is reported as the document says', (_name, breakIt, problem) => {
    const unit = read('unit-minimal.json');
    breakIt(unit);
    expect(problemsV5(unit)).toContainEqual(problem);
  });
});
