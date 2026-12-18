import type { FeedPostView, UnitView } from '@beesafe/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test, vi } from 'vitest';
import arabicPosts from '../../../../backend/content/ar/feed-posts.json';
import samplePosts from '../../../../backend/content/he/feed-posts.json';
import { pseudoText } from '../../i18n/pseudo.ts';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { mockStudentApi, READY_UNITS } from '../../test/student-api.ts';
import { unitView } from '../../test/fixtures.ts';

const DAY = 86_400_000;

/* The server's sample posts, as the API sends them to a player who has done nothing yet */
const asSent = (posts: typeof samplePosts) =>
  posts.map(({ daysAgo, demoThanks, ...post }) => ({
    ...post,
    createdAt: new Date(Date.now() - daysAgo * DAY).toISOString(),
    thanks: demoThanks,
    thankedByMe: false,
    savedByMe: false,
    mine: false,
  })) as unknown as FeedPostView[];
const SAMPLES = asSent(samplePosts);

interface Sent {
  /** Every request that changes something, as "METHOD /path" */
  changes: string[];
  post?: Record<string, unknown>;
}

/** The API the page talks to: the feed with the player's thanks and saves, and publishing. The player and the units
    are the student API's */
function mockFeedApi({ units = READY_UNITS }: { units?: UnitView[] } = {}) {
  const sent: Sent = { changes: [] };
  const posts = [...SAMPLES];
  const api = mockStudentApi({ player: { beeChosen: true }, units });
  const reactTo = (kind: 'thanks' | 'save', on: boolean) =>
    http[on ? 'put' : 'delete'](`/api/feed/posts/:id/${kind}`, ({ params }) => {
      const id = String(params.id);
      sent.changes.push(`${on ? 'PUT' : 'DELETE'} /api/feed/posts/${id}/${kind}`);
      const index = posts.findIndex((post) => post.id === id);
      const post = posts[index];
      if (!post)
        return HttpResponse.json({ error: { code: 'post_not_found', message: '' } }, { status: 404 });
      posts[index] =
        kind === 'thanks'
          ? { ...post, thankedByMe: on, thanks: post.thanks + (on ? 1 : -1) }
          : { ...post, savedByMe: on };
      return new HttpResponse(null, { status: 204 });
    });
  server.use(
    http.get('/api/feed', () => HttpResponse.json({ posts })),
    reactTo('thanks', true),
    reactTo('thanks', false),
    reactTo('save', true),
    reactTo('save', false),
    http.post('/api/feed/posts', async ({ request }) => {
      const body = (await request.json()) as Record<string, string>;
      sent.post = body;
      sent.changes.push('POST /api/feed/posts');
      const unit = units.find((view) => view.unit.id === body.unitId)?.unit;
      const created = {
        id: 'm1',
        kind: 'unit',
        unitId: body.unitId,
        title: unit?.title,
        summary: unit?.summary,
        authorName: body.authorName,
        authorRole: body.authorRole,
        color: '#FFD95A',
        grade: body.grade,
        tags: [],
        classes: 1,
        ...(body.say && { say: body.say }),
        createdAt: new Date().toISOString(),
        thanks: 0,
        thankedByMe: false,
        savedByMe: false,
        mine: true,
      } as unknown as FeedPostView;
      posts.unshift(created);
      return HttpResponse.json({ post: created }, { status: 201 });
    }),
  );
  return { sent, api };
}

const byId = (id: string): HTMLElement => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`no element #${id}`);
  return element;
};

/** A post of the feed, by its ID */
const postCard = (id: string) => within(byId(id));

const postIds = () => [...document.querySelectorAll('#posts > article')].map((card) => card.id);

const toastText = () => document.getElementById('toast')?.textContent;

