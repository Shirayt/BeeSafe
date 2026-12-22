import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';
import { renderApp, testQueryClient } from '../../test/render.tsx';
import { queryKeys } from '../../api/query-keys.ts';
import { server } from '../../test/server.ts';
import { mockStudentApi } from '../../test/student-api.ts';
import { LANG_STORAGE_KEY } from '../../i18n/languages.ts';
import ar from '../../i18n/locales/ar.json';
import he from '../../i18n/locales/he.json';

const text = he.login;
const profile = { playerId: 'student', displayName: 'Test', role: 'student', addressForm: null };
const failure = (status: number) => new HttpResponse(null, { status });
beforeEach(() => {
  server.use(http.get('/api/auth/session', () => failure(401)));
});

test('one card: the logo, QueenB welcoming from her bubble, then the form, its button and the way to help', async () => {
  const user = userEvent.setup();
  renderApp('/login');
  const id = await screen.findByLabelText(text.id);
  const queen = screen.getByRole('img', { name: 'QueenB' });
  const heading = screen.getByRole('heading', { level: 1, name: text.welcome });
  /* QueenB and what she says come before the form */
  expect(queen.compareDocumentPosition(id) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(heading.closest('.says-bubble')).toHaveTextContent(text.queen);
  expect(screen.getByRole('button', { name: text.submit })).toHaveClass('btn');

  const help = screen.getByRole('button', { name: text.helpLink });
  expect(help).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText(text.help)).not.toBeVisible();
  await user.click(help);
  expect(help).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText(text.help)).toBeVisible();
});

test('a failed focus check and a subsequent retry preserve typing and focus', async () => {
  const queryClient = testQueryClient();
  const user = userEvent.setup();
  renderApp('/login', { queryClient });
  const id = await screen.findByLabelText(text.id);
  expect(screen.getByRole('heading')).not.toHaveFocus();
  const password = screen.getByLabelText(text.password);
  await user.type(id, '000000001');
  await user.type(password, 'example');
  server.use(http.get('/api/auth/session', () => failure(503), { once: true }));
  for (const status of ['error', 'success']) {
    window.dispatchEvent(new Event('visibilitychange'));
    await waitFor(() => {
      expect(queryClient.getQueryState(queryKeys.session)?.status).toBe(status);
    });
    expect(screen.getByLabelText(text.id)).toHaveValue('000000001');
    expect(screen.getByLabelText(text.password)).toHaveValue('example');
    expect(password).toHaveFocus();
  }
});

test('a session that ended says so, with the focus on the welcome', async () => {
  renderApp('/login?expired=1');
  expect(await screen.findByText(text.expired)).toHaveAttribute('role', 'status');
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
});

test.each([
  [400, text.badRequest],
  [401, text.denied],
  [429, text.limited],
  [503, text.unavailable],
] as const)('login handles %i', async (status, message) => {
  server.use(http.post('/api/auth/login', () => failure(status)));
  const user = userEvent.setup();
  renderApp('/login');
  const id = await screen.findByLabelText(text.id);
  await user.type(id, '000000001');
  await user.type(screen.getByLabelText(text.password), 'example');
  await user.click(screen.getByRole('button', { name: text.submit }));
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  if (status === 401) expect(id).toHaveAccessibleDescription(text.hint + ' ' + message);
});

test('while signing in the button says so and takes no second press', async () => {
  let requests = 0;
  server.use(
    http.post('/api/auth/login', async () => {
      requests += 1;
      await delay(200);
      return failure(401);
    }),
  );
  const user = userEvent.setup();
  renderApp('/login');
  await user.type(await screen.findByLabelText(text.id), '000000001');
  await user.type(screen.getByLabelText(text.password), 'example');
  await user.click(screen.getByRole('button', { name: text.submit }));
  const busy = screen.getByRole('button', { name: text.busy });
  expect(busy).toBeDisabled();
  expect(busy).toHaveAttribute('aria-busy', 'true');
  await user.click(busy);
  expect(await screen.findByRole('alert')).toHaveTextContent(text.denied);
  expect(requests).toBe(1);
});

test('an unavailable session check offers retry instead of treating the visitor as signed out', async () => {
  server.use(http.get('/api/auth/session', () => failure(503), { once: true }));
  const user = userEvent.setup();
  renderApp('/login');
  expect(await screen.findByRole('alert')).toHaveTextContent(text.unavailable);
  await user.click(screen.getByRole('button', { name: text.retry }));
  expect(await screen.findByLabelText(text.id)).toHaveAccessibleDescription(text.hint);
});

test('a first sign-in goes on to QueenB’s welcome; a student who chose before goes home', async () => {
  server.use(http.get('/api/auth/session', () => HttpResponse.json(profile)));
  const { router, unmount } = renderApp('/login');
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/welcome');
  });
  unmount();

  mockStudentApi({ player: { beeChosen: true } });
  server.use(http.get('/api/auth/session', () => HttpResponse.json({ ...profile, addressForm: 'feminine' })));
  const again = renderApp('/login');
  await waitFor(() => {
    expect(again.router.state.location.pathname).toBe('/');
  });
});

describe('the language', () => {
  test('Hebrew and Arabic only; Arabic changes the whole site and is kept, and Hebrew comes back', async () => {
    const user = userEvent.setup();
    renderApp('/login');
    const select = await screen.findByRole('combobox', { name: he.common.language });
    expect([...select.querySelectorAll('option')].map((option) => option.value)).toEqual(['he', 'ar']);
    await user.selectOptions(select, 'ar');
    expect(await screen.findByLabelText(ar.login.id)).toBeVisible();
    expect(screen.getByText(ar.login.queen)).toBeVisible();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('ar');

    await user.selectOptions(screen.getByRole('combobox', { name: ar.common.language }), 'he');
    expect(await screen.findByLabelText(text.id)).toBeVisible();
    expect(document.documentElement).toHaveAttribute('lang', 'he');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('he');
  });

  test('the look switches between light and dark from the top of the page', async () => {
    const user = userEvent.setup();
    renderApp('/login');
    await user.click(await screen.findByRole('button', { name: he.common.theme.toDark }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(screen.getByRole('button', { name: he.common.theme.toLight }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
