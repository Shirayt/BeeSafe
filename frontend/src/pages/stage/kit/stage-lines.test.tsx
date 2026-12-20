import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { queenb as arabicLines } from '../../../content/ar/queenb.ts';
import { queenb } from '../../../content/he/queenb.ts';
import { beeKingdomOf } from '../../../test/bee-kingdoms.ts';
import { phoneCaseOf } from '../../../test/phone-cases.ts';
import { swarmOfReady } from '../../../test/swarms.ts';
import { timeMachineOf } from '../../../test/time-machines.ts';
import { unit } from '../../../test/fixtures.ts';
import { renderWithProviders } from '../../../test/render.tsx';
import { mockStudentApi } from '../../../test/student-api.ts';
import { QueenBOpening } from './QueenBLines.tsx';
import { StageLinesContext, stageLinesOf } from './stage-lines.ts';

const NONE = {};

test('a stage’s lines come from the data the server sent for it, then from the unit’s own stage', () => {
  const sent = { opening: 'פתיחה מהשרת', hints: ['רמז מהשרת'] };
  expect(stageLinesOf(1, unit({ id: 'a' }), { phoneCase: sent as never })).toBe(sent);
  expect(stageLinesOf(4, unit({ id: 'a' }), { swarm: sent as never })).toBe(sent);
  const own = unit({ id: 'b', s2: { hints: ['רמז של היחידה'] } });
  expect(stageLinesOf(2, own, NONE)).toEqual(expect.objectContaining({ hints: ['רמז של היחידה'] }));
  expect(stageLinesOf(3, unit({ id: 'c' }), NONE)).toBeUndefined();
});

test('QueenB opens a stage with its own line, or with the general one for the stage when it has none', async () => {
  mockStudentApi();
  renderWithProviders(
    <StageLinesContext value={{ opening: 'פתיחה של השלב' }}>
      <QueenBOpening stage={2} />
    </StageLinesContext>,
  );
  expect(await screen.findByText('פתיחה של השלב')).toBeInTheDocument();
  expect(screen.queryByText(queenb.stageOpenings[2])).not.toBeInTheDocument();
});

test('a stage with no lines of its own opens with the general line', async () => {
  mockStudentApi();
  renderWithProviders(<QueenBOpening stage={3} />);
  expect(await screen.findByText(queenb.stageOpenings[3])).toBeInTheDocument();
});

const stagesOf = (unitId: string, lang: 'he' | 'ar') => [
  phoneCaseOf(unitId, lang),
  beeKingdomOf(unitId, lang),
  timeMachineOf(unitId, lang),
  swarmOfReady(unitId, lang),
];

test.each(['stranger', 'missing-package'] as const)(
  'every stage of %s has its own opening and hints, in Hebrew and in Arabic',
  (unitId) => {
    for (const lang of ['he', 'ar'] as const) {
      const general = lang === 'he' ? queenb : arabicLines;
      for (const [index, data] of stagesOf(unitId, lang).entries()) {
        /* Stage 3's type has no `opening`: reading it is how the test sees that the data has none */
        const stage: { opening?: string; hints?: string[] } = data;
        const n = (index + 1) as 1 | 2 | 3 | 4;
        /* The time machine opens with its story's plea, so stage 3 has no `opening` */
        if (n !== 3) expect(stage.opening, `${unitId} ${lang} stage ${String(n)} opening`).toBeTruthy();
        else expect(stage.opening).toBeUndefined();
        /* Noa's lines are what the general ones were written from; a new topic has its own */
        if (unitId === 'missing-package') expect(stage.opening).not.toBe(general.stageOpenings[n]);
        expect(stage.hints?.length, `${unitId} ${lang} stage ${String(n)} hints`).toBeGreaterThanOrEqual(2);
        if (unitId === 'missing-package') expect(stage.hints).not.toEqual(general.hints[n]);
      }
    }
  },
);

test('Noa keeps her own lines and Missing Package has its own about parcels', () => {
  expect(phoneCaseOf('stranger', 'he').opening).toBe('בואי נחקור יחד את הטלפון. כל רמז חשוב!');
  expect(swarmOfReady('stranger', 'he').opening).toBe('חברה צריכה אותך. עיניים פתוחות!');
  expect(swarmOfReady('stranger', 'ar').hints).toContain(
    'اسألي نفسك: هل هذا سيساعدها على الشعور بأنها ليست وحدها؟',
  );
  expect(phoneCaseOf('missing-package', 'he').hints?.join(' ')).toContain('חברת המשלוחים');
  expect(timeMachineOf('missing-package', 'he').hints?.join(' ')).toContain('קישור');
  expect(swarmOfReady('missing-package', 'he').opening).toContain('יובל');
});