test('shows the header with the page marked, what suits the class, and the posts with their tags and how long ago', async () => {
  mockFeedApi();
  renderApp('/teacher/feed');
  expect(await screen.findByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'פיד אנשי חינוך' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('חטיבת ביניים')).toBeInTheDocument();

  const fit = within(byId('fit'));
  expect(fit.getByRole('heading', { level: 2 })).toHaveTextContent("כיתה ח'2 מזהה התחזות רק ב־31%");
  /* The posts with the class's sign, by how much they grew the share: 29→72, 28→66, then a lesson with no numbers */
  expect(fit.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
    'מי באמת כותב?',
    'החשבון השני',
    'הקוד שלא שולחים לאף אחד',
  ]);
  expect(fit.getByRole('img', { name: 'זיהוי עלה מ־29% ל־72%' })).toBeInTheDocument();
  expect(fit.getByText('זיהוי התחזות ב־14 כיתות ששיחקו')).toBeInTheDocument();
  expect(fit.getByText('9 כיתות השתמשו · 27 תודות')).toBeInTheDocument();

  expect(postIds()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']);
  const first = postCard('p1');
  expect(first.getByText('רחל ל.')).toBeInTheDocument();
  expect(first.getByText("מחנכת ז'3 · לפני יומיים")).toBeInTheDocument();
  expect(first.getByText('יחידה')).toBeInTheDocument();
  expect(
    first.getByText('"הכיתה התווכחה עשר דקות על "חברה מהכיתה". הכי טוב שהיה לי השנה."'),
  ).toBeInTheDocument();
  expect(first.getByText('מתוך היחידה')).toBeInTheDocument();
  expect(first.getByText('✓ עברה 4 אישורי בדיקה')).toBeInTheDocument();
  expect(first.getByText('14 כיתות')).toBeInTheDocument();
  expect(postCard('p2').getByText('שיעור 10 דקות')).toBeInTheDocument();
  expect(postCard('p2').getByText(/פתיחה · 2 דק/)).toBeInTheDocument();
  expect(postCard('p3').getByText('מורה למחשבים · לפני שבוע')).toBeInTheDocument();
  expect(postCard('p7').getByText('חנה ר.')).toBeInTheDocument();
  expect(postCard('p8').getByText(/לפני שבועיים/)).toBeInTheDocument();

  /* The most thanked, of other teachers */
  const top = within(byId('top3'));
  expect(top.getAllByRole('link').map((link) => link.textContent)).toEqual([
    'מי באמת כותב?',
    'מילים שפוגעות',
    'מה אני משתפת',
  ]);
  /* The buttons: all, then the signs in the order the posts have them (seven at most) */
  const tags = within(screen.getByRole('group', { name: 'סינון לפי נושא' }));
  expect(tags.getAllByRole('button').map((button) => button.textContent)).toEqual([
    'הכול',
    'התחזות',
    'קוד אימות',
    'בריונות',
    'צופים מהצד',
    'מידע אישי',
    'לחץ חברתי',
    'הפיד',
  ]);
  expect(tags.getByRole('button', { name: 'הכול' })).toHaveAttribute('aria-pressed', 'true');
});

test('filters by sign, by kind and by words, and says so when nothing is found', async () => {
  mockFeedApi();
  const user = userEvent.setup();
  renderApp('/teacher/feed');
  const tags = within(await screen.findByRole('group', { name: 'סינון לפי נושא' }));
  const kinds = within(screen.getByRole('group', { name: 'סינון לפי סוג' }));

  await user.click(tags.getByRole('button', { name: 'התחזות' }));
  expect(tags.getByRole('button', { name: 'התחזות' })).toHaveAttribute('aria-pressed', 'true');
  expect(postIds()).toEqual(['p1', 'p2', 'p4']);

  await user.click(kinds.getByRole('button', { name: 'שיעורים' }));
  expect(postIds()).toEqual(['p2']);
  await user.click(kinds.getByRole('button', { name: 'כל הסוגים' }));
  await user.click(tags.getByRole('button', { name: 'הכול' }));
  expect(postIds()).toHaveLength(8);

  /* The words are looked for in the title and the summary, with the spaces around them ignored */
  await user.type(screen.getByRole('searchbox', { name: 'חיפוש יחידה' }), '  חשבון  ');
  expect(postIds()).toEqual(['p1', 'p4']);
  await user.clear(screen.getByRole('searchbox', { name: 'חיפוש יחידה' }));
  await user.type(screen.getByRole('searchbox', { name: 'חיפוש יחידה' }), 'אין כזה דבר');
  expect(postIds()).toEqual([]);
  expect(screen.getByText('לא נמצא שיתוף שמתאים לחיפוש')).toBeInTheDocument();
});

