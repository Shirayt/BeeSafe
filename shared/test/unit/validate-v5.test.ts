import { describe, expect, test } from 'vitest';
import { FIXED_STRINGS_V5 } from '../../src/unit/translation.ts';
import { PROBLEM_CODES_V5, type ProblemV5 } from '../../src/unit/problems-v5.ts';
import {
  adviceV5,
  parseUnitV5,
  problemsOfPhoneCase,
  problemsOfTimeMachine,
  problemsV5,
  translationProblemsV5,
} from '../../src/unit/validate-v5.ts';
import { removeAt, setAt } from '../fixtures/edit.ts';
import { strangerV5 } from '../fixtures/v5-unit.ts';

test('a scripted week needs all three screens, increasing days and one stop per warning', () => {
  const stage = strangerV5().s3;
  expect(problemsOfTimeMachine(stage)).toEqual([]);
  for (const [path, value, code] of [
    ['script.1.day', 2, 'out-of-range'],
    ['script.2.messages.0.ref', 'asks-school', 'duplicate-id'],
    ['script', stage.script?.slice(0, 2), 'wrong-count'],
  ] as const) {
    const bad = structuredClone(stage);
    setAt(bad, path, value);
    expect(problemsOfTimeMachine(bad)).toContainEqual(expect.objectContaining({ path: 's3.' + path, code }));
  }
});

function firstConnection(unit: ReturnType<typeof strangerV5>) {
  const [connection] = unit.s1.connections;
  if (!connection) throw new Error('the fixture has no connection');
  return connection;
}

const find = (found: ProblemV5[], path: string, code: string) =>
  found.find((problem) => problem.path === path && problem.code === code);

describe('a complete v5 unit', () => {
  test('Time Machine app labels are translatable while phone destinations are fixed', () => {
    const original = strangerV5();
    const translated = strangerV5();
    setAt(translated, 's3.warnings.0.app', 'הודעות');
    setAt(translated, 's3.tricky.0.app', 'הודעות');
    setAt(translated, 's1.items.0.app', 'notes');
    expect(translationProblemsV5(original, translated)).toEqual([{ path: 's1.items.0.app', code: 'value' }]);
  });

  test('a teacher UUID can start with a digit', () => {
    const unit = strangerV5();
    unit.id = '12345678-1234-4123-8123-123456789abc';
    expect(problemsV5(unit)).toEqual([]);
  });

  test('image search can match a profile with a picture', () => {
    const unit = strangerV5();
    setAt(unit, 's1.items.16.of', 'gamer-profile');
    expect(problemsV5(unit)).toEqual([]);
    removeAt(unit, 's1.items.7.picture');
    expect(find(problemsV5(unit), 's1.items.16.of', 'wrong-reference-type')).toBeDefined();
  });

  test('malformed reference targets report the type error without coercing objects', () => {
    const unit = strangerV5();
    setAt(unit, 's1.items.4.type', { toString: null });
    expect(find(problemsV5(unit), 's1.items.4.type', 'not-allowed')).toBeDefined();
  });

  test('easy mode needs a playable shared pool and playable world overrides', () => {
    const unit = strangerV5();
    for (const message of unit.s2.messages ?? []) message.hardOnly = true;
    setAt(unit, 's2.worlds.1.messages', []);
    const problems = problemsV5(unit);
    expect(find(problems, 's2.messages', 'too-few-matching')).toBeDefined();
    expect(find(problems, 's2.worlds.1.messages', 'too-few-matching')).toBeDefined();
  });

  test('passes, and parseUnitV5 gives it back', () => {
    expect(problemsV5(strangerV5())).toEqual([]);
    const parsed = parseUnitV5(strangerV5());
    expect(parsed.ok).toBe(true);
  });

  test('deprecated phone colours on a thread or event are ignored, and anywhere else are unknown', () => {
    const unit = strangerV5();
    const event = unit.s1.items.length;
    unit.s1.items.push({
      id: 'legacy-event',
      app: 'calendar',
      type: 'event',
      text: 'Trip',
      isoDate: '2026-12-03',
    });
    setAt(unit, 's1.threads.0.color', { legacy: true });
    setAt(unit, `s1.items.${String(event)}.color`, { legacy: true });
    expect(problemsV5(unit)).toEqual([]);

    setAt(unit, 's1.items.0.color', '#3FC0B2');
    expect(find(problemsV5(unit), 's1.items.0.color', 'unknown-field')).toBeDefined();
  });

  test('has no advice: 4 apps hold clues, every clue is used, the explanations are about as long as each other', () => {
    expect(adviceV5(strangerV5())).toEqual([]);
  });

  test('works at the limits: 6 connections, 20-character skill, 40-character action', () => {
    const unit = strangerV5();
    unit.s1.connections.push(
      { ...firstConnection(unit), id: 'fifth', a: 'school-photo', b: 'pressure' },
      { ...firstConnection(unit), id: 'sixth', a: 'school-photo', b: 'prize' },
    );
    unit.skills = ['a'.repeat(20), 'b', 'c', 'd'];
    setAt(unit, 's4.helpful.0.text', 'a'.repeat(40));
    expect(problemsV5(unit)).toEqual([]);
  });

  test('a unit without its optional parts passes: no worlds, script, gender, story, QueenB lines or skills', () => {
    const unit = strangerV5();
    for (const path of ['s2.worlds', 's3.script', 's3.story', 's3.lesson', 's3.opening', 's3.hints'])
      removeAt(unit, path);
    for (const path of [
      's4.friendGender',
      's4.lesson',
      's4.opening',
      's2.opening',
      's1.opening',
      's1.hints',
      'skills',
    ])
      removeAt(unit, path);
    expect(problemsV5(unit)).toEqual([]);
  });
});

