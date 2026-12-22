import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import { LANG_STORAGE_KEY } from '../../i18n/languages.ts';
import ar from '../../i18n/locales/ar.json';
import he from '../../i18n/locales/he.json';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { mockStudentApi } from '../../test/student-api.ts';

const student = { playerId: 'student', displayName: 'נועה', role: 'student', addressForm: 'feminine' };
const failure = (status: number) => new HttpResponse(null, { status });
const signedIn = (account: object) => {
  server.use(http.get('/api/auth/session', () => HttpResponse.json(account)));
};

test('one card: the student, a row for each setting, the way back to the journey, and signing out apart', async () => {
  signedIn(student);
  renderApp('/account');
  expect(await screen.findByRole('heading', { level: 1, name: he.login.account })).toBeVisible();
  expect(screen.getByText('נועה')).toBeVisible();
  expect(screen.getByRole('radiogroup', { name: he.account.address })).toBeVisible();
  expect(screen.getByRole('radiogroup', { name: he.common.language })).toBeVisible();
  expect(screen.getByRole('radiogroup', { name: he.account.look })).toBeVisible();
  expect(screen.getByRole('switch', { name: he.account.sound })).toBeVisible();
  expect(screen.getByRole('link', { name: he.common.closet })).toHaveAttribute('href', '/closet');
  expect(screen.getByRole('link', { name: he.account.tour })).toHaveAttribute('href', '/welcome?tour=1');
  expect(screen.getByText(he.account.help)).toBeVisible();
  expect(screen.getByRole('link', { name: he.account.back })).toHaveAttribute('href', '/');
  /* One main action; signing out is red, and in its own place under it */
  expect(document.querySelectorAll('.btn:not(.alt, .danger)')).toHaveLength(1);
  expect(screen.getByRole('button', { name: he.login.logout }).closest('.account-out')).not.toBeNull();
});