test('thanks and saves are the player’s, sent to the server, and shown as pressed with the new count', async () => {
  const { sent } = mockFeedApi();
  const user = userEvent.setup();
  renderApp('/teacher/feed');
  await screen.findByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' });

  const thanks = () => postCard('p1').getByRole('button', { name: /תודות/ });
  expect(thanks()).toHaveAttribute('aria-pressed', 'false');
  expect(thanks()).toHaveAccessibleName('41 תודות');
  await user.click(thanks());
  await waitFor(() => {
    expect(thanks()).toHaveAttribute('aria-pressed', 'true');
  });
  expect(thanks()).toHaveAccessibleName('42 תודות');
  expect(thanks()).toHaveTextContent('42');
  /* The thanks count in the list of the most thanked is the new one too */
  expect(within(byId('top3')).getByText(/^42 תודות/)).toBeInTheDocument();
  await user.click(thanks());
  await waitFor(() => {
    expect(thanks()).toHaveAttribute('aria-pressed', 'false');
  });
  expect(thanks()).toHaveAccessibleName('41 תודות');

  const save = () => postCard('p3').getByRole('button', { name: /^(שמירה|נשמר)$/ });
  await user.click(save());
  await waitFor(() => {
    expect(save()).toHaveAttribute('aria-pressed', 'true');
  });
  expect(save()).toHaveTextContent('נשמר');
  expect(toastText()).toBe('נשמר אצלך');
  await user.click(save());
  await waitFor(() => {
    expect(save()).toHaveAttribute('aria-pressed', 'false');
  });
  expect(toastText()).toBe('הוסר מהשמורים');

  expect(sent.changes).toEqual([
    'PUT /api/feed/posts/p1/thanks',
    'DELETE /api/feed/posts/p1/thanks',
    'PUT /api/feed/posts/p3/save',
    'DELETE /api/feed/posts/p3/save',
  ]);
});

