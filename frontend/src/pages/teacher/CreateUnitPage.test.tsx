import { GENERATION_LIMITS } from '@beesafe/shared';
import { screen, within } from '@testing-library/react';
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
  for (let i = 0; i < 3; i++) await user.click(screen.getByRole('button', { name: 'אישור והמשך' }));
  expect(save).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'אישרתי את השלב' }));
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

/** The element at a place in a list, which the test expects to be there */
function nth<T>(list: T[], i: number): T {
  const found = list.at(i);
  if (found === undefined) throw new Error(`nothing at ${String(i)}`);
  return found;
}

/** Generates the fixture unit and waits for its review */
async function review() {
  mockStudentApi({ player: { beeChosen: true } });
  server.use(
    http.post('/api/units/generate', () => HttpResponse.json({ draft: generated, provider: 'mock' })),
  );
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await user.type(await screen.findByLabelText('על מה היחידה?'), 'שיחה בטוחה ברשת');
  await user.click(screen.getByRole('button', { name: 'יצירת היחידה' }));
  await screen.findByRole('navigation', { name: 'שלבי היחידה' });
  return user;
}

test('the review shows one stage at a time, and the stepper reaches each of the four', async () => {
  const user = await review();
  const stepper = screen.getByRole('navigation', { name: 'שלבי היחידה' });
  const steps = within(stepper).getAllByRole('button');
  expect(steps).toHaveLength(4);
  expect(steps[0]).toHaveAttribute('aria-current', 'step');
  expect(screen.getByRole('button', { name: 'לשלב הקודם' })).toBeDisabled();
  for (const [i, tab] of [
    [1, 'הודעות חשודות'],
    [2, 'אזהרות'],
    [3, 'פעולות'],
  ] as const) {
    await user.click(nth(steps, i));
    expect(steps[i]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('button', { name: new RegExp(tab) })).toBeInTheDocument();
  }
  expect(screen.getByRole('button', { name: 'אישרתי את השלב' })).toBeInTheDocument();
});

test('suspicious and safe messages are in their own tabs, each with its count', async () => {
  const user = await review();
  await user.click(screen.getByRole('button', { name: /ממלכת הדבורה/ }));
  const bad = generated.s2.messages.filter((message) => message.flag);
  const good = generated.s2.messages.filter((message) => !message.flag);
  const suspicious = screen.getByRole('button', {
    name: new RegExp(`הודעות חשודות\\s*${String(bad.length)}`),
  });
  const safe = screen.getByRole('button', { name: new RegExp(`הודעות בטוחות\\s*${String(good.length)}`) });
  await user.click(suspicious);
  expect(suspicious).toHaveAttribute('aria-pressed', 'true');
  for (const message of bad) expect(screen.getByText(message.text)).toBeInTheDocument();
  for (const message of good) expect(screen.queryByText(message.text)).not.toBeInTheDocument();
  await user.click(safe);
  for (const message of good) expect(screen.getByText(message.text)).toBeInTheDocument();
  for (const message of bad) expect(screen.queryByText(message.text)).not.toBeInTheDocument();
});

test('an edit is kept on save and dropped on cancel, and saving one unapproves its stage', async () => {
  const user = await review();
  const edit = screen.getByRole('button', { name: 'עריכה: פרטי היחידה' });

  await user.click(edit);
  let drawer = screen.getByRole('dialog');
  await user.clear(within(drawer).getByLabelText('כותרת'));
  await user.type(within(drawer).getByLabelText('כותרת'), 'כותרת שבוטלה');
  await user.click(within(drawer).getByRole('button', { name: 'ביטול' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(generated.title);

  await user.click(edit);
  drawer = screen.getByRole('dialog');
  expect(within(drawer).getByLabelText('כותרת')).toHaveValue(generated.title);
  await user.clear(within(drawer).getByLabelText('כותרת'));
  await user.type(within(drawer).getByLabelText('כותרת'), 'כותרת חדשה');
  await user.click(within(drawer).getByRole('button', { name: 'שמירה' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('כותרת חדשה');

  // Approve stage 1, come back, and change one of its items: the stage is no longer approved
  await user.click(screen.getByRole('button', { name: 'אישור והמשך' }));
  const first = nth(
    within(screen.getByRole('navigation', { name: 'שלבי היחידה' })).getAllByRole('button'),
    0,
  );
  expect(first).toHaveAccessibleName(/אושר/);
  await user.click(first);
  await user.click(screen.getByRole('button', { name: /^פריטים/ }));
  await user.click(nth(screen.getAllByRole('button', { name: /^עריכה:/ }), -1));
  // The last item has a single text: it is edited in its row, and saving it there unapproves the stage too
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  const items = screen.getByRole('table');
  await user.type(nth(within(items).getAllByRole('textbox'), 0), ' נוסף');
  await user.click(within(items).getByRole('button', { name: 'שמירה' }));
  expect(within(items).getByText(/ נוסף$/)).toBeInTheDocument();
  expect(first).not.toHaveAccessibleName(/אושר/);
});

test('a single text is edited in its own row, and a part with more texts in the editor over the page', async () => {
  const user = await review();
  expect(screen.queryByRole('button', { name: 'חזרה לעריכת הפרטים' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /^רמזים/ }));
  const hints = generated.s1.hints;
  const table = screen.getByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(hints.length + 1);

  // One hint: in its row, no dialog. Cancel leaves it as it was
  await user.click(screen.getByRole('button', { name: 'עריכה: רמזים 2' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  let field = within(table).getByRole('textbox', { name: 'רמזים 2' });
  expect(field).toHaveValue(nth(hints, 1));
  await user.type(field, ' בוטל');
  await user.click(within(table).getByRole('button', { name: 'ביטול' }));
  expect(within(table).queryByRole('textbox')).not.toBeInTheDocument();
  expect(screen.getByText(nth(hints, 1))).toBeInTheDocument();

  // Save changes that row only
  await user.click(screen.getByRole('button', { name: 'עריכה: רמזים 2' }));
  field = within(table).getByRole('textbox', { name: 'רמזים 2' });
  await user.type(field, ' עכשיו');
  await user.click(within(table).getByRole('button', { name: 'שמירה' }));
  expect(screen.getByText(`${nth(hints, 1)} עכשיו`)).toBeInTheDocument();
  expect(screen.getByText(nth(hints, 0))).toBeInTheDocument();

  // A link has more texts: they open in the dialog, which has its close button
  await user.click(screen.getByRole('button', { name: /^קשרים/ }));
  await user.click(nth(screen.getAllByRole('button', { name: /^עריכה:/ }), 0));
  const editor = screen.getByRole('dialog');
  expect(within(editor).getAllByRole('textbox').length).toBeGreaterThan(1);
  await user.click(within(editor).getByRole('button', { name: 'סגירה' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