test('the way to be spoken to is saved when chosen, and a failed save says so', async () => {
  signedIn(student);
  const sent: unknown[] = [];
  server.use(
    http.put('/api/me/address-form', () => failure(503), { once: true }),
    http.put('/api/me/address-form', async ({ request }) => {
      const body = (await request.json()) as { addressForm: string };
      sent.push(body);
      return HttpResponse.json({ ...student, ...body });
    }),
  );
  const user = userEvent.setup();
  renderApp('/account');
  const forms = await screen.findByRole('radiogroup', { name: he.account.address });
  expect(within(forms).getByRole('radio', { name: he.account.form.feminine })).toBeChecked();
  await user.click(within(forms).getByRole('radio', { name: he.account.form.masculine }));
  expect(await screen.findByRole('alert')).toHaveTextContent(he.account.failed);
  expect(within(forms).getByRole('radio', { name: he.account.form.feminine })).toBeChecked();
  await user.click(within(forms).getByRole('radio', { name: he.account.form.masculine }));
  await waitFor(() => {
    expect(within(forms).getByRole('radio', { name: he.account.form.masculine })).toBeChecked();
  });
  expect(sent).toEqual([{ addressForm: 'masculine' }]);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('the language, the look and the sound change at once', async () => {
  signedIn(student);
  const user = userEvent.setup();
  renderApp('/account');
  await user.click(await screen.findByRole('radio', { name: 'العربية' }));
  expect(await screen.findByRole('heading', { level: 1, name: ar.login.account })).toBeVisible();
  expect(document.documentElement).toHaveAttribute('lang', 'ar');
  expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  expect(localStorage.getItem(LANG_STORAGE_KEY)).toBe('ar');
  expect(screen.getByRole('link', { name: ar.account.back })).toBeVisible();
  await user.click(screen.getByRole('radio', { name: 'עברית' }));
  expect(await screen.findByRole('heading', { level: 1, name: he.login.account })).toBeVisible();

  await user.click(screen.getByRole('radio', { name: he.account.dark }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  await user.click(screen.getByRole('radio', { name: he.account.light }));
  expect(document.documentElement.dataset.theme).toBe('light');

  const sound = screen.getByRole('switch', { name: he.account.sound });
  const before = sound.getAttribute('aria-checked');
  await user.click(sound);
  expect(sound).not.toHaveAttribute('aria-checked', before);
  await user.click(sound);
  expect(sound).toHaveAttribute('aria-checked', before);
});

test('signing out asks first: no goes back to the button, yes signs out to the login', async () => {
  signedIn(student);
  let signedOut = false;
  server.use(
    http.post('/api/auth/logout', () => {
      signedOut = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const user = userEvent.setup();
  const { router } = renderApp('/account');
  const logout = await screen.findByRole('button', { name: he.login.logout });
  await user.click(logout);
  const question = screen.getByRole('alertdialog', { name: he.account.logoutAsk });
  expect(question).toHaveAccessibleDescription(he.account.logoutText);
  expect(within(question).getByRole('button', { name: he.account.cancel })).toHaveFocus();
  expect(document.querySelector('main')).toHaveAttribute('inert');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  await waitFor(() => {
    expect(logout).toHaveFocus();
  });
  expect(signedOut).toBe(false);

  await user.click(logout);
  server.use(http.get('/api/auth/session', () => failure(401)));
  await user.click(screen.getByRole('button', { name: he.account.logoutYes }));
  expect(await screen.findByLabelText(he.login.id)).toHaveValue('');
  expect(signedOut).toBe(true);
  expect(router.state.location.pathname).toBe('/login');
  /* Signed out on purpose: no note that the session ended */
  expect(screen.queryByText(he.login.expired)).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
});

test('a teacher has no closet or welcome rows, and goes back to the teachers’ pages', async () => {
  signedIn({ ...student, role: 'teacher', displayName: 'Teacher' });
  renderApp('/account');
  expect(await screen.findByRole('link', { name: he.account.backTeacher })).toHaveAttribute(
    'href',
    '/teacher/dashboard',
  );
  expect(screen.queryByRole('link', { name: he.common.closet })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: he.account.tour })).not.toBeInTheDocument();
});

test('no session goes to the login, and no way to be spoken to yet goes to QueenB’s welcome', async () => {
  server.use(http.get('/api/auth/session', () => failure(401)));
  const first = renderApp('/account');
  await waitFor(() => {
    expect(first.router.state.location.pathname).toBe('/login');
  });
  first.unmount();
  mockStudentApi();
  signedIn({ ...student, addressForm: null });
  const second = renderApp('/account');
  await waitFor(() => {
    expect(second.router.state.location.pathname).toBe('/welcome');
  });
});

test('a student names her bee: saved trimmed when she leaves the field, and emptied she is QueenB again', async () => {
  signedIn(student);
  const api = mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  renderApp('/account');
  const name = await screen.findByRole('textbox', { name: he.account.beeName });
  expect(name).toHaveValue('');
  expect(name).toHaveAttribute('placeholder', 'QueenB');
  await user.type(name, ' דבורית {Enter}');
  await waitFor(() => {
    expect(api.player.beeName).toBe('דבורית');
  });
  expect(name).toHaveValue('דבורית');
  await user.clear(name);
  await user.tab();
  await waitFor(() => {
    expect(api.player.beeName).toBeNull();
  });
});

test('a name the server refuses goes back to the saved one, and says so', async () => {
  signedIn(student);
  mockStudentApi({ player: { beeChosen: true, beeName: 'זוזו' } });
  server.use(http.patch('/api/me', () => failure(400), { once: true }));
  const user = userEvent.setup();
  renderApp('/account');
  const name = await screen.findByRole('textbox', { name: he.account.beeName });
  expect(name).toHaveValue('זוזו');
  await user.clear(name);
  await user.type(name, 'www.example.com{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent(he.account.failed);
  expect(name).toHaveValue('זוזו');
});

test('a teacher has no bee to name', async () => {
  signedIn({ ...student, role: 'teacher' });
  mockStudentApi();
  renderApp('/account');
  expect(await screen.findByRole('heading', { level: 1, name: he.login.account })).toBeVisible();
  expect(screen.queryByRole('textbox', { name: he.account.beeName })).not.toBeInTheDocument();
});