test('a lesson is added to tomorrow’s plan, and a unit is assigned from a dialog, with the date in the message', async () => {
  const { sent } = mockFeedApi();
  const user = userEvent.setup();
  renderApp('/teacher/feed');
  await screen.findByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' });

  await user.click(postCard('p2').getByRole('button', { name: 'לשיעור מחר' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(toastText()).toBe('"הקוד שלא שולחים לאף אחד" נוסף לשיעור של מחר לדשבורד');
  expect(within(byId('toast')).getByRole('link', { name: 'לדשבורד' })).toHaveAttribute(
    'href',
    '/teacher/dashboard',
  );

  await user.click(postCard('p3').getByRole('button', { name: 'להקצות' }));
  const dialog = await screen.findByRole('dialog', { name: 'הקצאה לכיתה' });
  expect(within(dialog).getByText(/"מילים שפוגעות" · שרה ב\.\. הכיתה תקבל עותק/)).toBeInTheDocument();
  /* The focus is in the dialog; the next class is not open yet */
  expect(within(dialog).getByRole('combobox', { name: 'לאיזו כיתה' })).toHaveFocus();
  expect(within(dialog).getByRole('option', { name: "ח'2 · 29 תלמידים" })).not.toBeDisabled();
  expect(within(dialog).getByRole('option', { name: "ח'3 · בקרוב" })).toBeDisabled();
  fireEvent.change(within(dialog).getByLabelText('עד מתי'), { target: { value: '2026-12-27' } });
  await user.click(within(dialog).getByRole('button', { name: 'להקצות' }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(toastText()).toBe('"מילים שפוגעות" הוקצתה לכיתה ח\'2 עד 27.12 לראות כתלמידה');
  /* Nothing is saved: there is no assignment on the server yet */
  expect(sent.changes).toEqual([]);

  /* Seeing the unit as a student sets it as the current unit and opens the map */
  await user.click(within(byId('toast')).getByRole('link', { name: 'לראות כתלמידה' }));
  await waitFor(() => {
    expect(screen.queryByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' })).not.toBeInTheDocument();
  });
});

test('trying a unit as a student makes it the current one and opens the map', async () => {
  const user = userEvent.setup();
  const { api } = mockFeedApi();
  renderApp('/teacher/feed');
  await screen.findByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' });
  /* A post with no unit has no such button */
  expect(postCard('p1').queryByRole('button', { name: 'לנסות כתלמידה' })).not.toBeInTheDocument();
  await user.click(postCard('p3').getByRole('button', { name: 'לנסות כתלמידה' }));
  await waitFor(() => {
    expect(api.player.currentUnitId).toBe('bully');
  });
  expect(api.changes).toEqual(['PATCH /api/me {"currentUnitId":"bully"}']);
  await waitFor(() => {
    expect(screen.queryByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' })).not.toBeInTheDocument();
  });
});

test('"details" clears the filters and goes to the post', async () => {
  mockFeedApi();
  const user = userEvent.setup();
  const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
  const scrolledTo = () =>
    scroll.mock.contexts.map((context) => (context instanceof HTMLElement ? context.id : ''));
  renderApp('/teacher/feed');
  await screen.findByRole('heading', { name: 'פיד אנשי חינוך נתוני דמו' });
  await user.click(
    within(screen.getByRole('group', { name: 'סינון לפי סוג' })).getByRole('button', { name: 'שיעורים' }),
  );
  await user.type(screen.getByRole('searchbox', { name: 'חיפוש יחידה' }), 'קוד');
  expect(postIds()).toEqual(['p2']);

  const recommendation = within(byId('fit')).getByRole('heading', { name: 'החשבון השני' }).closest('article');
  if (!recommendation) throw new Error('no recommendation');
  await user.click(within(recommendation).getByRole('button', { name: 'לפרטים' }));
  expect(postIds()).toHaveLength(8);
  expect(screen.getByRole('searchbox', { name: 'חיפוש יחידה' })).toHaveValue('');
  expect(scrolledTo()).toEqual(['p4']);

  await user.click(within(byId('top3')).getByRole('link', { name: 'מילים שפוגעות' }));
  expect(scrolledTo()).toEqual(['p4', 'p3']);
});

test('sharing: with no unit of her own the dialog says so, and Escape closes it and gives the focus back', async () => {
  mockFeedApi();
  const user = userEvent.setup();
  renderApp('/teacher/feed');
  const share = await screen.findByRole('button', { name: 'שיתוף יחידה שיצרתי' });
  await user.click(share);
  const dialog = await screen.findByRole('dialog', { name: 'שיתוף עם מורות אחרות' });
  expect(within(dialog).getByText(/עוד לא יצרת יחידה/)).toHaveTextContent(
    'עוד לא יצרת יחידה. ליצירת יחידה · אחרי האישור היא תופיע כאן.',
  );
  expect(within(dialog).getByRole('link', { name: 'ליצירת יחידה' })).toHaveAttribute(
    'href',
    '/teacher/create-unit',
  );
  expect(within(dialog).getByRole('button', { name: 'שיתוף' })).toBeDisabled();
  expect(within(dialog).getByLabelText('משפט מהכיתה שלך')).toHaveAttribute('maxlength', '180');

  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(share).toHaveFocus();

  /* A click on the dark backdrop closes it too, a click inside does not */
  await user.click(share);
  const again = await screen.findByRole('dialog');
  await user.click(within(again).getByRole('heading', { name: 'שיתוף עם מורות אחרות' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  await user.click(screen.getByRole('dialog'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('sharing one of her own units publishes it, and it is first in the feed, as hers', async () => {
  const mine = unitView({ id: 'u-mine', title: 'היחידה שלי', summary: 'על מה שלמדנו' }, true);
  const { sent } = mockFeedApi({ units: [...READY_UNITS, mine] });
  const user = userEvent.setup();
  renderApp('/teacher/feed');
  await user.click(await screen.findByRole('button', { name: 'שיתוף יחידה שיצרתי' }));
  const dialog = await screen.findByRole('dialog', { name: 'שיתוף עם מורות אחרות' });
  /* Only her own units are offered, the first chosen */
  expect(within(dialog).getAllByRole('radio')).toHaveLength(1);
  expect(within(dialog).getByRole('radio', { name: /היחידה שלי/ })).toBeChecked();
  expect(within(dialog).getByRole('radio')).toHaveFocus();
  await user.type(within(dialog).getByLabelText('משפט מהכיתה שלך'), '  הכיתה אהבה  ');
  await user.click(within(dialog).getByRole('button', { name: 'שיתוף' }));

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
  expect(sent.post).toEqual({
    unitId: 'u-mine',
    say: 'הכיתה אהבה',
    authorName: "המחנכת של ח'2",
    authorRole: 'חטיבת ביניים',
    grade: "ח'",
  });
  expect(toastText()).toBe('היחידה שותפה בפיד');
  await waitFor(() => {
    expect(postIds()[0]).toBe('m1');
  });
  const own = postCard('m1');
  expect(own.getByText("המחנכת של ח'2 (את)")).toBeInTheDocument();
  expect(own.getByText('חטיבת ביניים · עכשיו')).toBeInTheDocument();
  expect(own.getByText('"הכיתה אהבה"')).toBeInTheDocument();
  /* Her own tag is a button to filter by, and her post is not among the most thanked */
  expect(screen.getByRole('button', { name: 'שלי' })).toBeInTheDocument();
  expect(within(byId('top3')).queryByText('היחידה שלי')).not.toBeInTheDocument();
});

test('in the test language every text is pseudo, the sample posts too', async () => {
  mockFeedApi();
  renderApp('/teacher/feed', { lang: 'en-XA' });
  expect(await screen.findByRole('link', { name: pseudoText('פיד אנשי חינוך') })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const first = postCard('p1');
  expect(first.getByRole('heading', { name: pseudoText('מי באמת כותב?') })).toBeInTheDocument();
  expect(first.getByText(`${pseudoText("מחנכת ז'3")} · ${pseudoText('לפני יומיים')}`)).toBeInTheDocument();
  /* The tags are topic IDs, not texts, so the class's posts are still found */
  expect(
    within(byId('fit')).getByRole('heading', {
      name: pseudoText('מי באמת כותב?'),
    }),
  ).toBeInTheDocument();
});

test('in Arabic the feed is asked for in Arabic: the posts, their tags and what suits the class', async () => {
  mockFeedApi();
  const langs: (string | null)[] = [];
  server.use(
    http.get('/api/feed', ({ request }) => {
      const lang = new URL(request.url).searchParams.get('lang');
      langs.push(lang);
      return HttpResponse.json({ posts: lang === 'ar' ? asSent(arabicPosts) : SAMPLES });
    }),
  );
  renderApp('/teacher/feed', { lang: 'ar' });
  const fit = within(await waitFor(() => byId('fit')));
  expect(langs).toEqual(['ar']);
  expect(fit.getByRole('heading', { level: 2 })).toHaveTextContent('انتحال الهوية');
  expect(fit.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
    'من يكتب حقًا؟',
    'الحساب الثاني',
    'الرمز الذي لا نرسله لأحد',
  ]);
  const first = postCard('p1');
  expect(first.getByText('انتحال الهوية')).toBeInTheDocument();
  expect(first.getByText('رمز التحقق')).toBeInTheDocument();
  const chips = within(byId('chips'));
  expect(chips.getByRole('button', { name: 'انتحال الهوية' })).toBeInTheDocument();
  expect(chips.queryByRole('button', { name: 'התחזות' })).toBeNull();
});
