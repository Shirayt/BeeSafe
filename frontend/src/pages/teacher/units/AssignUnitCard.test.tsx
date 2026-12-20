import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';

const text = he.classAssignments;
const unit = { id: 'bully', title: 'Bullying' };
const classrooms = [
  { id: 'class-1', name: 'First class', academicYear: null, assignments: [] },
  { id: 'class-2', name: 'Second class', academicYear: null, assignments: [] },
];

function holdRequest() {
  let resolve: () => void = () => {
    throw new Error('The request gate was not initialized');
  };
  const promise = new Promise<undefined>((done) => {
    resolve = () => {
      done(undefined);
    };
  });
  return { promise, resolve };
}

test('assigns to the class in the address only: the form waits, a failure retries, and success is announced', async () => {
  const pending = holdRequest();
  const posted: string[] = [];
  let assigned = false;
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: classrooms.map((classroom) =>
          classroom.id === 'class-2' && assigned
            ? {
                ...classroom,
                assignments: [{ id: 'a', unit, assignedAt: '2026-12-08T08:00:00.000Z', dueAt: null }],
              }
            : classroom,
        ),
        readyUnits: [unit],
      }),
    ),
    http.post(
      '/api/teacher/classes/:classId/assignments',
      async () => {
        await pending.promise;
        return new HttpResponse(null, { status: 503 });
      },
      { once: true },
    ),
    http.post('/api/teacher/classes/:classId/assignments', async ({ request, params }) => {
      expect(await request.json()).toEqual({ unitId: unit.id });
      posted.push(String(params.classId));
      assigned = true;
      return HttpResponse.json({ outcome: 'assigned' });
    }),
  );
  const user = userEvent.setup();
  renderApp('/teacher/classes/class-2/units');
  const card = within(await screen.findByRole('region', { name: 'Second class' }));
  expect(card.getByText(text.empty)).toBeVisible();
  await user.selectOptions(card.getByLabelText(text.pick), unit.id);
  await user.click(card.getByRole('button', { name: text.assign }));
  expect(card.getByRole('button', { name: text.assigning })).toBeDisabled();
  expect(card.getByLabelText(text.pick)).toBeDisabled();
  pending.resolve();
  expect(await card.findByRole('alert')).toHaveTextContent(text.assignFailed);
  await user.click(card.getByRole('button', { name: text.retry }));
  expect(await card.findByRole('listitem')).toHaveTextContent(unit.title);
  expect(card.getByText(text.assigned.replace('{{unit}}', unit.title))).toBeVisible();
  expect(posted).toEqual(['class-2']);
});
