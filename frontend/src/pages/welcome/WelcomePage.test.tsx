import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import ar from '../../i18n/locales/ar.json';
import he from '../../i18n/locales/he.json';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { mockStudentApi } from '../../test/student-api.ts';

const text = he.welcome;
interface Account {
  playerId: string;
  displayName: string;
  role: string;
  addressForm: string | null;
}
const session: Account = {
  playerId: 'test-player',
  displayName: 'Student',
  role: 'student',
  addressForm: null,
};

/** Signed in, with `addressForm` (null: not chosen yet). The way to be spoken to is saved as the API saves it */
function signedIn(account: Partial<Account> & Pick<Account, 'addressForm'>) {
  const sent: string[] = [];
  let current = { ...session, ...account };
  server.use(
    http.get('/api/auth/session', () => HttpResponse.json(current)),
    http.put('/api/me/address-form', async ({ request }) => {
      const body = (await request.json()) as { addressForm: string };
      sent.push(body.addressForm);
      current = { ...current, addressForm: body.addressForm };
      return HttpResponse.json(current);
    }),
  );
  return sent;
}

const say = () => document.querySelector('#welcome-say')?.textContent;
const next = () => screen.getByRole('button', { name: he.common.continue });
/* On the first step it is there but unseen and hidden from screen readers, so it is found by its place */
const back = () => {
  const button = document.querySelector<HTMLButtonElement>('.welcome-nav .btn.alt');
  if (!button) throw new Error('The welcome has a back button');
  return button;
};
const patches = (changes: string[]) =>
  changes
    .filter((change) => change.startsWith('PATCH /api/me '))
    .map((change) => JSON.parse(change.slice(14)) as object);

