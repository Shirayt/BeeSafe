import { GAME_GUIDES, isRichUnit, LIMITS, type StoredUnit, type Unit, type UserRole } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import type { StageContext } from '../../../src/queenb/context/game-context.ts';
import type { Account } from '../../../src/repositories/education.ts';
import { STUDENT } from '../../fixtures/app.ts';
import { content, newUnit } from '../../fixtures/content.ts';
import { ME, OTHER, setUpServices } from '../../fixtures/services.ts';

const teacher = { playerId: ME, role: 'teacher' } as const satisfies { playerId: string; role: UserRole };
const otherTeacher = { playerId: OTHER, role: 'teacher' } as const;
const student = { playerId: STUDENT, role: 'student' } as const;

async function setUp() {
  const services = await setUpServices();
  await services.repositories.players.findOrCreate(STUDENT);
  const builder = new GameContextBuilder({
    units: services.units,
    players: services.players,
    progress: services.progress,
  });
  /** Assigns the unit to STUDENT's class */
  async function assign(unitId: string) {
    const { organizations, classes, memberships, assignments } = services.repositories;
    const organization = await organizations.create({ name: 'School', type: 'school' });
    const classroom = await classes.create({
      organizationId: organization.id,
      name: 'A',
      academicYear: null,
    });
    await memberships.join(classroom.id, STUDENT);
    await assignments.createMany({ classIds: [classroom.id], unitId, assignedBy: ME, dueAt: null });
  }
  return { ...services, builder, assign };
}

const ready = (id: string, lang = 'he'): StoredUnit => {
  const record =
    lang === 'he'
      ? content.units.find(({ unit }) => unit.id === id)
      : content.unitTranslations.find(({ unit }) => unit.id === id && unit.lang === lang);
  if (!record) throw new Error(`No ready unit ${id} in ${lang}`);
  return record.unit;
};
const templateUnit = (id: string, lang = 'he'): Unit => ready(id, lang) as Unit;

const stageOf = (stage: StageContext | null): StageContext => {
  if (!stage) throw new Error('No stage in the context');
  return stage;
};

test('in the closet the context is only the place', async () => {
  const { builder } = await setUp();
  expect(await builder.build(teacher, { kind: 'closet' }, 'he')).toEqual({
    place: 'closet',
    guidesLang: 'he',
    unit: null,
    stage: null,
    addressForm: null,
  });
});

test('the address form is the one the player chose, read on the server; none without an account', async () => {
  const services = await setUpServices();
  const accounts = {
    find: (playerId: string) =>
      Promise.resolve(playerId === ME ? ({ addressForm: 'masculine' } as Account) : null),
  };
  const builder = new GameContextBuilder({ ...services, accounts });
  expect((await builder.build(teacher, { kind: 'closet' }, 'he')).addressForm).toBe('masculine');
  expect((await builder.build(otherTeacher, { kind: 'closet' }, 'he')).addressForm).toBe(null);
});

test('on the map: the current unit, every stage with its name and goal, and which are finished', async () => {
  const { builder, players, progress } = await setUp();
  /* No current unit: the default one */
  const first = await builder.build(teacher, { kind: 'map' }, 'he');
  expect(first.unit).toMatchObject({ id: 'stranger', title: ready('stranger').title, lang: 'he' });
  expect(first.unit?.stages.map(({ name, goal, done }) => ({ name, goal, done }))).toEqual(
    GAME_GUIDES.he.stages.map(({ name, goal }) => ({ name, goal, done: false })),
  );
  expect(first.stage).toBeNull();

  await players.update(teacher, { currentUnitId: 'bully' });
  await progress.saveScore(teacher, 'bully', 1, 30);
  await progress.saveScore(teacher, 'bully', 3, 20);
  await progress.saveScore(teacher, 'share', 2, 20);
  const map = await builder.build(teacher, { kind: 'map' }, 'he');
  expect(map.unit?.id).toBe('bully');
  expect(map.unit?.stages.map(({ n, gameId, done }) => [n, gameId, done])).toEqual([
    [1, 'evidence', true],
    [2, 'sort', false],
    [3, 'time-machine', true],
    [4, 'swarm', false],
  ]);
});

