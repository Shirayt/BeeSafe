import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import readyUnits from '../../../../backend/content/he/units.json';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { mockStudentApi, READY_UNITS } from '../../test/student-api.ts';
import { unitView } from '../../test/fixtures.ts';

/* The ready-made unit "bully", as the server has it: a full unit that fits the template, which the page copies.
   Making a unit takes about four seconds on screen (the five templates fill in), so these tests wait for it */
const bully = readyUnits.find(({ id }) => id === 'bully');
if (!bully) throw new Error('backend/content/he/units.json has no "bully" unit');
const UNITS = [...READY_UNITS.filter(({ unit }) => unit.id !== 'bully'), unitView(bully)];
const MAKING_MS = 8000;

interface Sent {
  unitPosts: number;
  unit?: { title?: string; id?: unknown; demo?: unknown };
  post?: Record<string, unknown>;
}

/** The API the page saves through: what it was sent is in `sent` */
function mockTeacherApi() {
  const sent: Sent = { unitPosts: 0 };
  const api = mockStudentApi({ player: { beeChosen: true }, units: UNITS });
  server.use(
    http.post('/api/units', async ({ request }) => {
      const body = (await request.json()) as { unit: NonNullable<Sent['unit']> };
      sent.unitPosts++;
      sent.unit = body.unit;
      return HttpResponse.json({ unit: unitView({ ...body.unit, id: 'u-new' }, true) }, { status: 201 });
    }),
    http.post('/api/feed/posts', async ({ request }) => {
      sent.post = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ post: {} }, { status: 201 });
    }),
  );
  return { api, sent };
}

/** Types the topic of a ready-made unit and waits for the review step */
async function makeUnit(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'בריונות ברשת' }));
  await user.click(screen.getByRole('button', { name: 'יצירת היחידה' }));
  await screen.findByText(/0\/5 שלבים אושרו/, undefined, { timeout: MAKING_MS });
}

async function approveEveryStage(user: ReturnType<typeof userEvent.setup>) {
  for (let i = 0; i < 5; i++) {
    const buttons = screen.getAllByRole('button', { name: 'אישרתי את השלב' });
    const first = buttons[0];
    if (!first) throw new Error('no stage left to approve');
    await user.click(first);
  }
}

test('shows the teacher header with the page marked, and the topics that have a ready-made unit', async () => {
  mockTeacherApi();
  renderApp('/teacher/create-unit');
  expect(await screen.findByRole('heading', { name: 'יחידה חדשה' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'יצירת יחידה' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'הכיתות שלי' })).not.toHaveAttribute('aria-current');
  expect(screen.getByRole('button', { name: 'בריונות ברשת' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'דימוי עצמי ופילטרים' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'הונאות וקישורים חשודים' })).not.toBeInTheDocument();
});

test('a topic is needed, and a topic with no ready-made unit says which ones there are', async () => {
  mockTeacherApi();
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await user.click(await screen.findByRole('button', { name: 'יצירת היחידה' }));
  expect(screen.getByText('צריך נושא כדי ליצור יחידה')).toBeInTheDocument();
  await user.type(screen.getByLabelText('על מה היחידה?'), 'הונאות');
  expect(screen.queryByText('צריך נושא כדי ליצור יחידה')).not.toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'יצירת היחידה' }));
  expect(await screen.findByText(/אין כאן חיבור ל-AI.*בריונות ברשת.*שיתוף תמונות/)).toBeInTheDocument();
  expect(screen.getByLabelText('על מה היחידה?')).toHaveAttribute('aria-invalid', 'true');
});

test('from a topic to an assigned unit: review, approve every stage, assign, save and share', async () => {
  const { sent } = mockTeacherApi();
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await makeUnit(user);

  /* The unit is a copy: the title is the sample's, editable, and approving needs every stage */
  const title = screen.getByRole('heading', { name: 'מילים שפוגעות' });
  expect(screen.getByText('נשארו 5 שלבים לאישור')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'המשך להקצאה' })).toBeDisabled();
  title.textContent = 'המילים שלי';
  fireEvent.input(title);

  await approveEveryStage(user);
  expect(screen.getByText('5/5 שלבים אושרו')).toBeInTheDocument();
  expect(screen.getByText('הכול מאושר')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'המשך להקצאה' }));

  /* No class chosen but the first: choose a second one, set the date and assign */
  expect(await screen.findByRole('heading', { name: 'למי להקצות?' })).toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: /ח'3/ }));
  fireEvent.change(screen.getByLabelText('תאריך יעד'), { target: { value: '2026-12-24' } });
  await user.click(screen.getByRole('button', { name: 'הקצאת היחידה' }));

  expect(
    await screen.findByRole('heading', { name: '"המילים שלי" הוקצתה ל־60 תלמידים' }),
  ).toBeInTheDocument();
  expect(
    screen.getByText(/שתי כיתות · תאריך יעד 24\.12 · היחידה פורסמה גם בפיד אנשי החינוך/),
  ).toBeInTheDocument();
  expect(sent.unit?.title).toBe('המילים שלי');
  /* The sample's own fields are not sent: the unit is a new one */
  expect(sent.unit).not.toHaveProperty('id');
  expect(sent.unit).not.toHaveProperty('demo');
  expect(sent.post).toEqual({
    unitId: 'u-new',
    classes: 2,
    authorName: "המחנכת של ח'2",
    authorRole: 'חטיבת ביניים',
    grade: "ח'",
  });
}, 30_000);

