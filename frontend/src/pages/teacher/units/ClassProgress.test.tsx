import type { TeacherClassView } from '@beesafe/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderWithProviders } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';
import { ClassProgress } from './ClassProgress.tsx';

const classroom: TeacherClassView = {
  id: 'a',
  name: 'Demo class',
  academicYear: null,
  assignments: [
    {
      id: 'a1',
      unit: { id: 'bully', title: 'Bullying' },
      assignedAt: '2026-12-01T08:00:00.000Z',
      dueAt: null,
    },
    {
      id: 'a2',
      unit: { id: 'stranger', title: 'Strangers' },
      assignedAt: '2026-12-02T08:00:00.000Z',
      dueAt: null,
    },
  ],
};
const path = '/api/teacher/classes/a/progress';

test('each unit shows readable stage counts and a text completion status', async () => {
  server.use(
    http.get(path, () =>
      HttpResponse.json({
        units: [
          { unitId: 'bully', students: [{ name: 'Student', stagesCompleted: 4, done: true }] },
          { unitId: 'stranger', students: [{ name: 'Student', stagesCompleted: 2, done: false }] },
        ],
      }),
    ),
  );
  renderWithProviders(<ClassProgress classroom={classroom} />);
  const done = within(await screen.findByRole('region', { name: 'Bullying' }));
  expect(done.getByText('4 מתוך 4 שלבים')).toBeVisible();
  expect(done.getByText(he.classProgress.done)).toBeVisible();
  const partial = within(screen.getByRole('region', { name: 'Strangers' }));
  expect(partial.getByText('2 מתוך 4 שלבים')).toBeVisible();
  expect(partial.getByText(he.classProgress.incomplete)).toBeVisible();
});

test('progress errors have a retry and an empty roster is explained', async () => {
  server.use(
    http.get(path, () => new HttpResponse(null, { status: 503 }), { once: true }),
    http.get(path, () => HttpResponse.json({ units: [{ unitId: 'bully', students: [] }] })),
  );
  const user = userEvent.setup();
  renderWithProviders(<ClassProgress classroom={classroom} />);
  expect(await screen.findByRole('alert')).toHaveTextContent(he.classProgress.error);
  await user.click(screen.getByRole('button', { name: he.classAssignments.retry }));
  expect(await screen.findByText(he.classProgress.noStudents)).toBeVisible();
});
