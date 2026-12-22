import { GENERATION_LIMITS } from '@beesafe/shared';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import generated from '../../../../backend/test/fixtures/generated/he.json';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { mockStudentApi } from '../../test/student-api.ts';

test('a teacher reviews all four generated games before saving a private draft', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  server.use(
    http.post('/api/units/generate', () => HttpResponse.json({ draft: generated, provider: 'mock' })),
    http.post('/api/units/validate', () => HttpResponse.json({ ok: true })),
    http.post('/api/units', () =>
      HttpResponse.json(
        {
          unit: { unit: { ...generated, id: 'new-draft' }, mine: true, status: 'draft', revision: '1' },
        },
        { status: 201 },
      ),
    ),
  );
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await user.type(await screen.findByLabelText('על מה היחידה?'), 'שיחה בטוחה ברשת');
  await user.click(screen.getByRole('button', { name: 'יצירת היחידה' }));
  const save = await screen.findByRole('button', { name: /שמירת טיוטה/ });
  expect(save).toBeDisabled();
  for (const approval of screen.getAllByRole('button', { name: /אישרתי את השלב/ })) {
    await user.click(approval);
  }
  expect(save).toBeEnabled();
  await user.click(save);
  expect(await screen.findByRole('link', { name: /ממלכת הדבורה/ })).toHaveAttribute(
    'href',
    '/units/new-draft/stages/2',
  );
});

test('the fields take the limits the server checks, and count what is used, so nothing is cut unseen', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  const topic = await screen.findByLabelText('על מה היחידה?');
  expect(topic).toHaveAttribute('maxlength', String(GENERATION_LIMITS.topic.max));
  expect(screen.getByText(`0/${String(GENERATION_LIMITS.topic.max)}`)).toBeInTheDocument();
  expect(screen.getByText(`0/${String(GENERATION_LIMITS.instructions)}`)).toBeInTheDocument();
  await user.type(topic, 'בריונות');
  expect(screen.getByText(`7/${String(GENERATION_LIMITS.topic.max)}`)).toBeInTheDocument();
  expect(document.getElementById('keys')).toHaveAttribute(
    'maxlength',
    String(GENERATION_LIMITS.instructions),
  );
});
