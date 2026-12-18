import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test } from 'vitest';
import { renderApp, testQueryClient } from '../../test/render.tsx';
import { queryKeys } from '../../api/query-keys.ts';
import { server } from '../../test/server.ts';
import { LANG_STORAGE_KEY } from '../../i18n/languages.ts';
import ar from '../../i18n/locales/ar.json';
import he from '../../i18n/locales/he.json';
import en from '../../i18n/locales/en.json';

const text = he.login;
const profile = { playerId: 'student', displayName: 'Test', role: 'student', addressForm: null };
const failure = (status: number) => new HttpResponse(null, { status });
beforeEach(() => {
  server.use(http.get('/api/auth/session', () => failure(401)));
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

test('a focus check that discovers expiry explains the change and focuses login', async () => {
  server.use(http.get('/api/auth/session', () => HttpResponse.json(profile), { once: true }));
  renderApp('/login');
  expect(await screen.findByText(text.prompt)).not.toHaveFocus();
  expect(screen.queryByText(text.cancel)).not.toBeInTheDocument();
  window.dispatchEvent(new Event('visibilitychange'));
  expect(await screen.findByText(text.expired)).toBeVisible();
  expect(screen.getByRole('heading')).toHaveFocus();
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

test('an unavailable session check offers retry instead of treating the visitor as signed out', async () => {
  server.use(http.get('/api/auth/session', () => failure(503), { once: true }));
  const user = userEvent.setup();
  renderApp('/login');
  expect(await screen.findByRole('alert')).toHaveTextContent(text.unavailable);
  await user.click(screen.getByRole('button', { name: text.retry }));
  expect(await screen.findByLabelText(text.id)).toHaveAccessibleDescription(text.hint);
});

test('a restored session lets a teacher edit the preference, retry a failed save and sign out', async () => {
  const account = { ...profile, role: 'teacher', addressForm: 'neutral' };
  server.use(
    http.get('/api/auth/session', () => HttpResponse.json(account)),
    http.put('/api/me/address-form', () => failure(503), { once: true }),
    http.put('/api/me/address-form', () => HttpResponse.json({ ...account, addressForm: 'feminine' })),
    http.post('/api/auth/logout', () => failure(204)),
  );
  const user = userEvent.setup();
  renderApp('/account');
  await user.click(await screen.findByText(text.settings));
  await user.click(screen.getByText(text.cancel));
  expect(screen.getByText(text.account)).toBeVisible();
  await user.click(screen.getByText(text.settings));
  await user.click(screen.getByText(text.feminine));
  expect(await screen.findByRole('alert')).toHaveTextContent(text.failed);
  await user.click(screen.getByText(text.feminine));
  await user.click(await screen.findByText(text.settings));
  expect(screen.getByText(text.feminine)).toHaveAttribute('aria-pressed', 'true');
  server.use(http.get('/api/auth/session', () => failure(401)));
  await user.click(screen.getByText(text.logout));
  expect(await screen.findByLabelText(text.id)).toHaveValue('');
});

test('expiry while saving returns to a fresh login form', async () => {
  server.use(
    http.get('/api/auth/session', () => HttpResponse.json(profile)),
    http.put('/api/me/address-form', () => failure(401)),
    http.post('/api/auth/login', () => HttpResponse.json(profile)),
    http.post('/api/auth/logout', () => failure(204)),
  );
  const user = userEvent.setup();
  renderApp('/login');
  await user.click(await screen.findByText(text.skip));
  expect(await screen.findByText(text.expired)).toBeVisible();
  await user.type(screen.getByLabelText(text.id), '000000001');
  await user.type(screen.getByLabelText(text.password), 'example');
  await user.click(screen.getByRole('button', { name: text.submit }));
  expect(await screen.findByText(text.prompt)).toHaveFocus();
  await user.click(await screen.findByText(text.logout));
  expect(await screen.findByLabelText(text.id)).toHaveValue('');
  expect(screen.getByRole('heading')).toHaveFocus();
  expect(screen.queryByText(text.expired)).not.toBeInTheDocument();
});

describe('the language select', () => {
  test('Arabic changes the whole site and is kept; English changes only the login; Hebrew comes back', async () => {
    const user = userEvent.setup();
    renderApp('/login');
    const select = await screen.findByRole('combobox', { name: text.language });
    await user.selectOptions(select, 'ar');
    expect(await screen.findByLabelText(ar.login.id)).toBeVisible();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('ar');

    await user.selectOptions(screen.getByRole('combobox', { name: ar.login.language }), 'en');
    expect(await screen.findByLabelText(en.login.id)).toBeVisible();
    expect(screen.getByRole('main')).toHaveAttribute('dir', 'ltr');
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('ar');

    await user.selectOptions(screen.getByRole('combobox', { name: en.login.language }), 'he');
    expect(await screen.findByLabelText(text.id)).toBeVisible();
    expect(document.documentElement).toHaveAttribute('lang', 'he');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('he');
  });

  test('the account page switches the site to Arabic without signing out', async () => {
    const account = { ...profile, addressForm: 'feminine' };
    server.use(http.get('/api/auth/session', () => HttpResponse.json(account)));
    const user = userEvent.setup();
    renderApp('/account');
    await user.selectOptions(await screen.findByRole('combobox', { name: text.language }), 'ar');
    expect(await screen.findByText(ar.login.account)).toBeVisible();
    expect(screen.getByText(ar.login.logout)).toBeVisible();
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('ar');
  });
});