test('something that is not a unit is one problem: the unit is missing', () => {
  for (const notAUnit of [null, undefined, 'x', 3, []])
    expect(problemsV5(notAUnit)).toEqual([{ path: '', code: 'missing-unit', params: {} }]);
});

type Case = [
  name: string,
  change: (unit: ReturnType<typeof strangerV5>) => void,
  expected: [path: string, code: ProblemV5['code'], params: ProblemV5['params']],
];

const CASES: Case[] = [
  /* The unit and its stages */
  [
    'a unit of another version',
    (u) => {
      setAt(u, 'templateVersion', 4);
    },
    ['templateVersion', 'not-allowed', { allowed: [5] }],
  ],
  [
    'a missing title',
    (u) => {
      removeAt(u, 'title');
    },
    ['title', 'missing-text', {}],
  ],
  [
    'a missing language',
    (u) => {
      removeAt(u, 'lang');
    },
    ['lang', 'missing-text', {}],
  ],
  [
    'a missing stage',
    (u) => {
      removeAt(u, 's3');
    },
    ['s3', 'missing-part', {}],
  ],
  [
    'the old `rich` field',
    (u) => {
      setAt(u, 'rich', true);
    },
    ['rich', 'unknown-field', {}],
  ],
  [
    'an opening in stage 3, which opens with its story’s plea',
    (u) => {
      setAt(u, 's3.opening', 'Let us go back.');
    },
    ['s3.opening', 'unknown-field', {}],
  ],
  [
    'a misspelled field',
    (u) => {
      removeAt(u, 's3.chatName');
      setAt(u, 's3.chatname', 'x');
    },
    ['s3.chatname', 'unknown-field', { suggestion: 'chatName' }],
  ],
  [
    'three skills',
    (u) => {
      setAt(u, 'skills', ['a', 'b', 'c']);
    },
    ['skills', 'wrong-count', { expected: 4, count: 3 }],
  ],
  [
    'a skill that is too long',
    (u) => {
      setAt(u, 'skills.0', 'a'.repeat(21));
    },
    ['skills.0', 'too-long', { max: 20, length: 21 }],
  ],

  /* The phone case: its parts */
  [
    'a missing brief',
    (u) => {
      removeAt(u, 's1.brief');
    },
    ['s1.brief', 'missing-part', {}],
  ],
  [
    'a missing lesson',
    (u) => {
      removeAt(u, 's1.lesson');
    },
    ['s1.lesson', 'missing-text', {}],
  ],
  [
    'an empty lesson',
    (u) => {
      setAt(u, 's1.lesson', '   ');
    },
    ['s1.lesson', 'missing-text', {}],
  ],
  [
    'a missing brief message',
    (u) => {
      removeAt(u, 's1.brief.text');
    },
    ['s1.brief.text', 'missing-text', {}],
  ],
  [
    'a thread of a kind that does not exist',
    (u) => {
      setAt(u, 's1.threads.0.kind', 'public');
    },
    ['s1.threads.0.kind', 'not-allowed', { allowed: ['private', 'group'] }],
  ],
  [
    'an ID with a space',
    (u) => {
      setAt(u, 's1.items.0.id', 'school message');
    },
    ['s1.items.0.id', 'bad-format', { expected: 'id' }],
  ],
  [
    'an ID in Hebrew',
    (u) => {
      setAt(u, 's1.items.0.id', 'הודעה');
    },
    ['s1.items.0.id', 'bad-format', { expected: 'id' }],
  ],
  [
    'a missing item ID',
    (u) => {
      removeAt(u, 's1.items.0.id');
    },
    ['s1.items.0.id', 'missing-text', {}],
  ],

  [
    'a missing list of connections',
    (u) => {
      removeAt(u, 's1.connections');
    },
    ['s1.connections', 'missing-list', {}],
  ],
  [
    'an item with no app',
    (u) => {
      removeAt(u, 's1.items.0.app');
    },
    ['s1.items.0.app', 'missing-value', {}],
  ],

  [
    'a field named like a method of every object',
    (u) => {
      setAt(u, 's3.constructor', 'x');
    },
    ['s3.constructor', 'unknown-field', {}],
  ],
  [
    'an item field named like a method of every object',
    (u) => {
      setAt(u, 's1.items.0.toString', 'x');
    },
    ['s1.items.0.toString', 'unknown-field', {}],
  ],
  [
    'more than 300 items',
    (u) => {
      setAt(
        u,
        's1.items',
        Array.from({ length: 301 }, (_, i) => ({
          id: `i${String(i)}`,
          app: 'notes',
          type: 'note',
          text: 'x',
        })),
      );
    },
    ['s1.items', 'too-many', { max: 300, count: 301 }],
  ],
  [
    'more than 20 hints',
    (u) => {
      setAt(
        u,
        's1.hints',
        Array.from({ length: 21 }, () => 'hint'),
      );
    },
    ['s1.hints', 'too-many', { max: 20, count: 21 }],
  ],
  [
    'a duplicate warning ID',
    (u) => {
      setAt(u, 's3.warnings.1.id', 'asks-school');
    },
    ['s3.warnings.1.id', 'duplicate-id', { id: 'asks-school', first: 's3.warnings.0' }],
  ],
  [
    'a plain scripted message with a reference',
    (u) => {
      setAt(u, 's3.script.0.messages.0.ref', 'asks-school');
    },
    ['s3.script.0.messages.0.ref', 'not-for-kind', { kind: 'plain' }],
  ],
  [
    'a scripted warning with a text of its own',
    (u) => {
      setAt(u, 's3.script.0.messages.1.text', 'x');
    },
    ['s3.script.0.messages.1.text', 'not-for-kind', { kind: 'warning' }],
  ],

  /* The catalog: apps, types and fields */
  [
    'an app that is not in the catalog',
    (u) => {
      setAt(u, 's1.items.0.app', 'tiktok');
    },
    [
      's1.items.0.app',
      'not-allowed',
      {
        allowed: [
          'messages',
          'instagram',
          'pixo',
          'gallery',
          'notes',
          'mail',
          'calls',
          'browser',
          'image-search',
          'screen-time',
          'calendar',
          'settings',
        ],
      },
    ],
  ],
  [
    'a type that is not in the catalog',
    (u) => {
      setAt(u, 's1.items.0.type', 'voice');
    },
    ['s1.items.0.type', 'not-allowed', { allowed: expect.arrayContaining(['message']) as never }],
  ],
  [
    'a type in the wrong app',
    (u) => {
      setAt(u, 's1.items.0.app', 'mail');
    },
    ['s1.items.0.type', 'wrong-app-type', { app: 'mail', type: 'message', allowed: ['email'] }],
  ],
  [
    'a message put in the calendar',
    (u) => {
      setAt(u, 's1.items.0.app', 'calendar');
    },
    ['s1.items.0.type', 'wrong-app-type', { app: 'calendar', type: 'message', allowed: ['event'] }],
  ],
  [
    'a calendar event marked as a clue',
    (u) => {
      setAt(u, 's1.items', [
        ...u.s1.items,
        { id: 'trip', app: 'calendar', type: 'event', text: 'Trip', isoDate: '2026-12-03', clue: true },
      ]);
    },
    ['s1.items.18.clue', 'not-collectible', { type: 'event' }],
  ],
  [
    'a note in a notebook that is not listed',
    (u) => {
      setAt(u, 's1.items.11.notebookId', 'secret');
    },
    ['s1.items.11.notebookId', 'unknown-reference', { to: 'notebooks', id: 'secret' }],
  ],
  [
    'a calendar date that does not exist',
    (u) => {
      setAt(u, 's1.items', [
        ...u.s1.items,
        { id: 'trip', app: 'calendar', type: 'event', text: 'Trip', isoDate: '2026-02-30' },
      ]);
    },
    ['s1.items.18.isoDate', 'bad-format', { expected: 'iso-date' }],
  ],
  [
    'a group message with no sender',
    (u) => {
      setAt(u, 's1.items.2.from', undefined);
    },
    ['s1.items.2.from', 'missing-text', {}],
  ],
  [
    'two apps with the same place on the phone',
    (u) => {
      setAt(u, 's1.phone', { apps: [{ app: 'mail' }, { app: 'mail' }] });
    },
    ['s1.phone.apps.1.app', 'duplicate-id', { id: 'mail', first: 's1.phone.apps.0' }],
  ],
  [
    'a message without its chat',
    (u) => {
      removeAt(u, 's1.items.0.threadId');
    },
    ['s1.items.0.threadId', 'missing-text', {}],
  ],
  [
    'a field of another type',
    (u) => {
      setAt(u, 's1.items.0.likes', '5');
    },
    ['s1.items.0.likes', 'not-for-type', { type: 'message' }],
  ],
  [
    'a field that does not exist',
    (u) => {
      setAt(u, 's1.items.0.colour', 'red');
    },
    ['s1.items.0.colour', 'unknown-field', {}],
  ],
  [
    'a misspelled item field',
    (u) => {
      removeAt(u, 's1.items.0.threadId');
      setAt(u, 's1.items.0.threadid', 'new-friend');
    },
    ['s1.items.0.threadid', 'unknown-field', { suggestion: 'threadId' }],
  ],
  [
    'a clue that is not a boolean',
    (u) => {
      setAt(u, 's1.items.0.clue', 'yes');
    },
    ['s1.items.0.clue', 'wrong-type', { expected: 'boolean' }],
  ],
  [
    'a picture that is not in the library',
    (u) => {
      setAt(u, 's1.items.9.picture', 'school-uniforms');
    },
    ['s1.items.9.picture', 'unknown-picture', { suggestion: 'school-uniform' }],
  ],
  [
    'a picture that is a file',
    (u) => {
      setAt(u, 's1.items.9.picture', 'home/cat.jpg');
    },
    ['s1.items.9.picture', 'unknown-picture', {}],
  ],
  [
    'a photo without a picture',
    (u) => {
      removeAt(u, 's1.items.9.picture');
    },
    ['s1.items.9.picture', 'missing-text', {}],
  ],
  [
    'a post with nothing in it',
    (u) => {
      removeAt(u, 's1.items.4.text');
      removeAt(u, 's1.items.4.picture');
    },
    ['s1.items.4.text', 'missing-text', {}],
  ],
  [
    'a time that is not a time',
    (u) => {
      setAt(u, 's1.items.0.time', '25:99');
    },
    ['s1.items.0.time', 'bad-format', { expected: 'time' }],
  ],
  [
    'a date that is not a date',
    (u) => {
      setAt(u, 's1.items.2.date', '2026-03-14');
    },
    ['s1.items.2.date', 'bad-format', { expected: 'date' }],
  ],
  [
    'a call in no direction',
    (u) => {
      setAt(u, 's1.items.13.direction', 'sideways');
    },
    ['s1.items.13.direction', 'not-allowed', { allowed: ['incoming', 'outgoing', 'missed'] }],
  ],
  [
    'a usage report with 23 hours',
    (u) => {
      setAt(
        u,
        's1.items.17.hours',
        Array.from({ length: 23 }, () => 1),
      );
    },
    ['s1.items.17.hours', 'wrong-count', { expected: 24, count: 23 }],
  ],
  [
    'an hour with more than 60 minutes',
    (u) => {
      setAt(u, 's1.items.17.hours.3', 90);
    },
    ['s1.items.17.hours.3', 'out-of-range', { min: 0, max: 60 }],
  ],
  [
    'an email without a subject',
    (u) => {
      removeAt(u, 's1.items.12.subject');
    },
    ['s1.items.12.subject', 'missing-text', {}],
  ],

  /* References and reaching the clues */
  [
    'a duplicate item ID',
    (u) => {
      setAt(u, 's1.items.1.id', 'school-message');
    },
    ['s1.items.1.id', 'duplicate-id', { id: 'school-message', first: 's1.items.0' }],
  ],
  [
    'a duplicate connection ID',
    (u) => {
      setAt(u, 's1.connections.1.id', 'school-leak');
    },
    ['s1.connections.1.id', 'duplicate-id', { id: 'school-leak', first: 's1.connections.0' }],
  ],
  [
    'a duplicate thread ID',
    (u) => {
      setAt(u, 's1.threads.1.id', 'new-friend');
    },
    ['s1.threads.1.id', 'duplicate-id', { id: 'new-friend', first: 's1.threads.0' }],
  ],
  [
    'a message in a chat that is not listed',
    (u) => {
      setAt(u, 's1.items.0.threadId', 'secret-chat');
    },
    ['s1.items.0.threadId', 'unknown-reference', { to: 'threads', id: 'secret-chat' }],
  ],
  [
    'a comment under a post that is not there',
    (u) => {
      setAt(u, 's1.items.5.postId', 'no-post');
    },
    ['s1.items.5.postId', 'unknown-reference', { to: 'posts', id: 'no-post' }],
  ],
  [
    'a comment under something that is not a post',
    (u) => {
      setAt(u, 's1.items.5.postId', 'locker');
    },
    ['s1.items.5.postId', 'wrong-reference-type', { to: 'posts', id: 'locker', found: 'note' }],
  ],
  [
    'a match for a photo that is not in the case',
    (u) => {
      setAt(u, 's1.items.16.of', 'no-photo');
    },
    ['s1.items.16.of', 'unknown-reference', { to: 'photos', id: 'no-photo' }],
  ],
  [
    'a match for something that is not a photo',
    (u) => {
      setAt(u, 's1.items.16.of', 'locker');
    },
    ['s1.items.16.of', 'wrong-reference-type', { to: 'photos', id: 'locker', found: 'note' }],
  ],
  [
    'a connection to an item that is not there',
    (u) => {
      setAt(u, 's1.connections.0.a', 'nothing');
    },
    ['s1.connections.0.a', 'unknown-reference', { to: 'items', id: 'nothing' }],
  ],
  [
    'a connection to an item that is not a clue',
    (u) => {
      setAt(u, 's1.connections.0.a', 'locker');
    },
    ['s1.connections.0.a', 'not-a-clue', { id: 'locker' }],
  ],
  [
    'a clue that is only an ordinary item',
    (u) => {
      setAt(u, 's1.items.9.clue', false);
    },
    ['s1.connections.0.a', 'not-a-clue', { id: 'school-photo' }],
  ],
  [
    'a connection of a clue with itself',
    (u) => {
      setAt(u, 's1.connections.0.b', 'school-photo');
    },
    ['s1.connections.0.b', 'same-clue', {}],
  ],
  [
    'a pair that repeats, in the same order',
    (u) => {
      setAt(u, 's1.connections.1.a', 'school-photo');
      setAt(u, 's1.connections.1.b', 'school-message');
    },
    ['s1.connections.1', 'repeated-pair', { first: 's1.connections.0' }],
  ],
  [
    'a pair that repeats, in the other order',
    (u) => {
      setAt(u, 's1.connections.1.a', 'school-message');
      setAt(u, 's1.connections.1.b', 'school-photo');
    },
    ['s1.connections.1', 'repeated-pair', { first: 's1.connections.0' }],
  ],
  [
    'a second Instagram profile',
    (u) => {
      const original = u.s1.items[6];
      if (original) u.s1.items.push({ ...original, id: 'again', clue: false });
    },
    ['s1.items.18', 'only-one', { what: 'instagram-profile', first: 's1.items.6' }],
  ],
  [
    'a second screen time report',
    (u) => {
      const original = u.s1.items[17];
      if (original) u.s1.items.push({ ...original, id: 'again', clue: false });
    },
    ['s1.items.18', 'only-one', { what: 'screen-time-report', first: 's1.items.17' }],
  ],
  [
    'a second draft in the same chat',
    (u) => {
      const original = u.s1.items[3];
      if (original) u.s1.items.push({ ...original, id: 'again', clue: false });
    },
    ['s1.items.18', 'only-one', { what: 'draft-in-chat', first: 's1.items.3' }],
  ],
  [
    'a second Pixo profile of the phone’s owner',
    (u) => {
      const profile = u.s1.items.find((item) => item.app === 'pixo' && item.type === 'profile');
      if (profile) {
        u.s1.items.push({ ...profile, id: 'mine-1', clue: false, mine: true });
        u.s1.items.push({ ...profile, id: 'mine-2', clue: false, mine: true });
      }
    },
    ['s1.items.19', 'only-one', { what: 'own-pixo-profile', first: 's1.items.18' }],
  ],
  [
    'a dock in the phone: the game decides what the phone looks like',
    (u) => {
      setAt(u, 's1.phone', { dock: ['messages'] });
    },
    ['s1.phone.dock', 'unknown-field', {}],
  ],
  [
    'the old name of the general hint for a clue whose pair is elsewhere',
    (u) => {
      setAt(u, 's1.fallbackHints', { otherApp: 'x', noPair: 'y' });
    },
    ['s1.fallbackHints.otherApp', 'unknown-field', { suggestion: 'otherPair' }],
  ],
  [
    'three connections',
    (u) => {
      setAt(u, 's1.connections', u.s1.connections.slice(0, 3));
    },
    ['s1.connections', 'too-few', { min: 4, count: 3 }],
  ],
  [
    'seven connections',
    (u) => {
      setAt(
        u,
        's1.connections',
        Array.from({ length: 7 }, (_, i) => ({
          ...u.s1.connections[0],
          id: `c${String(i)}`,
          b: i % 2 ? 'prize' : 'gift',
          a: i < 4 ? 'school-photo' : 'school-message',
        })),
      );
    },
    ['s1.connections', 'too-many', { max: 6, count: 7 }],
  ],
  [
    'two wrong explanations',
    (u) => {
      setAt(u, 's1.connections.0.wrong', ['a', 'b']);
    },
    ['s1.connections.0.wrong', 'wrong-count', { expected: 3, count: 2 }],
  ],
  [
    'a wrong explanation equal to the right one',
    (u) => {
      setAt(u, 's1.connections.0.wrong.1', `  ${u.s1.connections[0]?.answer.toUpperCase() ?? ''} `);
    },
    ['s1.connections.0.wrong.1', 'repeated-option', { with: 's1.connections.0.answer' }],
  ],
  [
    'two equal wrong explanations',
    (u) => {
      setAt(u, 's1.connections.0.wrong.2', u.s1.connections[0]?.wrong[0] ?? '');
    },
    ['s1.connections.0.wrong.2', 'repeated-option', { with: 's1.connections.0.wrong.0' }],
  ],

  /* The other stages */
  [
    'too few messages in stage 2',
    (u) => {
      setAt(u, 's2.messages', (u.s2.messages ?? []).slice(0, 5));
    },
    ['s2.messages', 'too-few', { min: 6, count: 5 }],
  ],
  [
    'too few red flags',
    (u) => {
      setAt(u, 's2.messages.0.flag', false);
      setAt(u, 's2.messages.1.flag', false);
    },
    ['s2.messages', 'too-few-matching', { min: 3, count: 2, what: 'redFlags' }],
  ],
  [
    'too few safe messages',
    (u) => {
      setAt(u, 's2.messages.3.flag', true);
    },
    ['s2.messages', 'too-few-matching', { min: 3, count: 2, what: 'safeMessages' }],
  ],
  [
    'a red flag without a sign',
    (u) => {
      removeAt(u, 's2.messages.0.sign');
    },
    ['s2.messages.0.sign', 'missing-text', {}],
  ],
  [
    'words that are not in the message',
    (u) => {
      setAt(u, 's2.messages.0.words', 'your phone');
    },
    ['s2.messages.0.words', 'not-in-text', { of: 'text' }],
  ],
  [
    'a world that is not one of the four',
    (u) => {
      setAt(u, 's2.worlds.0.world', 'moon');
    },
    ['s2.worlds.0.world', 'not-allowed', { allowed: ['garden', 'city', 'night', 'boss'] }],
  ],
  [
    'the same world twice',
    (u) => {
      setAt(u, 's2.worlds.1.world', 'garden');
    },
    ['s2.worlds.1.world', 'duplicate-id', { id: 'garden', first: 's2.worlds.0' }],
  ],
  [
    'one warning in stage 3',
    (u) => {
      setAt(u, 's3.warnings', u.s3.warnings.slice(0, 1));
    },
    ['s3.warnings', 'too-few', { min: 2, count: 1 }],
  ],
  [
    'a warning without a reply',
    (u) => {
      removeAt(u, 's3.warnings.0.reply');
    },
    ['s3.warnings.0.reply', 'missing-text', {}],
  ],
  [
    'a warning without an ID',
    (u) => {
      removeAt(u, 's3.warnings.0.id');
    },
    ['s3.warnings.0.id', 'missing-text', {}],
  ],
  [
    'a screen that is not one of the three',
    (u) => {
      setAt(u, 's3.warnings.0.screen', 'mail');
    },
    ['s3.warnings.0.screen', 'not-allowed', { allowed: ['chat', 'group', 'alerts'] }],
  ],
  [
    'a scripted message at a warning that is not there',
    (u) => {
      setAt(u, 's3.script.0.messages.1.ref', 'nothing');
    },
    ['s3.script.0.messages.1.ref', 'unknown-reference', { to: 'warnings', id: 'nothing' }],
  ],
  [
    'a scripted warning without a reference',
    (u) => {
      removeAt(u, 's3.script.0.messages.1.ref');
    },
    ['s3.script.0.messages.1.ref', 'missing-text', {}],
  ],
  [
    'a scripted ordinary message without a text',
    (u) => {
      removeAt(u, 's3.script.0.messages.0.text');
    },
    ['s3.script.0.messages.0.text', 'missing-text', {}],
  ],
  [
    'a warning the script never shows',
    (u) => {
      setAt(u, 's3.script', u.s3.script?.slice(0, 2));
    },
    ['s3.warnings.1.id', 'not-used', { id: 'offers-gift' }],
  ],
  [
    'the same screen twice in the script',
    (u) => {
      setAt(u, 's3.script.1.screen', 'chat');
    },
    ['s3.script.1.screen', 'duplicate-id', { id: 'chat', first: 's3.script.0' }],
  ],
  [
    'a day of the week that does not exist',
    (u) => {
      setAt(u, 's3.script.0.day', 8);
    },
    ['s3.script.0.day', 'out-of-range', { min: 1, max: 7 }],
  ],
  [
    'four captions',
    (u) => {
      setAt(u, 's3.story.captions', ['a', 'b', 'c', 'd']);
    },
    ['s3.story.captions', 'wrong-count', { expected: 5, count: 4 }],
  ],
  [
    'five helpful actions',
    (u) => {
      setAt(u, 's4.helpful', u.s4.helpful.slice(0, 5));
    },
    ['s4.helpful', 'too-few', { min: 6, count: 5 }],
  ],
  [
    'an action that is too long',
    (u) => {
      setAt(u, 's4.harmful.0.text', 'a'.repeat(41));
    },
    ['s4.harmful.0.text', 'too-long', { max: 40, length: 41 }],
  ],
  [
    'a friend of a gender that is not offered',
    (u) => {
      setAt(u, 's4.friendGender', 'other');
    },
    ['s4.friendGender', 'not-allowed', { allowed: ['female', 'male'] }],
  ],
  [
    'hints that are not a list',
    (u) => {
      setAt(u, 's2.hints', 'look');
    },
    ['s2.hints', 'wrong-type', { expected: 'list' }],
  ],
];

