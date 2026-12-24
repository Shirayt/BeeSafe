import { render, screen, waitFor } from '@testing-library/react';
import { Suspense } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { GameMessage } from '../../pages/stage/bee-kingdom/GameMessage.tsx';
import { Feedback } from '../../pages/stage/swarm/Feedback.tsx';
import { QueenBEnding } from '../../pages/stage/kit/QueenBLines.tsx';
import { renderApp, renderWithProviders } from '../../test/render.tsx';
import { mockStudentApi } from '../../test/student-api.ts';
import { BuddyProvider } from './BuddyProvider.tsx';
import { useBuddyListener } from './use-buddy.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.classList.remove('bd-docked');
});

function Heard({ log }: { log: string[] }) {
  useBuddyListener((event) => {
    log.push(event.type);
  });
  return null;
}

test('stage 2’s line tells her whether it was right or wrong, once for each line', () => {
  const log: string[] = [];
  const line = (id: number, kind: 'good' | 'bad') => ({ id, title: 'כותרת', text: 'טקסט', kind, ms: 5000 });
  const { rerender } = render(
    <BuddyProvider>
      <Heard log={log} />
      <GameMessage line={line(1, 'good')} />
    </BuddyProvider>,
  );
  rerender(
    <BuddyProvider>
      <Heard log={log} />
      <GameMessage line={line(2, 'bad')} />
    </BuddyProvider>,
  );
  expect(log).toEqual(['right', 'wrong']);
});

test('stage 4’s line tells her too, but a line that is neither right nor wrong does not', () => {
  const log: string[] = [];
  const line = (id: number, kind: 'good' | 'bad' | '') => ({
    id,
    title: 'כותרת',
    text: 'טקסט',
    kind,
    ms: 5000,
  });
  const { rerender } = render(
    <BuddyProvider>
      <Heard log={log} />
      <Feedback line={line(1, 'bad')} />
    </BuddyProvider>,
  );
  rerender(
    <BuddyProvider>
      <Heard log={log} />
      <Feedback line={line(2, '')} />
    </BuddyProvider>,
  );
  expect(log).toEqual(['wrong']);
});

test('the end of a stage tells her, so she can say she is proud', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const log: string[] = [];
  renderWithProviders(
    <BuddyProvider>
      <Heard log={log} />
      <Suspense fallback={null}>
        <QueenBEnding stars={3} />
      </Suspense>
    </BuddyProvider>,
  );
  await waitFor(() => {
    expect(log).toEqual(['finished']);
  });
});

test('on a phone, in stage 2, 3 or 4, her bee sits in the header, and the page makes room by the CSS class', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/units/stranger/stages/4');
  const bee = await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  expect(bee.closest('.top .bd-slot')).not.toBeNull();
  expect(document.documentElement).toHaveClass('bd-docked');
  await userEvent.setup().click(bee);
  expect(screen.getByRole('dialog', { name: "צ'אט עם QueenB" })).toBeInTheDocument();
});

test('on a phone, on the map, her bee sits in the header, and she is not on her own welcome', async () => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  mockStudentApi({ player: { beeChosen: true } });
  const { unmount } = renderApp('/', { role: 'student' });
  const bee = await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  expect(bee.closest('.top .bd-slot')).not.toBeNull();
  unmount();

  /* Before she is met, the map sends the student to her welcome, where she speaks herself: no second QueenB */
  mockStudentApi({ player: { beeChosen: false } });
  renderApp('/', { role: 'student' });
  expect(await screen.findByRole('tab', { name: 'צבע' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'לדבר עם QueenB' })).not.toBeInTheDocument();
});

test('on a wide screen her bee floats, and is not in the header', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/units/stranger/stages/4');
  const bee = await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  expect(bee.closest('.bd-slot')).toBeNull();
  expect(document.documentElement).not.toHaveClass('bd-docked');
});

test('she is not on a page without her, such as the teacher’s', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/teacher/create-unit');
  await screen.findByRole('heading', { level: 1 });
  expect(screen.queryByRole('button', { name: 'לדבר עם QueenB' })).not.toBeInTheDocument();
});
