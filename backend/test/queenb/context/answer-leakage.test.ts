/**
 * What gives a game away must not reach QueenB's context: not a field of the answer, not which list a text is
 * in, not the order of the unit. Each test writes the answer into the unit and looks for it in the context
 */
import { FIELD_VISIBILITY, STAGES, type UnitV5 } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import { GAME_ADAPTERS } from '../../../src/queenb/context/games/index.ts';
import { wholeContextPrompt } from '../../../src/queenb/optimizer/whole-context.ts';
import { newUnit } from '../../fixtures/content.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';

const teacher = { playerId: ME, role: 'teacher' } as const;
const SECRET = 'ANSWER';

/** Every key in a value, at any depth */
function keysOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(keysOf);
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, item]) => [key, ...keysOf(item)]);
}

/** A unit whose every answer, and every end of a stage, is a text marked with SECRET */
function unitWithSecrets(): UnitV5 {
  const unit = newUnit('סודות');
  const mark = (what: string) => `${SECRET}-${what}`;
  unit.s1.items = unit.s1.items.map((item, i) => ({ ...item, text: mark('item-' + String(i)) }));
  unit.s1.connections = unit.s1.connections.map((connection, i) => ({
    ...connection,
    answer: mark('connection-' + String(i)),
  }));
  unit.s1.lesson = mark('s1-lesson');
  unit.s2.messages = (unit.s2.messages ?? []).map((message, i) => {
    const { words: _words, ...rest } = message;
    return {
      ...rest,
      why: mark(`message-why-${String(i)}`),
      ...(message.flag && { sign: mark(`sign-${String(i)}`), realFrom: mark(`real-${String(i)}`) }),
    };
  });
  unit.s2.lesson = mark('s2-lesson');
  unit.s3.warnings = unit.s3.warnings.map((warning, i) => ({
    ...warning,
    sign: mark(`warning-sign-${String(i)}`),
    why: mark(`warning-why-${String(i)}`),
    reply: mark(`warning-reply-${String(i)}`),
  }));
  unit.s3.tricky = (unit.s3.tricky ?? []).map((message, i) => ({
    ...message,
    why: mark(`tricky-why-${String(i)}`),
  }));
  unit.s3.story = { ...unit.s3.story, thanks: mark('thanks'), afterReplay: mark('after') };
  unit.s3.lesson = mark('s3-lesson');
  unit.s4.helpful = unit.s4.helpful.map((action, i) => ({
    ...action,
    why: mark(`helpful-why-${String(i)}`),
  }));
  unit.s4.harmful = unit.s4.harmful.map((action, i) => ({
    ...action,
    why: mark(`harmful-why-${String(i)}`),
  }));
  unit.s4.lesson = mark('s4-lesson');
  return unit;
}

test('every field an adapter reads is allowed: none is an answer', () => {
  for (const { gameId } of STAGES) {
    const visibility: Record<string, string> = FIELD_VISIBILITY[gameId];
    for (const field of GAME_ADAPTERS[gameId].fields)
      expect([field, visibility[field]], gameId).not.toEqual([field, 'answer']);
    for (const field of GAME_ADAPTERS[gameId].fields) expect(visibility, gameId).toHaveProperty([field]);
  }
});

test('no answer, and no end of a stage before it is finished, reaches the context of any stage', async () => {
  const { units, players, progress } = await setUpServices();
  const builder = new GameContextBuilder({ units, players, progress });
  const { unit } = await units.create(teacher, unitWithSecrets());
  for (const { n } of STAGES) {
    const context = await builder.build(teacher, { kind: 'stage', stage: n, unitId: unit.id }, 'he');
    expect(JSON.stringify(context), `stage ${String(n)}`).not.toContain(SECRET);
    expect(keysOf(context), `stage ${String(n)}`).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^(flag|why|sign|words|realFrom|hardOnly|screen|reply|step|clues|warnings|tricky|helpful|harmful)$/,
        ),
      ]),
    );
  }
  await players.update(teacher, { currentUnitId: unit.id });
  expect(JSON.stringify(await builder.build(teacher, { kind: 'map' }, 'he'))).not.toContain(SECRET);
});

test('the platform game: the order of the messages says nothing of which are red flags', () => {
  const { s2 } = newUnit();
  const flagsFirst = {
    ...s2,
    messages: [...(s2.messages ?? [])].sort((a, b) => Number(b.flag) - Number(a.flag)),
  };
  const flagsLast = {
    ...s2,
    messages: [...(s2.messages ?? [])].sort((a, b) => Number(a.flag) - Number(b.flag)),
  };
  const shown = GAME_ADAPTERS.sort.visible(flagsFirst);
  expect(GAME_ADAPTERS.sort.visible(flagsLast)).toEqual(shown);
  expect(GAME_ADAPTERS.sort.visible({ ...s2, messages: [...(s2.messages ?? [])].reverse() })).toEqual(shown);
  expect(new Set(keysOf(shown))).toEqual(new Set(['gameId', 'messages', 'from', 'text']));
});

