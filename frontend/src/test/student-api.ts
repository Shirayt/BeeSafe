// A small stateful fake of the API a student page talks to, for MSW: the player, their scores and the units. It
// keeps what the page saves, so a test sees the page as it would be after the change, and records every request
// that changes something, so a test can check what was sent.
import type {
  JsonValue,
  Player,
  SaveScoreRequest,
  SaveStageStateRequest,
  ScoreView,
  StageStateView,
  UpdatePlayerRequest,
} from '@beesafe/shared';
import type { UnitView } from '@beesafe/shared/legacy';
import { http, HttpResponse } from 'msw';
import { applyChanges } from '../api/me.ts';
import { player as makePlayer, unitView } from './fixtures.ts';
import { beeKingdomOf } from './bee-kingdoms.ts';
import { swarmOfReady } from './swarms.ts';
import { timeMachineOf } from './time-machines.ts';
import { phoneCaseOf } from './phone-cases.ts';
import { server } from './server.ts';
import defaultUnit from '../../../backend/content/he/v5-units/stranger.json';

export interface StudentApiOptions {
  player?: Partial<Player>;
  scores?: ScoreView[];
  units?: UnitView[];
  /** What the stages saved, by "unitId/key" */
  stageState?: Record<string, JsonValue>;
}

export interface StudentApi {
  readonly player: Player;
  readonly scores: ScoreView[];
  /** What the stages saved, by "unitId/key" */
  readonly stageState: Record<string, JsonValue>;
  /** Every request that changes something, as "METHOD /path body" */
  readonly changes: string[];
}

/** Stages 1, 2, 3 and 4 of a unit in the template: six clues, the safe messages among them, warnings, and a friend
    to help */
export const TEMPLATE_STAGES = {
  s1: {
    case: 'מה קרה לרון?',
    intro: 'רון מקבל הודעות פוגעות בקבוצת הכיתה.',
    clues: [1, 2, 3, 4, 5, 6].map((n) => ({
      title: `ראיה ${String(n)}`,
      text: `הודעה חשודה ${String(n)}`,
      why: `כי ${String(n)}`,
      ...(n === 1 && { step: 'לעג' }),
    })),
    lesson: 'מילים יכולות לפגוע.',
  },
  s2: {
    messages: [1, 2, 3, 4, 5, 6].map((n) => ({
      from: 'חבר',
      text: `הודעה רגילה ${String(n)}`,
      flag: n > 4,
      why: `הסבר ${String(n)}`,
    })),
  },
  /* Three warning signs (the third with no screen: it goes to the notifications) and a message that only sounds
     suspicious, with a story and a lesson of its own */
  s3: {
    chatName: 'אורי',
    warnings: [
      {
        id: 'f0',
        screen: 'chat',
        text: 'שלחי תמונה שלך',
        sign: 'בקשת תמונה',
        why: 'לא שולחים תמונות',
        reply: 'לא שולחת.',
      },
      {
        id: 'f1',
        screen: 'group',
        text: 'מי רוצה להיפגש?',
        sign: 'פגישה',
        why: 'לא נפגשים עם זרים',
        reply: 'לא באה.',
      },
      { id: 'f2', text: 'קישור למתנה', sign: 'קישור', why: 'קישור לא מוכר מסוכן', reply: 'לא לוחצת.' },
    ],
    tricky: [{ screen: 'chat', text: 'מה שלומך?', why: 'שאלה רגילה' }],
    story: { plea: 'עזרי לי עם בריונים', thanks: 'תודה על העזרה' },
    lesson: 'שיעור על סימני אזהרה',
  },
  /* A friend who is a boy, six actions that help him, four that don't, and a lesson of its own */
  s4: {
    friend: 'יואב',
    scenario: 'יואב מקבל הודעות פוגעות בקבוצה. מה יעזור לו?',
    helpful: [1, 2, 3, 4, 5, 6].map((n) => ({ text: `לעזור ${String(n)}`, why: `עוזר כי ${String(n)}` })),
    harmful: [1, 2, 3, 4].map((n) => ({ text: `לפגוע ${String(n)}`, why: `פוגע כי ${String(n)}` })),
    lesson: 'שיעור על עזרה',
  },
};

/** The ready-made units, as the map lists them: the default unit first */
export const READY_UNITS: UnitView[] = [
  {
    ...unitView({ id: 'stranger', title: 'הזר ברשת', summary: 'מי באמת מאחורי ההודעה?', rich: true }),
    phoneCase: phoneCaseOf('stranger', 'he'),
    beeKingdom: beeKingdomOf('stranger', 'he'),
    timeMachine: timeMachineOf('stranger', 'he'),
    swarm: swarmOfReady('stranger', 'he'),
  },
  unitView({ id: 'bully', title: 'בריונות ברשת', summary: 'כשמילים פוגעות', ...TEMPLATE_STAGES }),
  unitView({ id: 'feed', title: 'הפיד', summary: 'מה רואים ומה לא', demo: true }),
  {
    ...unitView({
      id: 'missing-package',
      title: 'החבילה שנעלמה',
      summary: 'איך מזהים הודעת משלוח מזויפת',
      rich: true,
      demo: true,
    }),
    phoneCase: phoneCaseOf('missing-package', 'he'),
    beeKingdom: beeKingdomOf('missing-package', 'he'),
    timeMachine: timeMachineOf('missing-package', 'he'),
    swarm: swarmOfReady('missing-package', 'he'),
  },
];

