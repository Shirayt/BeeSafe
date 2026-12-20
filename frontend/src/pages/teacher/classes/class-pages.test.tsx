// The frame of the teacher's class pages: the redirect, the header with its class and language choices, and the
// screens for no class and a class that is not hers.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import ar from '../../../i18n/locales/ar.json';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';
import { mockStudentApi } from '../../../test/student-api.ts';

const shell = he.teacherShell;
const home = he.teacherHome;
const classroom = (id: string, name: string, academicYear: string | null = null) => ({
  id,
  name,
  academicYear,
  assignments: [],
});

const withClasses = (...classes: ReturnType<typeof classroom>[]) => {
  server.use(http.get('/api/teacher/classes', () => HttpResponse.json({ classes, readyUnits: [] })));
};

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const switcher = () => screen.queryByRole('combobox', { name: shell.classLabel });

test('the home address goes to the first class, and then to the one she opened last', async () => {
  withClasses(classroom('one', 'First'), classroom('two', 'Second'));
  const first = renderApp('/teacher/dashboard');
  await heading('First');
  expect(first.router.state.location.pathname).toBe('/teacher/classes/one');
  await userEvent.setup().selectOptions(screen.getByRole('combobox', { name: shell.classLabel }), 'two');
  await heading('Second');
  first.unmount();

  const again = renderApp('/teacher/dashboard');
  await heading('Second');
  expect(again.router.state.location.pathname).toBe('/teacher/classes/two');
});

test('with one class there is no class choice, and the header marks the page and names the teacher', async () => {
  withClasses(classroom('one', 'Only'));
  renderApp('/teacher/classes/one');
  await heading('Only');
  expect(switcher()).not.toBeInTheDocument();
  const nav = within(screen.getByRole('navigation'));
  expect(nav.getByRole('link', { name: shell.nav.home })).toHaveAttribute('aria-current', 'page');
  expect(nav.getByRole('link', { name: shell.nav.units })).toHaveAttribute(
    'href',
    '/teacher/classes/one/units',
  );
  expect(nav.getByRole('link', { name: shell.nav.units })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('banner')).toHaveTextContent('Teacher');
});

test('with two classes she chooses one, stays on the same kind of page, and equal names show their year', async () => {
  withClasses(classroom('new', 'H2', '2026-2027'), classroom('old', 'H2', '2025-2026'));
  const { router } = renderApp('/teacher/classes/new/units');
  await screen.findByRole('region', { name: 'H2' });
  const select = screen.getByRole('combobox', { name: shell.classLabel });
  expect(
    within(select)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['H2 · 2026-2027', 'H2 · 2025-2026']);
  await userEvent.setup().selectOptions(select, 'old');
  await waitFor(() => {
    expect(router.state.location.pathname).toBe('/teacher/classes/old/units');
  });
});

test('a class that is not hers is not found, with a way home, on both of its pages', async () => {
  withClasses(classroom('one', 'Only'));
  for (const path of ['/teacher/classes/other', '/teacher/classes/other/units']) {
    const { unmount } = renderApp(path);
    await heading(home.notFound.title);
    expect(screen.getByRole('link', { name: home.notFound.home })).toHaveAttribute(
      'href',
      '/teacher/dashboard',
    );
    expect(switcher()).not.toBeInTheDocument();
    unmount();
  }
});

test('a teacher with no class is told so, and offered no class pages', async () => {
  const { router } = renderApp('/teacher/dashboard');
  await heading(home.noClasses.title);
  expect(router.state.location.pathname).toBe('/teacher/dashboard');
  expect(screen.queryByRole('link', { name: shell.nav.units })).not.toBeInTheDocument();
  expect(switcher()).not.toBeInTheDocument();
});

test('classes that could not be loaded can be asked for again', async () => {
  let fail = true;
  server.use(
    http.get('/api/teacher/classes', () =>
      fail ? new HttpResponse(null, { status: 503 }) : HttpResponse.json({ classes: [], readyUnits: [] }),
    ),
  );
  renderApp('/teacher/dashboard');
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent(he.classAssignments.loadFailed);
  fail = false;
  await userEvent.setup().click(within(alert).getByRole('button', { name: he.classAssignments.retry }));
  await heading(home.noClasses.title);
});

test('a class with no assignment links to where units are assigned', async () => {
  withClasses(classroom('one', 'Only'));
  renderApp('/teacher/classes/one');
  expect(await screen.findByRole('link', { name: home.assign })).toHaveAttribute(
    'href',
    '/teacher/classes/one/units',
  );
});

test('the language chosen changes the teacher pages only, is kept, and the site gets its own back', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  withClasses(classroom('one', 'Only'));
  const user = userEvent.setup();
  const first = renderApp('/teacher/classes/one');
  await heading('Only');
  expect(document.documentElement).toHaveAttribute('lang', 'he');
  const select = screen.getByRole('combobox', { name: shell.language });
  expect(
    within(select)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['עברית', 'العربية']);

  await user.selectOptions(select, 'ar');
  /* The existing teacher texts are in Arabic too */
  expect(await screen.findByRole('link', { name: ar.teacher.nav.createUnit })).toBeInTheDocument();
  expect(document.documentElement).toHaveAttribute('lang', 'ar');
  expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  expect(screen.getByRole('main').closest('div[lang]')).toHaveAttribute('lang', 'ar');

  await act(() => first.router.navigate('/'));
  await waitFor(() => {
    expect(document.documentElement).toHaveAttribute('lang', 'he');
  });
  first.unmount();

  renderApp('/teacher/classes/one');
  await screen.findByRole('link', { name: ar.teacherShell.nav.home });
  expect(document.documentElement).toHaveAttribute('lang', 'ar');
});

test('in the test language the teacher pages read left to right, and the site keeps its direction after', async () => {
  withClasses(classroom('one', 'Only'));
  const { unmount } = renderApp('/teacher/classes/one', { lang: 'en-XA' });
  await heading('Only');
  expect(screen.getByRole('main').closest('div[lang]')).toHaveAttribute('dir', 'ltr');
  expect(document.documentElement).toHaveAttribute('dir', 'ltr');
  unmount();
});
