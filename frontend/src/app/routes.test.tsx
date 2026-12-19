import { beeKingdomOf } from '../test/bee-kingdoms.ts';
import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import { unitView } from '../test/fixtures.ts';
import { renderApp } from '../test/render.tsx';
import { server } from '../test/server.ts';
import { mockStudentApi } from '../test/student-api.ts';

const titleIs = async (title: string) => {
  await waitFor(() => {
    expect(document.title).toBe(title);
  });
};

test('/ is the map, with its title and its styles', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/');
  await titleIs('BeeSafe · המסלול שלי');
  /* base, student and theme, then the map's own two (QueenB's bee brings hers when she has loaded) */
  const sheets = [...document.head.querySelectorAll('style[data-page-style]')].filter(
    (style) => !style.textContent.includes('.bdp-h'),
  );
  expect(sheets).toHaveLength(5);
});

test('the closet and each teacher page have their route', async () => {
  mockStudentApi();
  /* The feed page shows its posts with its title */
  server.use(http.get('/api/feed', () => HttpResponse.json({ posts: [] })));
  for (const [path, title] of [
    ['/teacher/create-unit', 'BeeSafe · יצירת יחידה'],
    ['/teacher/dashboard', 'BeeSafe · ממשק מורים'],
    ['/teacher/feed', 'BeeSafe · פיד אנשי חינוך'],
    ['/closet', 'BeeSafe · הארון של QueenB'],
  ] as const) {
    const { unmount } = renderApp(path);
    await titleIs(title);
    unmount();
  }
});

test('a stage loads its unit and shows it in the stage header', async () => {
  mockStudentApi();
  server.use(
    http.get('/api/units/bully', () =>
      /* A rich unit comes with its Bee Kingdom, as the server sends it */
      HttpResponse.json({
        unit: {
          ...unitView({ id: 'bully', title: 'בריונות', rich: true }),
          beeKingdom: beeKingdomOf('stranger', 'he'),
        },
      }),
    ),
  );
  renderApp('/units/bully/stages/2');
  expect(await screen.findByRole('heading', { level: 1, name: 'יחידה: בריונות' })).toBeInTheDocument();
  await titleIs('שלב 2 · ממלכת הדבורה');
});

test('an address with no page, a stage that does not exist and a unit that does not are the not-found page', async () => {
  server.use(
    http.get('/api/units/nope', () =>
      HttpResponse.json({ error: { code: 'unit_not_found', message: 'There is no unit' } }, { status: 404 }),
    ),
  );
  for (const path of ['/no/such/page', '/units/bully/stages/6', '/units/nope/stages/1']) {
    const { unmount } = renderApp(path);
    expect(await screen.findByRole('heading', { name: 'הדף לא נמצא' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveClass('status-page');
    expect(screen.getByRole('link', { name: 'חזרה למפה' })).toHaveAttribute('href', '/');
    unmount();
  }
});

test('when the API fails, the page says that something went wrong and offers to reload', async () => {
  server.use(
    http.get('/api/units/bully', () =>
      HttpResponse.json({ error: { code: 'internal_error', message: 'x' } }, { status: 500 }),
    ),
  );
  renderApp('/units/bully/stages/1');
  expect(await screen.findByRole('alert')).toHaveTextContent('משהו השתבש');
  expect(screen.getByRole('button', { name: 'טעינה מחדש' })).toBeInTheDocument();
});