describe('a broken unit says where, and what kind of mistake', () => {
  test.each(CASES)('%s', (_name, change, [path, code, params]) => {
    const unit = strangerV5();
    change(unit);
    const found = problemsV5(unit);
    expect(find(found, path, code), JSON.stringify(found)).toEqual({ path, code, params });
  });

  test('each mistake found alone is found only once, with nothing else wrong', () => {
    /* A single break must not set off a chain of other problems: the teacher fixes one thing and is done */
    const single = [
      'a message in a chat that is not listed',
      'a field of another type',
      'a type in the wrong app',
      'a missing list of connections',
      'a plain scripted message with a reference',
    ];
    for (const [name, change] of CASES.filter(([title]) => single.includes(title))) {
      const unit = strangerV5();
      change(unit);
      expect(problemsV5(unit), name).toHaveLength(1);
    }
  });
});

test('every problem has a path, a known code and params, and nothing else', () => {
  let total = 0;
  for (const [, change] of CASES) {
    const unit = strangerV5();
    change(unit);
    for (const problem of problemsV5(unit)) {
      total++;
      expect(Object.keys(problem).sort()).toEqual(['code', 'params', 'path']);
      expect(PROBLEM_CODES_V5).toContain(problem.code);
    }
  }
  expect(total).toBeGreaterThanOrEqual(CASES.length);
});