test('a first visit: QueenB asks the language and the way to be spoken to, is dressed, tells, and sets off', async () => {
  const api = mockStudentApi();
  const forms = signedIn({ addressForm: null });
  const user = userEvent.setup();
  const { router } = renderApp('/welcome', { role: 'student' });

  /* Step 1: the language. Arabic changes her words and the page at once, and Hebrew brings them back */
  const languages = await screen.findByRole('radiogroup', { name: text.language.label });
  expect(screen.getByText('שלב 1 מתוך 5')).toBeVisible();
  expect(say()).toBe(text.say.language.neutral);
  expect(back()).toHaveAttribute('aria-hidden', 'true');
  await user.click(within(languages).getByRole('radio', { name: 'العربية' }));
  expect(await screen.findByText('الخطوة 1 من 5')).toBeVisible();
  expect(say()).toBe(ar.welcome.say.language.neutral);
  expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  expect(document.documentElement).toHaveAttribute('lang', 'ar');
  await user.click(screen.getByRole('radio', { name: 'עברית' }));
  expect(await screen.findByText('שלב 1 מתוך 5')).toBeVisible();
  await user.click(next());

  /* Step 2: on only after a choice, and a choice does not move on by itself */
  expect(screen.getByText('שלב 2 מתוך 5')).toBeVisible();
  expect(say()).toBe(text.say.address.neutral);
  expect(next()).toBeDisabled();
  expect(screen.getByRole('button', { name: he.common.back })).toBe(back());
  await user.click(screen.getByRole('radio', { name: new RegExp(he.account.form.masculine) }));
  expect(say()).toBe(text.say.addressChosen.masculine);
  expect(screen.getByText('שלב 2 מתוך 5')).toBeVisible();
  expect(forms).toEqual([]);
  await user.click(next());

  /* Step 3: she speaks in the chosen form now, and wears each choice at once */
  expect(await screen.findByText('שלב 3 מתוך 5')).toBeVisible();
  expect(forms).toEqual(['masculine']);
  expect(say()).toBe(text.say.dress.masculine);
  expect(screen.getByRole('tab', { name: text.dress.color })).toHaveAttribute('aria-selected', 'true');
  await user.click(screen.getByRole('button', { name: 'ורוד' }));
  expect(screen.getByRole('button', { name: 'ורוד' })).toHaveAttribute('aria-pressed', 'true');
  /* Only what is open: no XP yet, so no special colour */
  expect(screen.queryByRole('button', { name: 'אלמוג' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('tab', { name: text.dress.head }));
  await user.click(screen.getByRole('button', { name: 'כתר' }));
  await user.click(screen.getByRole('tab', { name: text.dress.other }));
  await user.click(screen.getByRole('button', { name: 'פפיון' }));
  expect(screen.getByRole('button', { name: 'פפיון' })).toHaveAttribute('aria-pressed', 'true');

  /* Back keeps every choice */
  await user.click(back());
  expect(screen.getByRole('radio', { name: new RegExp(he.account.form.masculine) })).toBeChecked();
  await user.click(next());
  expect(await screen.findByText('שלב 3 מתוך 5')).toBeVisible();
  expect(forms).toEqual(['masculine']);
  /* On the tab that was open, with what was chosen there and in the other tabs */
  expect(screen.getByRole('tab', { name: text.dress.other })).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('button', { name: 'פפיון' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('tab', { name: text.dress.color }));
  expect(screen.getByRole('button', { name: 'ורוד' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(next());

  /* Step 4: four cells; each makes her tell about it, in the chosen form */
  expect(await screen.findByText('שלב 4 מתוך 5')).toBeVisible();
  expect(say()).toBe(text.say.discover.masculine);
  await user.click(screen.getByRole('button', { name: text.discover.help.title }));
  expect(say()).toBe(text.discover.help.say.masculine);
  expect(screen.getByRole('button', { name: text.discover.help.title })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await user.click(next());

  /* Step 5: she sets off; the look and the welcome are saved, and the map opens */
  expect(await screen.findByText('שלב 5 מתוך 5')).toBeVisible();
  expect(say()).toBe(text.say.start.masculine);
  await user.click(screen.getByRole('button', { name: text.start }));
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/');
  });
  const saved = patches(api.changes);
  /* Her look when the dressing was left, then everything at the end */
  expect(Object.keys(saved[0] ?? {})).toEqual(['beeLook']);
  expect(saved[0]).toMatchObject({ beeLook: { color: 'pink', head: 'crown', neck: 'bow' } });
  expect(saved.at(-1)).toMatchObject({
    beeChosen: true,
    beeLook: { color: 'pink', head: 'crown', neck: 'bow', face: 'none' },
  });
  expect(api.player.beeChosen).toBe(true);
});

test('a student who left in the middle comes back to dressing QueenB, as she was dressed', async () => {
  mockStudentApi({ player: { beeChosen: false, beeLook: { color: 'pink' } } });
  signedIn({ addressForm: 'feminine' });
  renderApp('/welcome', { role: 'student' });
  expect(await screen.findByText('שלב 3 מתוך 5')).toBeVisible();
  expect(say()).toBe(text.say.dress.feminine);
  expect(screen.getByRole('button', { name: 'ורוד' })).toHaveAttribute('aria-pressed', 'true');
});

test('skipping the dressing keeps her look as it was, and saves nothing', async () => {
  const api = mockStudentApi({ player: { beeChosen: false } });
  signedIn({ addressForm: 'neutral' });
  const user = userEvent.setup();
  renderApp('/welcome', { role: 'student' });
  await user.click(await screen.findByRole('button', { name: 'ורוד' }));
  await user.click(screen.getByRole('button', { name: text.dress.randomLabel }));
  await user.click(screen.getByRole('button', { name: text.dress.skip }));
  expect(await screen.findByText('שלב 4 מתוך 5')).toBeVisible();
  expect(api.changes).toEqual([]);
  await user.click(back());
  expect(screen.getByRole('button', { name: 'שמש' })).toHaveAttribute('aria-pressed', 'true');
});

test('a choice pressed again is taken off', async () => {
  mockStudentApi({ player: { beeChosen: false } });
  signedIn({ addressForm: 'neutral' });
  const user = userEvent.setup();
  renderApp('/welcome', { role: 'student' });
  await user.click(await screen.findByRole('tab', { name: text.dress.head }));
  const crown = screen.getByRole('button', { name: 'כתר' });
  await user.click(crown);
  expect(crown).toHaveAttribute('aria-pressed', 'true');
  await user.click(crown);
  expect(crown).toHaveAttribute('aria-pressed', 'false');
});

test('a teacher’s first sign-in asks only the language and the way to be spoken to', async () => {
  mockStudentApi();
  signedIn({ addressForm: null, role: 'teacher' });
  const user = userEvent.setup();
  const { router } = renderApp('/welcome');
  expect(await screen.findByText('שלב 1 מתוך 2')).toBeVisible();
  await user.click(next());
  await user.click(screen.getByRole('radio', { name: new RegExp(he.account.form.feminine) }));
  await user.click(next());
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/teacher/dashboard');
  });
});

test('from the settings, the welcome starts again from the language, with the way back to the journey', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  signedIn({ addressForm: 'feminine' });
  renderApp('/welcome?tour=1', { role: 'student' });
  expect(await screen.findByText('שלב 1 מתוך 5')).toBeVisible();
  expect(say()).toBe(text.say.language.feminine);
  expect(screen.getByRole('link', { name: he.account.back })).toHaveAttribute('href', '/');
});

test('a session that ends on the welcome goes to the login', async () => {
  mockStudentApi();
  signedIn({ addressForm: null });
  const user = userEvent.setup();
  const { router } = renderApp('/welcome', { role: 'student' });
  await screen.findByText('שלב 1 מתוך 5');
  server.use(http.post('/api/auth/logout', () => new HttpResponse(null, { status: 204 })));
  await user.click(screen.getByRole('button', { name: he.login.logout }));
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/login');
  });
  expect(router.state.location.search).toBe('');
});