test('a ready-made unit in the template: each game as the unit has it, with the shared hints when it has none', async () => {
  const { builder } = await setUp();
  const unit = templateUnit('bully');
  const at = async (stage: 1 | 2 | 3 | 4) =>
    stageOf((await builder.build(teacher, { kind: 'stage', stage, unitId: 'bully' }, 'he')).stage);

  const evidence = await at(1);
  expect(evidence).toMatchObject({
    n: 1,
    gameId: 'evidence',
    name: GAME_GUIDES.he.stages[0]?.name,
    done: false,
  });
  expect(evidence.visible).toEqual({ gameId: 'evidence', case: unit.s1.case, intro: unit.s1.intro });
  expect(evidence.instructions).toEqual([
    GAME_GUIDES.he.games.evidence.template.instructions,
    GAME_GUIDES.he.games.evidence.template.mission,
  ]);
  expect(evidence.hints).toEqual(GAME_GUIDES.he.hints.template[1]);

  const sort = await at(2);
  expect(sort.instructions).toEqual([GAME_GUIDES.he.games.sort.brief.text]);
  expect(sort.visible?.gameId === 'sort' && sort.visible.messages).toEqual(
    unit.s2.messages
      .slice(0, LIMITS.messages[1])
      .map(({ from, text }) => ({ from, text }))
      .sort((a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : 0)),
  );

  const timeMachine = await at(3);
  expect(timeMachine.visible).toMatchObject({ gameId: 'time-machine', chatName: unit.s3.chatName });
  expect(timeMachine.visible?.gameId === 'time-machine' && timeMachine.visible.texts.sort()).toEqual(
    [...unit.s3.warnings.map(({ text }) => text), ...(unit.s3.tricky ?? []).map(({ text }) => text)].sort(),
  );

  const swarm = await at(4);
  expect(swarm.visible).toMatchObject({
    gameId: 'swarm',
    friend: unit.s4.friend,
    scenario: unit.s4.scenario,
  });
  expect(swarm.visible?.gameId === 'swarm' && swarm.visible.texts).toHaveLength(
    unit.s4.helpful.length + unit.s4.harmful.length,
  );
  /* {friend} is the unit's friend */
  expect(swarm.instructions[0]).toContain(unit.s4.friend);
  expect(swarm.instructions.join()).not.toContain('{friend}');
});

test('the rich unit: no content for the stages the client holds, its own instructions and hints, and its stage 4', async () => {
  const { builder } = await setUp();
  const stranger = ready('stranger');
  expect(isRichUnit(stranger)).toBe(true);
  const at = async (stage: 1 | 2 | 3 | 4) =>
    stageOf((await builder.build(teacher, { kind: 'stage', stage, unitId: 'stranger' }, 'he')).stage);
  const first = await at(1);
  expect(first.visible).toBeNull();
  expect(first.instructions).toEqual(GAME_GUIDES.he.games.evidence.rich.steps);
  expect(first.hints).toEqual(GAME_GUIDES.he.hints.rich[1]);
  expect((await at(3)).visible).toBeNull();
  const fourth = await at(4);
  expect(fourth.hints).toEqual(GAME_GUIDES.he.hints.rich['stage-4']);
  expect(fourth.visible).toMatchObject({ gameId: 'swarm', friend: stranger.s4?.friend });
});

test('the unit "feed" has its own stage 1 page, and its instructions', async () => {
  const { builder } = await setUp();
  const first = stageOf(
    (await builder.build(teacher, { kind: 'stage', stage: 1, unitId: 'feed' }, 'he')).stage,
  );
  expect(first.instructions).toEqual([GAME_GUIDES.he.games.evidence.feed.mission]);
});