test('a class is needed, and a unit not shared is not published', async () => {
  const { sent } = mockTeacherApi();
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await makeUnit(user);
  await approveEveryStage(user);
  await user.click(screen.getByRole('button', { name: 'המשך להקצאה' }));
  await user.click(await screen.findByRole('checkbox', { name: /ח'2/ }));
  await user.click(screen.getByRole('button', { name: 'הקצאת היחידה' }));
  expect(screen.getByText('צריך לבחור לפחות כיתה אחת')).toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: /ח'2/ }));
  expect(screen.queryByText('צריך לבחור לפחות כיתה אחת')).not.toBeInTheDocument();
  await user.click(screen.getByRole('checkbox', { name: /לשתף בפיד/ }));
  await user.click(screen.getByRole('button', { name: 'הקצאת היחידה' }));
  expect(await screen.findByRole('heading', { name: /הוקצתה ל־29 תלמידים/ })).toBeInTheDocument();
  expect(screen.queryByText(/פורסמה גם בפיד/)).not.toBeInTheDocument();
  expect(sent.post).toBeUndefined();
}, 30_000);

test('a unit that does not fit the template is not assigned: the page says where, and marks the field', async () => {
  mockTeacherApi();
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await makeUnit(user);
  const summary = document.querySelector<HTMLElement>('[data-p="summary"]');
  if (!summary) throw new Error('the summary is not editable');
  summary.textContent = '';
  fireEvent.input(summary);
  await approveEveryStage(user);
  await user.click(screen.getByRole('button', { name: 'המשך להקצאה' }));
  expect(
    await screen.findByText(/צריך להשלים דבר אחד לפני ההקצאה. בפרטי היחידה: יש שדה ריק./),
  ).toBeInTheDocument();
  expect(summary).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByRole('heading', { name: 'למי להקצות?', hidden: true })).not.toBeInTheDocument();
  /* Fixing it takes the mark away and lets the teacher go on */
  summary.textContent = 'משפט';
  fireEvent.input(summary);
  expect(summary).not.toHaveAttribute('aria-invalid');
  await user.click(screen.getByRole('button', { name: 'המשך להקצאה' }));
  expect(await screen.findByRole('heading', { name: 'למי להקצות?' })).toBeVisible();
}, 30_000);

test('turning a message into a red flag asks for its sign, and the page takes the teacher to it', async () => {
  mockTeacherApi();
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await makeUnit(user);
  /* Stage 2, the sorting game: a safe message becomes a red flag, which needs a sign and the words that show it */
  const safe = screen.getAllByRole('button', { name: 'סבבה', hidden: true })[0];
  if (!safe) throw new Error('the sorting game has no safe message');
  const signs = () => screen.queryAllByRole('textbox', { name: 'הסימן:', hidden: true }).length;
  const before = signs();
  fireEvent.click(safe);
  expect(signs()).toBe(before + 1);
  await approveEveryStage(user);
  await user.click(screen.getByRole('button', { name: 'המשך להקצאה' }));
  expect(
    await screen.findByText(/צריך להשלים דבר אחד לפני ההקצאה. בשלב 2, .*: יש שדה ריק./),
  ).toBeInTheDocument();
  await waitFor(() => {
    expect(document.activeElement).toHaveAttribute('data-p');
  });
  expect(document.activeElement).toHaveAttribute('aria-invalid', 'true');
}, 30_000);

test('a unit that could not be saved says so and can be assigned again without a second copy', async () => {
  const { sent } = mockTeacherApi();
  let posts = 0;
  server.use(
    http.post('/api/feed/posts', () => {
      posts++;
      return posts === 1
        ? new HttpResponse(null, { status: 500 })
        : HttpResponse.json({ post: {} }, { status: 201 });
    }),
  );
  const user = userEvent.setup();
  renderApp('/teacher/create-unit');
  await makeUnit(user);
  await approveEveryStage(user);
  await user.click(screen.getByRole('button', { name: 'המשך להקצאה' }));
  await user.click(await screen.findByRole('button', { name: 'הקצאת היחידה' }));
  expect(await screen.findByText('לא הצלחנו לשמור. כדאי לנסות שוב.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'הקצאת היחידה' })).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'הקצאת היחידה' }));
  await waitFor(() => {
    expect(posts).toBe(2);
  });
  expect(await screen.findByRole('heading', { name: /הוקצתה/ })).toBeInTheDocument();
  /* The first try saved the unit and only sharing failed: the second try shares it, it does not save it again */
  expect(sent.unitPosts).toBe(1);
}, 30_000);