test('every code has a case that produces it', () => {
  const produced = new Set<string>(['missing-unit']);
  for (const [, change] of CASES) {
    const unit = strangerV5();
    change(unit);
    for (const { code } of problemsV5(unit)) produced.add(code);
  }
  expect([...PROBLEM_CODES_V5].filter((code) => !produced.has(code))).toEqual([]);
});

test('never throws, whatever a part is replaced with', () => {
  const junk: unknown[] = [null, 0, 3.5, 'x', '', true, [], {}, [null], [[]], { a: 1 }, ['x', 1]];
  const paths = [
    '',
    'skills',
    's1',
    's1.brief',
    's1.threads',
    's1.threads.0',
    's1.items',
    's1.items.0',
    's1.items.0.threadId',
    's1.items.17.hours',
    's1.connections',
    's1.connections.0',
    's1.connections.0.wrong',
    's1.connections.0.a',
    's2',
    's2.messages',
    's2.messages.0',
    's2.worlds',
    's2.worlds.0',
    's3',
    's3.warnings',
    's3.script',
    's3.script.0',
    's3.script.0.messages',
    's3.script.0.messages.0',
    's3.story',
    's3.story.captions',
    's4',
    's4.helpful',
    's4.helpful.0',
  ];
  for (const path of paths)
    for (const value of junk) {
      const unit = strangerV5();
      if (path === '') {
        expect(() => problemsV5(value)).not.toThrow();
        continue;
      }
      setAt(unit, path, value);
      expect(() => problemsV5(unit), `${path} = ${JSON.stringify(value)}`).not.toThrow();
      expect(() => parseUnitV5(unit)).not.toThrow();
    }
});

