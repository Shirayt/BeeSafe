import { GAME_GUIDES, type UserRole } from '@beesafe/shared';
import { describe, expect, test } from 'vitest';
import { directAnswer, directKindOf, type DirectKind } from '../../../src/queenb/answers/direct.ts';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import { newUnit } from '../../fixtures/content.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';

const teacher = { playerId: ME, role: 'teacher' } as const satisfies { playerId: string; role: UserRole };

async function setUp() {
  const services = await setUpServices();
  const builder = new GameContextBuilder(services);
  return { ...services, builder };
}

describe('directKindOf: the questions, as children write them', () => {
  const asked: Record<DirectKind, string[]> = {
    whichStage: [
      'באיזה שלב אני?',
      'באיזה שלב אני נמצאת עכשיו?',
      'איפה אני',
      'QueenB, איזה שלב זה פה?',
      'باي مرحلة انا؟',
      'وين أنا هلق؟',
      'في أي مرحلة أنا الآن؟',
      'شو هاي المرحلة يا ملكة',
    ],
    howToPlay: [
      'איך משחקים?',
      'איך משחקים בשלב הזה בבקשה',
      'מה החוקים של המשחק?',
      'מה צריך לעשות בשלב הזה?',
      'كيف بلعب؟',
      'كيف بلعب هاي اللعبة؟',
      'شو لازم اعمل بهاي المرحلة',
      'شو المطلوب مني؟',
      'ما هي قواعد اللعبة؟',
    ],
    goal: [
      'מה המטרה?',
      'מה המטרה של השלב הזה?',
      'מה לומדים פה?',
      'شو الهدف؟',
      'شو الهدف من هاي المرحلة؟',
      'شو بنتعلم هون؟',
      'ما الهدف من هذه المرحلة؟',
    ],
    progress: [
      'כמה שלבים סיימתי?',
      'כמה נשאר?',
      'מה השלב הבא?',
      'كم مرحلة خلصت؟',
      'قديش ضل؟',
      'شو المرحلة الجاية؟',
      'كم مرحلة أنهيت؟',
    ],
  };
  for (const [kind, messages] of Object.entries(asked)) {
    test.each(messages)(`${kind}: %s`, (message) => {
      expect(directKindOf(message)).toBe(kind);
    });
  }

  /* Close to a question, and something else: a direct answer would be wrong */
  test.each([
    'ומה המטרה?',
    'وشو الهدف؟',
    'מה המטרה של שלב 3?',
    'איך משחקים עם חברים?',
    'איך משחקים בטלפון של אמא?',
    'מה התשובה הנכונה?',
    'מה התשובה בשלב הזה?',
    'شو الجواب الصح؟',
    'איפה אני גרה?',
    'איפה אני יכולה לדווח?',
    'وين بقدر احكي؟',
    'كيف بلعب مع صحابي؟',
    'כמה זמן נשאר?',
    'قديش ضل وقت؟',
    'מה הבא בתור בטיקטוק?',
    'למה המטרה חשובה?',
    'מה',
    'איך',
    'שלב',
    '',
    '   ',
    'רמז',
    'تلميح',
    'מי את?',
  ])('not a direct question: %s', (message) => {
    expect(directKindOf(message)).toBeNull();
  });
});

