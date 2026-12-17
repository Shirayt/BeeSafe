import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderWithProviders } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';
import { ClassAssignments } from './ClassAssignments.tsx';

const text = he.classAssignments;
const unit = { id: 'bully', title: 'Bullying' };
const classroom = { id: 'class-1', name: 'Demo class', assignments: [] };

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

test('loading and a failed class fetch have a retry', async () => {
  const pending = holdRequest();
  server.use(
    http.get(
      '/api/teacher/classes',
      async () => {
        await pending.promise;
        return new HttpResponse(null, { status: 503 });
      },
      { once: true },
    ),
    http.get('/api/teacher/classes', () => HttpResponse.json({ classes: [], readyUnits: [unit] })),
  );
  const user = userEvent.setup();
  renderWithProviders(<ClassAssignments />);
  const section = within(screen.getByRole('region', { name: text.title }));
  expect(section.getByRole('status')).toHaveTextContent(text.loading);
  pending.resolve();
  expect(await screen.findByRole('alert')).toHaveTextContent(text.loadFailed);
  await user.click(screen.getByRole('button', { name: text.retry }));
  expect(await screen.findByText(text.noClass)).toBeVisible();
});

test('disables the form while assigning and retries the failed unit before announcing success', async () => {
  const pending = holdRequest();
  let assigned = false;
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: [{ ...classroom, assignments: assigned ? [{ id: 'a', unit }] : [] }],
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
    http.post('/api/teacher/classes/:classId/assignments', async ({ request }) => {
      expect(await request.json()).toEqual({ unitId: unit.id });
      assigned = true;
      return HttpResponse.json({ outcome: 'assigned' });
    }),
  );
  const user = userEvent.setup();
  renderWithProviders(<ClassAssignments />);
  const card = within(await screen.findByRole('region', { name: classroom.name }));
  expect(card.getByText(text.empty)).toBeVisible();
  await user.selectOptions(card.getByLabelText(text.pick), unit.id);
  await user.click(card.getByRole('button', { name: text.assign }));
  expect(card.getByRole('button', { name: text.assigning })).toBeDisabled();
  expect(card.getByLabelText(text.pick)).toBeDisabled();
  pending.resolve();
  expect(await card.findByRole('alert')).toHaveTextContent(text.assignFailed);
  await user.click(card.getByRole('button', { name: text.retry }));
  expect(await card.findByRole('listitem')).toHaveTextContent(unit.title);
  expect(card.getByText(text.assigned.replace('{{unit}}', unit.title))).toHaveTextContent(
    text.assigned.replace('{{unit}}', unit.title),
  );
});
