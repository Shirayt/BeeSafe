import { act, screen } from '@testing-library/react';
import { Suspense, useEffect } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { queenb } from '../../content/he/queenb.ts';
import { renderWithProviders } from '../../test/render.tsx';
import { unit } from '../../test/fixtures.ts';
import { mockStudentApi } from '../../test/student-api.ts';
import { Buddy } from './Buddy.tsx';
import { BuddyProvider } from './BuddyProvider.tsx';
import type { BuddyEvent } from './buddy-bus.ts';
import { useBuddyReport, useBuddyStagePlace } from './use-buddy.ts';

/* What a page tells her, and how she reacts: the pages send events, the bee listens */

const STRANGER = unit({ id: 'stranger', rich: true });
const page: { report: (event: BuddyEvent) => void } = { report: () => undefined };

function Page() {
  useBuddyStagePlace(STRANGER, 2);
  const report = useBuddyReport();
  useEffect(() => {
    page.report = report;
  }, [report]);
  return null;
}

async function render() {
  mockStudentApi({ player: { beeChosen: true } });
  renderWithProviders(
    <BuddyProvider>
      <Suspense fallback={null}>
        <Page />
        <Buddy />
      </Suspense>
    </BuddyProvider>,
  );
  await screen.findByRole('button', { name: 'לדבר עם QueenB' });
}
const tell = (event: BuddyEvent) => {
  act(() => {
    page.report(event);
  });
};

afterEach(() => {
  vi.restoreAllMocks();
});

test('one wrong line is not enough for a hint; the second gives the stage’s first hint', async () => {
  await render();
  tell({ type: 'wrong' });
  expect(screen.queryByText('רמז מ־QueenB')).not.toBeInTheDocument();
  tell({ type: 'wrong' });
  expect(screen.getByText('רמז מ־QueenB')).toBeInTheDocument();
  expect(screen.getByText(queenb.hints[2][0] ?? '')).toBeInTheDocument();
  expect(screen.getByText('לחצי עליי לעוד עזרה')).toBeInTheDocument();
});

test('a hint comes at most once in twenty seconds', async () => {
  await render();
  tell({ type: 'wrong' });
  tell({ type: 'wrong' });
  expect(screen.getByText(queenb.hints[2][0] ?? '')).toBeInTheDocument();
  tell({ type: 'wrong' });
  tell({ type: 'wrong' });
  expect(screen.queryByText(queenb.hints[2][1] ?? '')).not.toBeInTheDocument();
});

test('a right line is praised one time in four', async () => {
  await render();
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  tell({ type: 'right' });
  expect(document.querySelector('.bd-say')).toBeNull();
  vi.spyOn(Math, 'random').mockReturnValue(0.1);
  tell({ type: 'right' });
  expect(document.querySelector('.bd-say')?.textContent).toBe(queenb.praise[0]);
});

test('at the end of a stage she says so, and a question from the page is said as a hint', async () => {
  await render();
  tell({ type: 'finished' });
  expect(screen.getByText(queenb.stageFinished)).toBeInTheDocument();
  tell({ type: 'say', text: 'מה נרצה לגלות?', expression: 'think' });
  expect(screen.getByText('מה נרצה לגלות?')).toHaveClass('bd-say', 'hint');
});