test('a teacher’s unit: its own hints, in the language it was written in, whatever the page’s language', async () => {
  const { builder, units } = await setUp();
  const written = newUnit('יחידה של מורה');
  written.s2.hints = ['רמז של המורה'];
  const { unit } = await units.create(ME, written);
  const context = await builder.build(teacher, { kind: 'stage', stage: 2, unitId: unit.id }, 'ar');
  expect(context.guidesLang).toBe('ar');
  expect(context.unit).toMatchObject({ title: 'יחידה של מורה', lang: 'he' });
  expect(stageOf(context.stage)).toMatchObject({
    name: GAME_GUIDES.ar.stages[1]?.name,
    instructions: [GAME_GUIDES.ar.games.sort.brief.text],
    hints: ['רמז של המורה'],
  });
});

test('languages: a ready-made unit in Arabic with the Arabic guides; another language gets the Hebrew guides', async () => {
  const { builder } = await setUp();
  const arabic = await builder.build(teacher, { kind: 'stage', stage: 4, unitId: 'bully' }, 'ar');
  expect(arabic.guidesLang).toBe('ar');
  expect(arabic.unit).toMatchObject({ title: templateUnit('bully', 'ar').title, lang: 'ar' });
  expect(stageOf(arabic.stage)).toMatchObject({
    name: GAME_GUIDES.ar.stages[3]?.name,
    hints: GAME_GUIDES.ar.hints.template[4],
  });
  expect(arabic.stage?.visible).toMatchObject({ friend: templateUnit('bully', 'ar').s4.friend });

  const english = await builder.build(teacher, { kind: 'stage', stage: 4, unitId: 'bully' }, 'en');
  expect(english.guidesLang).toBe('he');
  expect(english.unit?.lang).toBe('he');
  expect(english.stage?.name).toBe(GAME_GUIDES.he.stages[3]?.name);
});

test('the lesson is given only once the stage is finished', async () => {
  const { builder, progress } = await setUp();
  const place = { kind: 'stage', stage: 1, unitId: 'bully' } as const;
  const before = stageOf((await builder.build(teacher, place, 'he')).stage);
  expect(before.done).toBe(false);
  expect(before).not.toHaveProperty('lesson');
  await progress.saveScore(teacher, 'bully', 1, 30);
  const after = stageOf((await builder.build(teacher, place, 'he')).stage);
  expect(after).toMatchObject({ done: true, lesson: templateUnit('bully').s1.lesson });
});

test('authorization: a student only in an assigned unit, a teacher not in another teacher’s private unit', async () => {
  const { builder, units, assign } = await setUp();
  const place = { kind: 'stage', stage: 2, unitId: 'bully' } as const;
  await expect(builder.build(student, place, 'he')).rejects.toMatchObject({
    status: 404,
    code: 'unit_not_found',
  });
  /* On the map the default unit, not assigned, is left out rather than refused */
  expect((await builder.build(student, { kind: 'map' }, 'he')).unit).toBeNull();

  const { unit } = await units.create(OTHER, newUnit('פרטית'));
  await expect(
    builder.build(teacher, { kind: 'stage', stage: 1, unitId: unit.id }, 'he'),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    builder.build(teacher, { kind: 'stage', stage: 1, unitId: 'no-such-unit' }, 'he'),
  ).rejects.toMatchObject({ status: 404 });
  expect(
    (await builder.build(otherTeacher, { kind: 'stage', stage: 1, unitId: unit.id }, 'he')).unit?.id,
  ).toBe(unit.id);

  await assign('bully');
  expect((await builder.build(student, place, 'he')).unit?.id).toBe('bully');
});

test('students and teachers get the same context: a teacher sees no more', async () => {
  const { builder, assign } = await setUp();
  await assign('share');
  for (const stage of [1, 2, 3, 4] as const) {
    const place = { kind: 'stage', stage, unitId: 'share' } as const;
    expect(await builder.build(student, place, 'he')).toEqual(await builder.build(teacher, place, 'he'));
  }
});
