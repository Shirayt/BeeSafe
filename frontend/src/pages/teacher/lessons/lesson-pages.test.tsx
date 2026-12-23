// The new lesson page and the lesson page: choosing, creating, reading, editing, rewriting and printing
import type { ClassLessonView, LessonAvailabilityResponse, LessonSection } from '@beesafe/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import he from '../../../i18n/locales/he.json';
import { renderApp } from '../../../test/render.tsx';
import { server } from '../../../test/server.ts';

const texts = he.classLessons;
const BASE = '/api/teacher/classes/one/lessons';
const PAGE = '/teacher/classes/one/lessons';
const NEW_PAGE = `${PAGE}/new?unitId=u1`;

const section = (id: string, over: Partial<ClassLessonView['sections'][number]> = {}) => ({
  id,
  type: 'opening' as LessonSection['type'],
  title: `Title ${id}`,
  audience: 'class' as const,
  locked: false,
  minutes: 2,
  text: `Text of ${id}`,
  fixedText: null,
  edited: false,
  ...over,
});

const lesson = (over: Partial<ClassLessonView> = {}): ClassLessonView => ({
  id: 'l1',
  unitId: 'u1',
  lang: 'he',
  duration: 15,
  ageGroup: '13-15',
  focusStage: null,
  source: 'base',
  requestApplied: null,
  revision: 1,
  createdAt: '2026-12-23T10:00:00.000Z',
  updatedAt: '2026-12-23T10:00:00.000Z',
  sections: [
    section('goal', { audience: 'teacher', locked: true, minutes: 0, title: 'Goal' }),
    section('opening'),
    section('practice', { fixedText: 'Fixed sentence', title: 'Practice' }),
    section('safety', { locked: true, title: 'Safety' }),
    section('note', { audience: 'teacher', locked: true, minutes: 0, title: 'Note' }),
  ],
  ...over,
});

const withAvailability = (over: Partial<LessonAvailabilityResponse> = {}) => {
  server.use(
    http.get(`${BASE}/availability`, () =>
      HttpResponse.json({
        aiAvailable: true,
        units: [{ unitId: 'u1', ageGroups: ['10-12', '13-15', '16-18'] }],
        ...over,
      }),
    ),
  );
};
const withLesson = (shown = lesson()) => {
  server.use(http.get(`${BASE}/l1`, () => HttpResponse.json(shown)));
};
/** Records the bodies sent, and answers with `shown` */
const onCreate = (shown = lesson()) => {
  const sent: unknown[] = [];
  server.use(
    http.post(BASE, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(shown, { status: 201 });
    }),
  );
  withLesson(shown);
  return sent;
};
const failure = (status: number, code: string) =>
  HttpResponse.json({ error: { code, message: code } }, { status });

beforeEach(() => {
  server.use(
    http.get('/api/teacher/classes', () =>
      HttpResponse.json({
        classes: [
          {
            id: 'one',
            name: 'Class A',
            academicYear: null,
            assignments: [
              {
                id: 'a1',
                unit: { id: 'u1', title: 'Strangers' },
                assignedAt: '2026-12-01T08:00:00.000Z',
                dueAt: null,
              },
            ],
          },
        ],
        readyUnits: [],
      }),
    ),
    http.get(BASE, () => HttpResponse.json({ lessons: [] })),
    /* The class's home, where cancel and back lead: its insights are not what is tested here */
    http.get('/api/teacher/classes/one/insights', () => new HttpResponse(null, { status: 503 })),
  );
  withAvailability();
});

function elementOf(element: Element | null): HTMLElement {
  if (!(element instanceof HTMLElement)) throw new Error('No element');
  return element;
}

const button = (name: string) => screen.findByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });
const requestBox = () => screen.queryByRole('textbox', { name: texts.request.label });
const requestField = () => screen.getByRole('textbox', { name: texts.request.label });
const minutes = (count: number) => `${String(count)} דקות`;

