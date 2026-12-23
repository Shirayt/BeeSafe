// The class's topics on the teacher's class page: the red bulb, a watch, a class too small, and the feature off
import type { ClassTopicsResponse } from '@beesafe/shared';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';

const topics = he.teacherHome.topics;

const withClass = (assignments: { unitId: string; title: string }[] = []) => {
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: [
          {
            id: 'one',
            name: 'Class A',
            academicYear: null,
            assignments: assignments.map(({ unitId, title }) => ({
              id: `a-${unitId}`,
              unit: { id: unitId, title },
              assignedAt: '2026-12-01T08:00:00.000Z',
              dueAt: null,
            })),
          },
        ],
        readyUnits: [
          { id: 'bully', title: 'מילים שפוגעות' },
          { id: 'share', title: 'מה אני משתפת' },
        ],
      }),
    ),
  );
};
const withTopics = (body: ClassTopicsResponse) => {
  server.use(http.get('/api/teacher/classes/one/topics', () => HttpResponse.json(body)));
};
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{{${key}}}`, String(value)), text);

test('in the demo, 19 of 30 on bullying lights the red bulb, with what the teacher can do; sharing is a watch', async () => {
  withClass();
  withTopics({
    status: 'on',
    classSize: 30,
    windowDays: 14,
    minStudents: 5,
    counts: 'exact',
    topics: [
      { topic: 'bullying', level: 'alert', students: 19 },
      { topic: 'sharing', level: 'watch', students: 6 },
    ],
  });
  renderApp('/teacher/classes/one');

  const panel = await screen.findByRole('region', { name: topics.title });
  expect(within(panel).getByText(fill(topics.privacy, { days: 14, min: 5 }))).toBeVisible();
  const [alert, watch] = within(panel)
    .getAllByRole('listitem')
    .filter((item) => item.dataset.level);
  if (!alert || !watch) throw new Error('Two topics should be shown');
  expect(alert).toHaveAttribute('data-level', 'alert');
  expect(within(alert).getByText(topics.level.alert)).toBeVisible();
  expect(
    within(alert).getByText(fill(topics.count, { n: 19, total: 30, topic: topics.names.bullying })),
  ).toBeVisible();
  expect(watch).toHaveAttribute('data-level', 'watch');
  expect(within(watch).getByText(topics.level.watch)).toBeVisible();

  /* A new unit about the topic opens with the topic filled in */
  const create = within(alert).getByRole('link', { name: topics.create });
  expect(new URL(create.getAttribute('href') ?? '', 'http://x').searchParams.get('topic')).toBe(
    topics.createTopic.bullying,
  );
  /* Talking points, one click away */
  await userEvent.click(within(alert).getByText(topics.talk));
  expect(within(alert).getByText(topics.tips.bullying.three)).toBeVisible();

  /* Assigning the ready-made unit about it */
  let assigned: unknown;
  server.use(
    http.post('/api/teacher/classes/one/assignments', async ({ request }) => {
      assigned = await request.json();
      return HttpResponse.json({ outcome: 'assigned' }, { status: 201 });
    }),
  );
  await userEvent.click(
    within(alert).getByRole('button', { name: fill(topics.assign, { unit: 'מילים שפוגעות' }) }),
  );
  expect(await within(alert).findByText(fill(topics.assigned, { unit: 'מילים שפוגעות' }))).toBeVisible();
  expect(assigned).toEqual({ unitId: 'bully' });
});

test('a real class sees a rounded-down count, said as "at least"', async () => {
  withClass();
  withTopics({
    status: 'on',
    classSize: 30,
    windowDays: 14,
    minStudents: 5,
    counts: 'atLeast',
    topics: [{ topic: 'bullying', level: 'alert', students: 15 }],
  });
  renderApp('/teacher/classes/one');
  expect(
    await screen.findByText(fill(topics.countAtLeast, { n: 15, total: 30, topic: topics.names.bullying })),
  ).toBeVisible();
  expect(
    screen.queryByText(fill(topics.count, { n: 15, total: 30, topic: topics.names.bullying })),
  ).toBeNull();
});

test('a unit the class already has is not offered again', async () => {
  withClass([{ unitId: 'bully', title: 'מילים שפוגעות' }]);
  withTopics({
    status: 'on',
    classSize: 30,
    windowDays: 14,
    minStudents: 5,
    counts: 'exact',
    topics: [{ topic: 'bullying', level: 'alert', students: 19 }],
  });
  renderApp('/teacher/classes/one');
  expect(await screen.findByText(fill(topics.assigned, { unit: 'מילים שפוגעות' }))).toBeVisible();
  expect(screen.queryByRole('button', { name: fill(topics.assign, { unit: 'מילים שפוגעות' }) })).toBeNull();
});

test('no topic yet, and a class too small to show any', async () => {
  withClass();
  withTopics({ status: 'on', classSize: 30, windowDays: 14, minStudents: 5, counts: 'atLeast', topics: [] });
  const first = renderApp('/teacher/classes/one');
  expect(await screen.findByText(topics.none)).toBeVisible();
  first.unmount();

  withTopics({ status: 'tooSmall', classSize: 6, minClassSize: 10 });
  renderApp('/teacher/classes/one');
  expect(await screen.findByText(fill(topics.tooSmall, { min: 10 }))).toBeVisible();
});

test('while the feature is off, the page shows nothing of it', async () => {
  withClass();
  renderApp('/teacher/classes/one');
  expect(await screen.findByRole('heading', { level: 1, name: 'Class A' })).toBeVisible();
  expect(screen.queryByRole('region', { name: topics.title })).toBeNull();
});
