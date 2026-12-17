import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, test } from 'vitest';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import he from '../../i18n/locales/he.json';

const text = he.login;
const profile = { displayName: 'Test', role: 'student', addressForm: null };
const failure = (status: number) => new HttpResponse(null, { status });
beforeEach(() => {
  server.use(http.get('/api/auth/session', () => failure(401)));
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
  renderApp('/login');
  await user.click(await screen.findByText(text.settings));
  await user.click(screen.getByText(text.feminine));
  expect(await screen.findByRole('alert')).toHaveTextContent(text.failed);
  await user.click(screen.getByText(text.feminine));
  await user.click(await screen.findByText(text.settings));
  expect(screen.getByText(text.feminine)).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByText(text.logout));
  expect(await screen.findByLabelText(text.id)).toHaveValue('');
});

test('expiry while saving returns to a fresh login form', async () => {
  server.use(
    http.get('/api/auth/session', () => HttpResponse.json(profile)),
    http.put('/api/me/address-form', () => failure(401)),
    http.post('/api/auth/login', () => HttpResponse.json({ ...profile, addressForm: 'neutral' })),
    http.post('/api/auth/logout', () => failure(204)),
  );
  const user = userEvent.setup();
  renderApp('/login');
  await user.click(await screen.findByText(text.skip));
  expect(await screen.findByText(text.expired)).toBeVisible();
  await user.type(screen.getByLabelText(text.id), '000000001');
  await user.type(screen.getByLabelText(text.password), 'example');
  await user.click(screen.getByRole('button', { name: text.submit }));
  await user.click(await screen.findByText(text.logout));
  expect(await screen.findByLabelText(text.id)).toHaveValue('');
  expect(screen.queryByText(text.expired)).not.toBeInTheDocument();
});