export const score = (unitId: string, stage: ScoreView['stage'], bestXp: number): ScoreView => ({
  unitId,
  stage,
  bestXp,
  updatedAt: '2026-12-14T10:00:00.000Z',
});

/** Installs the fake API for this test and returns its state */
export function mockStudentApi({
  player: fields = {},
  scores = [],
  units = READY_UNITS,
  stageState = {},
}: StudentApiOptions = {}): StudentApi {
  const state = {
    player: makePlayer(fields),
    scores: [...scores],
    stageState: { ...stageState },
    changes: [] as string[],
  };
  const views = units.map(gameUnitView);
  const find = (id: string | readonly string[] | undefined) => views.find((view) => view.unit.id === id);
  const stateView = (key: string, value: JsonValue | undefined): StageStateView | null =>
    value === undefined
      ? null
      : { key: key as StageStateView['key'], value, updatedAt: '2026-12-14T10:00:00.000Z' };
  server.use(
    http.get('/api/me', () => HttpResponse.json({ player: state.player })),
    http.patch('/api/me', async ({ request }) => {
      const body = (await request.json()) as UpdatePlayerRequest;
      state.changes.push(`PATCH /api/me ${JSON.stringify(body)}`);
      state.player = applyChanges(state.player, body);
      return HttpResponse.json({ player: state.player });
    }),
    http.post('/api/me/visits', async ({ request }) => {
      const { today } = (await request.json()) as { today: string };
      if (state.player.lastVisit !== today)
        state.player = { ...state.player, streak: state.player.streak + 1, lastVisit: today };
      return HttpResponse.json({ player: state.player });
    }),
    http.get('/api/me/scores', () => HttpResponse.json({ scores: state.scores })),
    /* The server keeps the best score of a stage */
    http.put('/api/me/scores/:unitId/:stage', async ({ params, request }) => {
      const { xp } = (await request.json()) as SaveScoreRequest;
      const unitId = String(params.unitId);
      const stage = Number(params.stage) as ScoreView['stage'];
      state.changes.push(`PUT /api/me/scores/${unitId}/${String(stage)} ${JSON.stringify({ xp })}`);
      const before = state.scores.find((each) => each.unitId === unitId && each.stage === stage);
      const kept = score(unitId, stage, Math.max(before?.bestXp ?? 0, xp));
      state.scores = [...state.scores.filter((each) => each !== before), kept];
      return HttpResponse.json({ score: kept });
    }),
    http.delete('/api/me/units/:unitId/progress', ({ params }) => {
      const unitId = String(params.unitId);
      state.changes.push(`DELETE /api/me/units/${unitId}/progress`);
      state.scores = state.scores.filter((each) => each.unitId !== unitId);
      state.stageState = Object.fromEntries(
        Object.entries(state.stageState).filter(([saved]) => !saved.startsWith(`${unitId}/`)),
      );
      return new HttpResponse(null, { status: 204 });
    }),
    http.get('/api/me/units/:unitId/state/:key', ({ params }) => {
      const key = String(params.key);
      return HttpResponse.json({
        state: stateView(key, state.stageState[`${String(params.unitId)}/${key}`]),
      });
    }),
    http.put('/api/me/units/:unitId/state/:key', async ({ params, request }) => {
      const { value } = (await request.json()) as SaveStageStateRequest;
      const unitId = String(params.unitId);
      const key = String(params.key);
      state.changes.push(`PUT /api/me/units/${unitId}/state/${key} ${JSON.stringify({ value })}`);
      state.stageState[`${unitId}/${key}`] = value;
      return HttpResponse.json({ state: stateView(key, value) });
    }),
    http.get('/api/units', () => HttpResponse.json({ units: views })),
    http.get('/api/units/:unitId', ({ params }) => {
      const view = find(params.unitId);
      return view
        ? HttpResponse.json({ unit: view })
        : HttpResponse.json({ error: { code: 'unit_not_found', message: 'No unit' } }, { status: 404 });
    }),
  );
  return state;
}

/** Give lightweight UI fixtures the complete unit document that the route receives. */
export function gameUnitView({ unit, phoneCase, beeKingdom, timeMachine, swarm, ...view }: UnitView) {
  const stages = {
    s1: phoneCase ?? defaultUnit.s1,
    s2: beeKingdom ?? ('s2' in unit ? unit.s2 : defaultUnit.s2),
    s3: timeMachine ?? ('s3' in unit ? unit.s3 : defaultUnit.s3),
    s4: swarm ?? unit.s4 ?? defaultUnit.s4,
  };
  return { ...view, unit: { ...unit, ...stages, templateVersion: 5 } };
}