describe('advice', () => {
  test('says when clues are in fewer than 3 or more than 4 apps', () => {
    const unit = strangerV5();
    setAt(unit, 's1.items.5.clue', true);
    setAt(unit, 's1.items.11.clue', true);
    const found = adviceV5(unit);
    expect(found.some(({ code }) => code === 'apps-with-clues')).toBe(true);
  });

  test('says which clue no connection uses', () => {
    const unit = strangerV5();
    setAt(unit, 's1.items.11.clue', true);
    expect(adviceV5(unit)).toContainEqual({
      path: 's1.items.11',
      code: 'unused-clue',
      params: { id: 'locker' },
    });
  });

  test('says when a wrong explanation is much shorter than the right one', () => {
    const unit = strangerV5();
    setAt(unit, 's1.connections.0.wrong.0', 'No');
    expect(adviceV5(unit).map(({ code, path }) => `${path} ${code}`)).toContain(
      's1.connections.0.wrong.0 option-length',
    );
  });
});

describe('a translation keeps everything but the texts', () => {
  /* A translation as a teacher would make one: every text changed, every ID, reference and number as it was */
  function translated() {
    const unit = strangerV5();
    /* A field is fixed by its name, or by its place when the same name is a text elsewhere (`app`) */
    const swap = (value: unknown, key: string, path: string): unknown => {
      if (Array.isArray(value)) return value.map((entry: unknown) => swap(entry, key, path));
      if (value !== null && typeof value === 'object')
        return Object.fromEntries(
          Object.entries(value).map(([name, entry]) => [
            name,
            name === 'lang' ? 'ar' : swap(entry, name, path ? `${path}.${name}` : name),
          ]),
        );
      const fixed = FIXED_STRINGS_V5.has(key) || FIXED_STRINGS_V5.has(path);
      return typeof value === 'string' && !fixed ? `ar:${value}` : value;
    };
    return swap(unit, '', '') as ReturnType<typeof strangerV5>;
  }

  test('a faithful translation has no problems, and is itself valid', () => {
    expect(translationProblemsV5(strangerV5(), translated())).toEqual([]);
    expect(
      problemsV5(translated()).filter(
        ({ code }) => code !== 'not-in-text' && code !== 'too-long' && code !== 'bad-format',
      ),
    ).toEqual([]);
  });

  test.each([
    [
      'an app changed',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's1.items.0.app', 'mail');
      },
      's1.items.0.app',
    ],
    [
      'a connection pointing at another clue',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's1.connections.0.b', 'gift');
      },
      's1.connections.0.b',
    ],
    [
      'a picture changed',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's1.items.9.picture', 'cat');
      },
      's1.items.9.picture',
    ],
    [
      'a flag changed',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's2.messages.0.flag', false);
      },
      's2.messages.0.flag',
    ],
    [
      'an hour changed',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's1.items.17.hours.0', 1);
      },
      's1.items.17.hours.0',
    ],
    [
      'an item lost',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's1.items', u.s1.items.slice(1));
      },
      's1.items',
    ],
    [
      'a friend gender changed',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's4.friendGender', 'male');
      },
      's4.friendGender',
    ],
    [
      'a script reference changed',
      (u: ReturnType<typeof strangerV5>) => {
        setAt(u, 's3.script.0.messages.1.ref', 'maya-asks');
      },
      's3.script.0.messages.1.ref',
    ],
  ])('%s is caught', (_name, change, path) => {
    const translation = translated();
    change(translation);
    expect(translationProblemsV5(strangerV5(), translation).map((problem) => problem.path)).toContain(path);
  });
});