describe('the new lesson page', () => {
  test('starts with 15 minutes and the ages 13-15, and sends what was chosen', async () => {
    const user = userEvent.setup();
    const sent = onCreate();
    const { router } = renderApp(`${NEW_PAGE}&stage=3`);
    expect(await screen.findByText('יחידה: Strangers')).toBeVisible();
    await button(texts.new.submit);
    expect(radio(minutes(15))).toBeChecked();
    expect(radio('13-15')).toBeChecked();
    await user.type(requestField(), '  משחק תפקידים  ');
    await user.click(radio(minutes(20)));
    await user.click(await button(texts.new.submit));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${PAGE}/l1`);
    });
    expect(sent).toEqual([
      {
        unitId: 'u1',
        lang: 'he',
        duration: 20,
        ageGroup: '13-15',
        focusStage: 3,
        request: 'משחק תפקידים',
      },
    ]);
    /* The form's address was replaced, so Back does not return to it */
    expect(router.state.historyAction).toBe('REPLACE');
  });

  test('takes the first age when there is no 13-15, and hides the request with no AI', async () => {
    withAvailability({ aiAvailable: false, units: [{ unitId: 'u1', ageGroups: ['10-12', '16-18'] }] });
    const sent = onCreate();
    renderApp(NEW_PAGE);
    await button(texts.new.submit);
    expect(radio('10-12')).toBeChecked();
    expect(requestBox()).not.toBeInTheDocument();
    await userEvent.setup().click(await button(texts.new.submit));
    await waitFor(() => {
      expect(sent).toMatchObject([{ ageGroup: '10-12', request: null }]);
    });
  });

  test.each(['0', '5', '1.5', 'x', ''])('sends no stage for the stage "%s" of the address', async (stage) => {
    const sent = onCreate();
    renderApp(`${NEW_PAGE}&stage=${stage}`);
    await userEvent.setup().click(await button(texts.new.submit));
    await waitFor(() => {
      expect(sent).toMatchObject([{ focusStage: null }]);
    });
  });

  test('a unit with no lesson says so, with a way back', async () => {
    renderApp(`${PAGE}/new?unitId=other`);
    expect(await screen.findByText(texts.new.unavailable)).toBeVisible();
    expect(screen.getByRole('link', { name: texts.back })).toHaveAttribute('href', '/teacher/classes/one');
    expect(screen.queryByRole('button', { name: texts.new.submit })).not.toBeInTheDocument();
  });

  test('lists the earlier lessons of the unit as links', async () => {
    server.use(http.get(BASE, () => HttpResponse.json({ lessons: [lesson({ id: 'old' })] })));
    renderApp(NEW_PAGE);
    const heading = await screen.findByRole('heading', { name: texts.new.earlier });
    const link = within(elementOf(heading.parentElement)).getByRole('link');
    expect(link).toHaveAttribute('href', `${PAGE}/old`);
  });

  test('is busy while the lesson is made, and leaving aborts the request', async () => {
    let signal: AbortSignal | undefined;
    server.use(
      http.post(BASE, async ({ request }) => {
        signal = request.signal;
        await delay('infinite');
        return HttpResponse.json(lesson());
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp(NEW_PAGE);
    await user.click(await button(texts.new.submit));
    expect(await screen.findByText(texts.new.busy)).toBeVisible();
    expect(await button(texts.new.submit)).toBeDisabled();
    await user.click(await button(texts.cancel));
    await waitFor(() => {
      expect(signal?.aborted).toBe(true);
    });
    expect(router.state.location.pathname).toBe('/teacher/classes/one');
  });

  test.each([
    [404, 'lesson_not_available', texts.errors.lesson_not_available],
    [429, 'lesson_rate_limited', texts.errors.lesson_rate_limited],
    [429, 'lesson_busy', texts.errors.lesson_busy],
    [400, 'lesson_request_rejected', texts.errors.lesson_request_rejected],
    [500, 'internal_error', texts.errors.general],
  ])('a %i %s is told, and she may try again', async (status, code, text) => {
    server.use(http.post(BASE, () => failure(status, code)));
    renderApp(NEW_PAGE);
    await userEvent.setup().click(await button(texts.new.submit));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(await button(texts.new.submit)).toBeEnabled();
  });

  test('a request the server does not take, such as one with an email, is told as refused', async () => {
    const user = userEvent.setup();
    server.use(http.post(BASE, () => failure(400, 'invalid_request')));
    renderApp(NEW_PAGE);
    await button(texts.new.submit);
    await user.type(requestField(), 'a@b.co');
    await user.click(await button(texts.new.submit));
    expect(await screen.findByRole('alert')).toHaveTextContent(texts.errors.lesson_request_rejected);
  });

  test('a request that was not applied is told on the lesson page', async () => {
    const user = userEvent.setup();
    onCreate(lesson({ requestApplied: false }));
    renderApp(NEW_PAGE);
    await button(texts.new.submit);
    await user.type(requestField(), 'משחק');
    await user.click(await button(texts.new.submit));
    expect(await screen.findByText(texts.lesson.notApplied)).toBeVisible();
  });
});

const sectionOf = async (title: string) =>
  within(elementOf((await screen.findByRole('heading', { name: title })).closest('.lesson-section')));

/** Opens a section for editing and types `text` in place of its text */
async function edit(user: ReturnType<typeof userEvent.setup>, title: string, text: string) {
  const shown = await sectionOf(title);
  await user.click(shown.getByRole('button', { name: texts.edit }));
  const box = shown.getByRole('textbox', { name: title });
  await user.clear(box);
  await user.type(box, text);
}

describe('the lesson page', () => {
  test('shows the teacher texts first, then the class sections in order', async () => {
    withLesson(lesson({ source: 'adapted' }));
    renderApp(`${PAGE}/l1`);
    expect(await screen.findByRole('heading', { level: 1, name: 'שיעור: Strangers' })).toBeVisible();
    expect(screen.getByText(texts.lesson.adapted)).toBeVisible();
    expect(screen.getAllByRole('heading', { level: 3 }).map((each) => each.textContent)).toEqual([
      'Goal',
      'Note',
      'Title opening',
      'Practice',
      'Safety',
    ]);
  });

  test('locked and fixed texts have no edit control', async () => {
    withLesson();
    renderApp(`${PAGE}/l1`);
    for (const title of ['Goal', 'Note', 'Safety']) {
      const shown = await sectionOf(title);
      expect(shown.getByText(texts.lesson.locked)).toBeVisible();
      expect(shown.queryByRole('button')).not.toBeInTheDocument();
    }
    const practice = await sectionOf('Practice');
    await userEvent.setup().click(practice.getByRole('button', { name: texts.edit }));
    expect(practice.getByText('Fixed sentence')).toBeVisible();
    expect(practice.getByRole('textbox')).toHaveValue('Text of practice');
  });

  test('lesson text with HTML characters is shown as text', async () => {
    const html = '<img src=x onerror="alert(1)"> & <b>bold</b>';
    withLesson(lesson({ sections: [section('opening', { text: html, fixedText: '<i>fixed</i>' })] }));
    const { container } = renderApp(`${PAGE}/l1`);
    expect(await screen.findByText(html)).toBeVisible();
    expect(screen.getByText('<i>fixed</i>')).toBeVisible();
    expect(container.querySelector('img, b, i')).toBeNull();
  });

  test('edits are saved with the ones made before, and can be discarded', async () => {
    const user = userEvent.setup();
    const shown = lesson({
      sections: [section('opening', { edited: true, text: 'Edited before' }), section('practice')],
    });
    withLesson(shown);
    const sent: unknown[] = [];
    server.use(
      http.patch(`${BASE}/l1`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(
          lesson({ revision: 2, sections: [section('practice', { text: 'New words', edited: true })] }),
        );
      }),
    );
    renderApp(`${PAGE}/l1`);
    await edit(user, 'Title practice', 'Something');
    await user.click(await button(texts.discard));
    expect(screen.queryByRole('button', { name: texts.save })).not.toBeInTheDocument();
    expect(screen.getByText('Text of practice')).toBeVisible();

    await edit(user, 'Title practice', 'New words');
    await user.click(await button(texts.save));
    expect(await screen.findByText(texts.saved)).toBeVisible();
    expect(sent).toEqual([{ revision: 1, texts: { opening: 'Edited before', practice: 'New words' } }]);
    expect(screen.queryByRole('button', { name: texts.save })).not.toBeInTheDocument();
    expect(screen.getByText(texts.edited)).toBeVisible();
  });

  test('a conflict keeps the typed text, and offers to load again', async () => {
    const user = userEvent.setup();
    withLesson();
    server.use(http.patch(`${BASE}/l1`, () => failure(409, 'lesson_conflict')));
    renderApp(`${PAGE}/l1`);
    await edit(user, 'Title opening', 'Typed words');
    await user.click(await button(texts.save));
    expect(await screen.findByRole('alert')).toHaveTextContent(texts.errors.lesson_conflict);
    expect((await sectionOf('Title opening')).getByRole('textbox')).toHaveValue('Typed words');

    withLesson(lesson({ revision: 5, sections: [section('opening', { text: 'From elsewhere' })] }));
    await user.click(await button(texts.reload));
    expect(await screen.findByText('From elsewhere')).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Title opening' })).not.toBeInTheDocument();
  });

  test('a rewrite with edits asks first, and sends the request', async () => {
    const user = userEvent.setup();
    withLesson(lesson({ sections: [section('opening', { edited: true })] }));
    const sent: unknown[] = [];
    server.use(
      http.post(`${BASE}/l1/rewrite`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(
          lesson({ revision: 2, source: 'adapted', sections: [section('opening', { text: 'Rewritten' })] }),
        );
      }),
    );
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    renderApp(`${PAGE}/l1`);
    await user.click(await button(texts.rewrite.submit));
    expect(confirm).toHaveBeenCalledWith(texts.rewrite.confirm);
    expect(sent).toEqual([]);

    confirm.mockReturnValue(true);
    await user.type(requestField(), 'משחק');
    await user.click(await button(texts.rewrite.submit));
    expect(await screen.findByText('Rewritten')).toBeVisible();
    expect(sent).toEqual([{ revision: 1, request: 'משחק' }]);
  });

  test.each([
    [503, 'lesson_rewrite_unavailable', texts.errors.lesson_rewrite_unavailable],
    [409, 'lesson_base_changed', texts.errors.lesson_base_changed],
  ])('a rewrite that fails with %i %s keeps the lesson and the edits', async (status, code, text) => {
    const user = userEvent.setup();
    withLesson();
    server.use(http.post(`${BASE}/l1/rewrite`, () => failure(status, code)));
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    renderApp(`${PAGE}/l1`);
    await edit(user, 'Title opening', 'Typed words');
    await user.click(await button(texts.rewrite.submit));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect((await sectionOf('Title opening')).getByRole('textbox')).toHaveValue('Typed words');
  });

  test('with no AI there is no rewrite', async () => {
    withAvailability({ aiAvailable: false });
    withLesson();
    renderApp(`${PAGE}/l1`);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('button', { name: texts.rewrite.submit })).not.toBeInTheDocument();
  });

  test('warns before leaving with unsaved changes, inside the app and when the page closes', async () => {
    const user = userEvent.setup();
    withLesson();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { router } = renderApp(`${PAGE}/l1`);
    const closing = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    await screen.findByRole('heading', { level: 1 });
    expect(closing()).toBe(false);
    await edit(user, 'Title opening', 'Typed words');
    expect(closing()).toBe(true);
    await user.click(screen.getByRole('link', { name: texts.back }));
    await waitFor(() => {
      expect(confirm).toHaveBeenCalledWith(texts.unsaved.confirm);
    });
    expect(router.state.location.pathname).toBe(`${PAGE}/l1`);

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole('link', { name: texts.back }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/teacher/classes/one');
    });
  });

  test('the print button prints', async () => {
    withLesson();
    const print = vi.fn();
    vi.stubGlobal('print', print);
    renderApp(`${PAGE}/l1`);
    await userEvent.setup().click(await button(texts.print));
    expect(print).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  test('a lesson that does not exist is told', async () => {
    server.use(http.get(`${BASE}/l1`, () => failure(404, 'lesson_not_found')));
    renderApp(`${PAGE}/l1`);
    expect(await screen.findByRole('alert')).toHaveTextContent(texts.errors.lesson_not_found);
  });
});
