// The units page's links to a new lesson: only for a unit a lesson can be made about, asked for once
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, expect, test, vi } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';

const availabilityPath = '/api/teacher/classes/one/lessons/availability';
const assignment = (unitId: string, title: string) => ({
  id: `assignment-${unitId}`,
  unit: { id: unitId, title },
  assignedAt: '2026-12-01T08:00:00.000Z',
  dueAt: null,
});
const asked = vi.fn();
const answer = (...unitIds: string[]) =>
  HttpResponse.json({
    aiAvailable: true,
    units: unitIds.map((unitId) => ({ unitId, ageGroups: ['13-15'] })),
  });

beforeEach(() => {
  asked.mockClear();
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: [
          {
            id: 'one',
            name: 'Class A',
            academicYear: null,
            assignments: [assignment('u1', 'Strangers'), assignment('u2', 'Bullying')],
          },
        ],
        readyUnits: [],
      }),
    ),
  );
});

/** The assigned unit's line, once the list is there */
const item = async (title: string) => {
  const list = await screen.findByRole('heading', { name: he.classAssignments.assignedUnits });
  const found = within(list.parentElement ?? document.body)
    .getAllByRole('listitem')
    .find((each) => each.textContent.startsWith(title));
  if (!found) throw new Error(`No unit "${title}"`);
  return within(found);
};
const name = he.classLessons.new.title;

test('only a unit with a lesson has a link to it, and availability is asked for once', async () => {
  server.use(
    http.get(availabilityPath, () => {
      asked();
      return answer('u1');
    }),
  );
  renderApp('/teacher/classes/one/units');
  expect(await (await item('Strangers')).findByRole('link', { name })).toHaveAttribute(
    'href',
    '/teacher/classes/one/lessons/new?unitId=u1',
  );
  expect((await item('Bullying')).queryByRole('link')).not.toBeInTheDocument();
  expect(asked).toHaveBeenCalledTimes(1);
});

test.each([
  ['is loading', async () => delay('infinite').then(() => answer('u1'))],
  ['failed', () => new HttpResponse(null, { status: 503 })],
])('while availability %s the units have no link', async (_name, respond) => {
  server.use(
    http.get(availabilityPath, () => {
      asked();
      return respond();
    }),
  );
  renderApp('/teacher/classes/one/units');
  await item('Strangers');
  await vi.waitFor(() => {
    expect(asked).toHaveBeenCalledTimes(1);
  });
  expect((await item('Strangers')).queryByRole('link')).not.toBeInTheDocument();
});

test('assigning a unit asks again, so the new one gets its link', async () => {
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: [
          { id: 'one', name: 'Class A', academicYear: null, assignments: [assignment('u1', 'Strangers')] },
        ],
        readyUnits: [{ id: 'u2', title: 'Bullying' }],
      }),
    ),
    http.get(availabilityPath, () => {
      asked();
      return answer('u1');
    }),
    http.post('/api/teacher/classes/one/assignments', () =>
      HttpResponse.json({ outcome: 'assigned' }, { status: 201 }),
    ),
  );
  const user = userEvent.setup();
  renderApp('/teacher/classes/one/units');
  await (await item('Strangers')).findByRole('link', { name });
  await user.selectOptions(screen.getByRole('combobox', { name: he.classAssignments.pick }), 'u2');
  await user.click(screen.getByRole('button', { name: he.classAssignments.assign }));
  await vi.waitFor(() => {
    expect(asked).toHaveBeenCalledTimes(2);
  });
});