describe('a minimal phone case', () => {
  /* Only what a case must have: nothing of Noa's phone (chats, notebooks, home screen, profiles) is a minimum */
  function minimal() {
    const mail = (id: string, from: string) => ({
      id,
      app: 'mail',
      type: 'email',
      from,
      subject: 'Hello',
      text: 'Click the link to claim your prize',
      clue: true,
    });
    const link = (id: string, a: string, b: string) => ({
      id,
      a,
      b,
      answer: 'Both ask for the same thing',
      wrong: ['They are unrelated', 'They are both normal', 'They are both old'],
    });
    return {
      brief: { title: 'A prize', from: 'Mom', text: 'Look at my mail with me' },
      items: [
        mail('one', 'Prize Team'),
        mail('two', 'Winner Desk'),
        { id: 'photo', app: 'gallery', type: 'photo', picture: 'cat', clue: true },
        { id: 'note', app: 'notes', type: 'note', text: 'Password: bee', clue: true },
      ],
      connections: [
        link('c1', 'one', 'two'),
        link('c2', 'one', 'photo'),
        link('c3', 'two', 'note'),
        link('c4', 'photo', 'note'),
      ],
      lesson: 'Stop, save it, tell an adult',
    };
  }

  test('has a brief, items, connections and a lesson, and nothing else', () => {
    expect(problemsOfPhoneCase(minimal())).toEqual([]);
  });

  test('a note needs no notebook, and a message needs no more than its chat', () => {
    const phoneCase = minimal();
    expect(problemsOfPhoneCase(phoneCase)).toEqual([]);
    setAt(phoneCase, 'items.3.notebookId', 'diary');
    expect(problemsOfPhoneCase(phoneCase).map(({ code }) => code)).toEqual(['unknown-reference']);
  });

  test('one that is not a case is one problem', () => {
    expect(problemsOfPhoneCase(null)).toEqual([{ path: 's1', code: 'missing-part', params: {} }]);
  });
});