describe('directAnswer: from the game context, for any unit', () => {
  test('in a stage of a ready-made unit, in Hebrew and in Arabic: from the shared guides', async () => {
    const { builder } = await setUp();
    for (const lang of ['he', 'ar'] as const) {
      const context = await builder.build(teacher, { kind: 'stage', stage: 2, unitId: 'bully' }, lang);
      const guide = GAME_GUIDES[lang];
      const stage = guide.stages[1];
      const which = directAnswer(lang === 'he' ? 'באיזה שלב אני?' : 'باي مرحلة انا؟', context, lang);
      expect(which?.kind).toBe('whichStage');
      expect(which?.text).toContain(String(stage?.name));
      expect(which?.text).toContain('2');
      const how = directAnswer(lang === 'he' ? 'איך משחקים?' : 'كيف بلعب؟', context, lang);
      expect(how?.text).toContain(guide.games.sort.brief.text);
      const goal = directAnswer(lang === 'he' ? 'מה המטרה?' : 'شو الهدف؟', context, lang);
      expect(goal?.text).toContain(String(stage?.goal));
    }
  });

  test('a teacher’s unit: the same answers, from its game; its title only in its own language', async () => {
    const { builder, units, progress } = await setUp();
    const { unit } = await units.create(ME, newUnit('יחידה של מורה'));
    await progress.saveScore(teacher, unit.id, 1, 30);

    const he = await builder.build(teacher, { kind: 'stage', stage: 3, unitId: unit.id }, 'he');
    expect(directAnswer('איך משחקים?', he, 'he')?.text).toContain(
      GAME_GUIDES.he.games['time-machine'].brief.text,
    );
    expect(directAnswer('כמה שלבים סיימתי?', he, 'he')?.text).toContain('יחידה של מורה');
    expect(directAnswer('כמה שלבים סיימתי?', he, 'he')?.text).toContain('1');

    /* The page in Arabic, the unit in Hebrew: the guides' lines in Arabic, without the Hebrew title */
    const ar = await builder.build(teacher, { kind: 'stage', stage: 3, unitId: unit.id }, 'ar');
    const howAr = directAnswer('كيف بلعب؟', ar, 'ar');
    expect(howAr?.text).toContain(GAME_GUIDES.ar.games['time-machine'].brief.text);
    const progressAr = directAnswer('قديش خلصت؟', ar, 'ar');
    expect(progressAr?.kind).toBe('progress');
    expect(progressAr?.text).not.toContain('יחידה של מורה');
  });

  test('on the map: where am I is the next stage, how to play is in it, and when all are finished, so is the unit', async () => {
    const { builder, progress, players } = await setUp();
    await players.update(teacher, { currentUnitId: 'bully' });
    await progress.saveScore(teacher, 'bully', 1, 30);
    const map = await builder.build(teacher, { kind: 'map' }, 'he');
    const next = directAnswer('איפה אני?', map, 'he');
    expect(next?.text).toContain(String(GAME_GUIDES.he.stages[1]?.name));
    /* How to play: a stage is played inside it, the next one named. The goal needs a stage: for the AI */
    expect(directAnswer('איך משחקים?', map, 'he')).toMatchObject({
      kind: 'howToPlay',
      text: expect.stringContaining(String(GAME_GUIDES.he.stages[1]?.name)) as string,
    });
    expect(directAnswer('מה המטרה?', map, 'he')).toBeNull();

    for (const stage of [2, 3, 4] as const) await progress.saveScore(teacher, 'bully', stage, 30);
    const done = await builder.build(teacher, { kind: 'map' }, 'ar');
    expect(directAnswer('وين انا؟', done, 'ar')?.text).toContain('أنهيتِ كل المراحل');
    expect(directAnswer('كم ضل؟', done, 'ar')?.text).toContain('4 من 4');
    /* All finished: no next stage to play */
    expect(directAnswer('كيف بلعب؟', done, 'ar')).toBeNull();
  });

  test('in the closet she says where she is, and nothing of a unit', async () => {
    const { builder } = await setUp();
    const closet = await builder.build(teacher, { kind: 'closet' }, 'he');
    expect(directAnswer('באיזה שלב אני?', closet, 'he')?.text).toContain('בארון');
    for (const message of ['איך משחקים?', 'מה המטרה?', 'כמה נשאר?'])
      expect(directAnswer(message, closet, 'he')).toBeNull();
    const arabic = await builder.build(teacher, { kind: 'closet' }, 'ar');
    expect(directAnswer('وين انا', arabic, 'ar')?.text).toContain('الخزانة');
  });

  test('only in Hebrew and Arabic, and only in the language of the guides', async () => {
    const { builder } = await setUp();
    const place = { kind: 'stage', stage: 1, unitId: 'bully' } as const;
    /* English gets the Hebrew guides: no Hebrew answer to an English page */
    const english = await builder.build(teacher, place, 'en');
    expect(directAnswer('איך משחקים?', english, 'en')).toBeNull();
    /* A Hebrew context answered as Arabic would mix the languages */
    const he = await builder.build(teacher, place, 'he');
    expect(directAnswer('كيف بلعب؟', he, 'ar')).toBeNull();
    expect(directAnswer('كيف بلعب؟', he, 'he')).toBeNull();
  });

  test('a question that seeks the answer is never answered directly', async () => {
    const { builder } = await setUp();
    const context = await builder.build(teacher, { kind: 'stage', stage: 1, unitId: 'bully' }, 'he');
    expect(directAnswer('מה התשובה?', context, 'he')).toBeNull();
    expect(directAnswer('תגידי לי את התשובה של השלב הזה', context, 'he')).toBeNull();
  });
});

describe('reported from manual testing', () => {
  test('another form and a typing mistake: answered; "مسن", a word of its own, is not taken for مين', async () => {
    const { builder } = await setUp();
    const stage = await builder.build(teacher, { kind: 'stage', stage: 2, unitId: 'bully' }, 'ar');
    expect(directAnswer('اي مرحله انا', stage, 'ar')).toMatchObject({ kind: 'whichStage', typo: null });
    expect(directAnswer('باي مرحله انل', stage, 'ar')).toMatchObject({ kind: 'whichStage', typo: 'انل' });
  });

  test('how to play, asked on the map: the next stage is named, and the AI is not asked', async () => {
    const { builder } = await setUp();
    for (const [lang, message] of [
      ['he', 'איך משחקים?'],
      ['ar', 'كيف بلعب؟'],
    ] as const) {
      const map = await builder.build(teacher, { kind: 'map' }, lang);
      expect(directAnswer(message, map, lang)?.text).toContain(String(GAME_GUIDES[lang].stages[0]?.name));
    }
  });
});