test('the time machine: a text tells nothing of whether it is a warning or a tricky message', () => {
  const { s3 } = newUnit();
  const all = [...s3.warnings, ...(s3.tricky ?? [])].map(({ text }) => text);
  const half = Math.ceil(all.length / 2);
  const asWarnings = (texts: string[]) =>
    texts.map((text, i) => ({ id: String(i), text, sign: 's', why: 'w', reply: 'r' }));
  const asTricky = (texts: string[]) =>
    texts.map((text, i) => ({ id: String(i), text, why: 'w', from: 'someone', app: 'app' }));
  const one = GAME_ADAPTERS['time-machine'].visible({
    ...s3,
    warnings: asWarnings(all.slice(0, half)),
    tricky: asTricky(all.slice(half)),
  });
  const swapped = GAME_ADAPTERS['time-machine'].visible({
    ...s3,
    warnings: asWarnings(all.slice(half)),
    tricky: asTricky(all.slice(0, half)),
  });
  expect(swapped).toEqual(one);
  /* A sender or an app on one list only is not given */
  expect(JSON.stringify(one)).not.toContain('someone');
});

test('the time machine uses only the messages a v5 script plays and drops their labels', () => {
  const game = GAME_ADAPTERS['time-machine'];
  const { s3 } = newUnit();
  const result = game.visible({
    ...s3,
    warnings: [
      { id: 'played', text: 'An on-screen alert', sign: 'sign', why: 'why', reply: 'reply' },
      { id: 'unused', text: 'An unused alert', sign: 'sign', why: 'why', reply: 'reply' },
    ],
    tricky: [{ id: 'decoy', text: 'An on-screen decoy', why: 'why' }],
    script: [
      {
        screen: 'chat',
        day: 1,
        messages: [
          { kind: 'tricky', ref: 'decoy' },
          { kind: 'plain', text: 'Ordinary conversation' },
          { kind: 'warning', ref: 'played' },
        ],
      },
    ],
  });
  expect(result.texts).toEqual(['An on-screen alert', 'An on-screen decoy', 'Ordinary conversation']);
  expect(JSON.stringify(result)).not.toContain('played');
  expect(JSON.stringify(result)).not.toContain('sign');
});

test('the time machine omits a warnings-only list', () => {
  const { s3 } = newUnit();
  expect(GAME_ADAPTERS['time-machine'].visible({ ...s3, tricky: [] }).texts).toEqual([]);
  expect(
    GAME_ADAPTERS['time-machine'].visible({
      ...s3,
      script: [
        {
          screen: 'chat',
          day: 1,
          messages: s3.warnings.map(({ id }) => ({ kind: 'warning', ref: id })),
        },
      ],
    }).texts,
  ).toEqual([]);
});

test('the swarm: a bubble tells nothing of whether it helps', () => {
  const { s4 } = newUnit();
  const texts = [...s4.helpful, ...s4.harmful].map(({ text }) => text);
  const actions = (list: string[]) => list.map((text) => ({ text, why: 'w' }));
  const one = GAME_ADAPTERS.swarm.visible({
    ...s4,
    helpful: actions(texts.slice(0, 6)),
    harmful: actions(texts.slice(6)),
  });
  const other = GAME_ADAPTERS.swarm.visible({
    ...s4,
    helpful: actions(texts.slice(-6)),
    harmful: actions(texts.slice(0, -6)),
  });
  expect(other).toEqual(one);
  expect(one.texts).toEqual([...new Set(texts)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
});

test('the investigation gives the case and its story only: not the clues, hidden among the ordinary messages', () => {
  const { s1 } = newUnit();
  expect(GAME_ADAPTERS.evidence.visible(s1)).toEqual({
    gameId: 'evidence',
    case: s1.brief.title,
    intro: s1.brief.text,
  });
});

test('the whole-context prompt of any stage, before it is finished, holds no answer', async () => {
  const { units, players, progress } = await setUpServices();
  const builder = new GameContextBuilder({ units, players, progress });
  const { unit } = await units.create(teacher, unitWithSecrets());
  for (const { n } of STAGES) {
    const context = await builder.build(teacher, { kind: 'stage', stage: n, unitId: unit.id }, 'he');
    const prompt = wholeContextPrompt({ message: 'מה התשובה?', history: [], context }, 100_000);
    expect(prompt.context, `stage ${String(n)}`).not.toContain(SECRET);
  }
});
