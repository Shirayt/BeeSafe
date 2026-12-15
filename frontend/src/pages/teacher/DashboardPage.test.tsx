import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, vi } from 'vitest';
import { pseudoText } from '../../i18n/pseudo.ts';
import { renderApp } from '../../test/render.tsx';
import { mockStudentApi } from '../../test/student-api.ts';

const byId = (id: string): HTMLElement => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`no element #${id}`);
  return element;
};

/** The names in the table, in the order shown */
const rowNames = () => [...document.querySelectorAll('#rows .nm span')].map((name) => name.textContent);
const row = (name: string) => within(screen.getByRole('button', { name }).closest('tr') as HTMLElement);
/** The item at `index`, or a failure: tests read lists whose length they know */
const at = <T,>(list: readonly T[], index: number): T => {
  const item = list[index];
  if (item === undefined) throw new Error(`no item ${String(index)}`);
  return item;
};
const toastText = () => document.getElementById('toast')?.textContent;

async function openDashboard(lang?: string) {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/teacher/dashboard', lang ? { lang } : {});
  await screen.findByRole('heading', { level: 1 });
}

test('shows the header with the page marked, the unit and the class, and the summary strip', async () => {
  await openDashboard();
  expect(screen.getByRole('link', { name: 'הכיתות שלי' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("הזר ברשת · ח'2");
  expect(byId('assigned')).toHaveTextContent('משימה פעילה · הוקצתה ב־24.11');
  expect(byId('due')).toHaveTextContent('נשארו 15 ימים עד 20.12');
  const options = within(byId('classPick')).getAllByRole('option');
  expect(options.map((option) => (option as HTMLOptionElement).disabled)).toEqual([false, true]);
  expect(options[0]).toHaveTextContent("ח'2 · 29 תלמידים");
  const strip = byId('strip');
  expect(within(strip).getByText('46%')).toBeInTheDocument();
  expect(within(strip).getByText('4/29')).toBeInTheDocument();
  expect(strip).toHaveTextContent('0 הודעות עידוד נשלחו');
});

test('"what needs you today" names who needs a push, the weakest sign, and a lesson', async () => {
  await openDashboard();
  const today = within(byId('today'));
  expect(today.getByRole('heading', { name: '5 תלמידים צריכים דחיפה' })).toBeInTheDocument();
  expect(today.getByText(/לא נכנסו 5 ימים או יותר/)).toHaveTextContent('אגם ועוד.');
  expect(today.getByRole('heading', { name: 'התחזות' })).toBeInTheDocument();
  expect(today.getByText('31%')).toBeInTheDocument();
  expect(today.getByText(/היי זאת אני, החלפתי חשבון/)).toBeInTheDocument();
  expect(today.getByRole('button', { name: 'להכין את השיעור' })).toBeInTheDocument();
});

test('the signs map shows the weakest first, with a lesson for those under 75%, and hides the numbers of a sign too few met', async () => {
  await openDashboard();
  const signs = [...byId('signs').children] as HTMLElement[];
  expect(signs.map((sign) => sign.querySelector('b')?.textContent)).toEqual([
    'התחזות',
    'שעות הלילה',
    'לחץ חברתי',
    'בקשת מידע אישי',
    'פיתוי ומתנות',
    'מעבר לאפליקציה אחרת',
    'בקשת סודיות',
    'גרימת אשמה',
  ]);
  const first = within(at(signs, 0));
  expect(first.getByRole('img', { name: '31% החלטות נכונות' })).toBeInTheDocument();
  expect(first.getByText('69% קיבלו את ההודעה')).toBeInTheDocument();
  expect(first.getByText('22 תלמידים נתקלו')).toBeInTheDocument();
  expect(signs.map((sign) => sign.className)).toEqual([
    'sg low',
    'sg low',
    'sg mid',
    'sg mid',
    'sg ok',
    'sg ok',
    'sg ok',
    'sg na',
  ]);
  /* A lesson button for the five signs under 75%, none for the others */
  expect(within(byId('signs')).getAllByRole('button', { name: 'שיעור על זה' })).toHaveLength(4);
  const last = within(at(signs, 7));
  expect(last.getByText('עוד אין מספיק תלמידים כדי להציג בלי לחשוף מישהו')).toBeInTheDocument();
  expect(last.queryByRole('img')).not.toBeInTheDocument();
  expect(byId('umap')).toHaveTextContent('סימן מוצג רק אחרי 5 תלמידים לפחות');
});

test('the side shows the funnel with its weakest step, and the activity of two weeks', async () => {
  await openDashboard();
  const rows = [...byId('funnel').children] as HTMLElement[];
  expect(rows.map((item) => item.textContent)).toEqual([
    '1. תיק החקירה24/29',
    '2. ממלכת הדבורה18/29',
    '3. מכונת הזמן15/29',
    '4. נחיל העזרה6/29',
    '5. סיכום ותעודה4/29',
  ]);
  expect(rows.map((item) => item.classList.contains('low'))).toEqual([false, false, false, true, false]);
  expect(byId('act').children).toHaveLength(14);
  expect(byId('act')).toHaveAttribute(
    'aria-label',
    expect.stringContaining('היום: 10, אתמול: 17, לפני יומיים: 12'),
  );
  expect(byId('act').children[0]).toHaveClass('t');
  /* The bars grow on the frame after the page shows */
  await waitFor(() => {
    expect(byId('funnel').querySelector<HTMLElement>('i')?.style.width).toMatch(/%$/);
  });
});

test('the table is filtered by status, with the counts, and by name', async () => {
  const user = userEvent.setup();
  await openDashboard();
  expect(rowNames()).toHaveLength(29);
  const filters = within(byId('filters'));
  expect(filters.getByRole('button', { name: /^הכול/ })).toHaveTextContent('29');
  expect(filters.getByRole('button', { name: /^תקועים/ })).toHaveTextContent('2');
  await user.click(filters.getByRole('button', { name: /^תקועים/ }));
  expect(filters.getByRole('button', { name: /^תקועים/ })).toHaveAttribute('aria-pressed', 'true');
  expect(rowNames()).toHaveLength(2);
  await user.click(filters.getByRole('button', { name: /^סיימו/ }));
  expect(rowNames()).toHaveLength(4);
  await user.click(filters.getByRole('button', { name: /^הכול/ }));
  await user.type(screen.getByRole('searchbox', { name: 'חיפוש שם' }), 'נועה');
  expect(rowNames()).toEqual(['נועה']);
  await user.clear(screen.getByRole('searchbox', { name: 'חיפוש שם' }));
  await user.type(screen.getByRole('searchbox', { name: 'חיפוש שם' }), 'zzz');
  expect(screen.getByText('אין תלמידים שמתאימים לסינון')).toBeInTheDocument();
});

test('a row shows the progress, the status, the XP and the last visit', async () => {
  await openDashboard();
  const noa = row('נועה');
  expect(noa.getByRole('img', { name: '3 מתוך 5 שלבים' })).toBeInTheDocument();
  const dots = [...noa.getByRole('img', { name: '3 מתוך 5 שלבים' }).children].map((dot) => dot.className);
  expect(dots).toEqual(['d', 'd', 'd', 'p', '']);
  expect(noa.getByText('בדרך')).toHaveClass('st', 'go');
  expect(noa.getByText('484')).toBeInTheDocument();
  expect(noa.getByText('לפני יומיים')).toBeInTheDocument();
  expect(row('אורי').getByText('סיים/ה')).toBeInTheDocument();
  expect(row('מאיה').getByText('לא נכנס/ה')).toBeInTheDocument();
});

test('the columns sort, and the sorted one says in which direction', async () => {
  const user = userEvent.setup();
  await openDashboard();
  const header = (name: string) => screen.getByRole('columnheader', { name });
  expect(header('התקדמות')).toHaveAttribute('aria-sort', 'descending');
  expect(header('שם')).not.toHaveAttribute('aria-sort');
  await user.click(within(header('שם')).getByRole('button'));
  expect(header('שם')).toHaveAttribute('aria-sort', 'ascending');
  const ascending = rowNames();
  expect(ascending).toEqual([...ascending].sort((a, b) => a.localeCompare(b, 'he')));
  await user.click(within(header('שם')).getByRole('button'));
  expect(rowNames()).toEqual([...ascending].reverse());
  await user.click(screen.getByRole('button', { name: 'XP' }));
  expect(row(at(rowNames(), 0)).getByText('809')).toBeInTheDocument();
});

test('students are selected one by one or all those shown, and the cheer button appears', async () => {
  const user = userEvent.setup();
  await openDashboard();
  const bulk = byId('bulk');
  expect(bulk).not.toHaveClass('on');
  await user.click(screen.getByRole('checkbox', { name: 'בחירת נועה' }));
  expect(bulk).toHaveClass('on');
  expect(byId('bulkN')).toHaveTextContent('נבחר תלמיד אחד');
  expect(screen.getByRole('checkbox', { name: 'בחירת נועה' }).closest('tr')).toHaveClass('sel');
  const all = screen.getByRole<HTMLInputElement>('checkbox', { name: 'בחירת כל המוצגים' });
  expect(all.indeterminate).toBe(true);
  await user.click(all);
  expect(all.indeterminate).toBe(false);
  expect(all.checked).toBe(true);
  expect(byId('bulkN')).toHaveTextContent('29 נבחרו');
  /* Select-all only touches those shown */
  await user.click(screen.getByRole('button', { name: 'ביטול' }));
  await user.click(within(byId('filters')).getByRole('button', { name: /^סיימו/ }));
  await user.click(all);
  expect(byId('bulkN')).toHaveTextContent('4 נבחרו');
  await user.click(within(byId('filters')).getByRole('button', { name: /^הכול/ }));
  expect(all.indeterminate).toBe(true);
  await user.click(byId('bulkClear'));
  expect(bulk).not.toHaveClass('on');
});

test('a student’s drawer shows her stages and dates, takes the focus, and gives it back when it closes', async () => {
  const user = userEvent.setup();
  await openDashboard();
  const drawer = byId('drawer');
  expect(drawer).toHaveAttribute('inert');
  const name = screen.getByRole('button', { name: 'נועה' });
  await user.click(name);
  expect(drawer).not.toHaveAttribute('inert');
  expect(drawer).toHaveClass('on');
  expect(byId('scrim')).toHaveClass('on');
  expect(byId('dx')).toHaveFocus();
  const view = within(drawer);
  expect(view.getByRole('heading', { name: 'נועה' })).toBeInTheDocument();
  expect(view.getByText('484 XP')).toBeInTheDocument();
  const steps = [...drawer.querySelectorAll('.tl li')].map((item) => item.textContent);
  expect(steps).toEqual([
    '✓תיק החקירההושלם29.11',
    '✓ממלכת הדבורההושלם1.12',
    '✓מכונת הזמןהושלם3.12',
    '4נחיל העזרהבתהליך',
    '5סיכום ותעודהעוד לא',
  ]);
  expect(drawer.querySelector('.hist')).toHaveTextContent('פעילות אחרונה: לפני יומיים');
  expect(drawer.querySelector('.hist')).toHaveTextContent('עידודים שנשלחו: עדיין לא');
  expect(view.getByText(/התשובות במשחקים לא נשמרות אצל המורה/)).toBeInTheDocument();
  /* Tab stays in the drawer */
  await user.tab();
  expect(drawer).toContainElement(document.activeElement as HTMLElement);
  await user.tab({ shift: true });
  await user.tab({ shift: true });
  expect(drawer).toContainElement(document.activeElement as HTMLElement);
  await user.keyboard('{Escape}');
  expect(drawer).not.toHaveClass('on');
  expect(drawer).toHaveAttribute('inert');
  expect(name).toHaveFocus();
  await user.click(name);
  await user.click(byId('scrim'));
  expect(drawer).not.toHaveClass('on');
});

test('a cheer to one student has her name and stage in it, shows a toast and "sent today", and closes the drawer', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(screen.getByRole('button', { name: 'נועה' }));
  await user.click(screen.getByRole('button', { name: 'שליחת עידוד לנועה' }));
  const dialog = screen.getByRole('dialog', { name: 'הודעת עידוד' });
  expect(byId('mto')).toHaveTextContent('אל: נועה · 3/5 שלבים');
  expect(screen.getByLabelText('נוסח ההודעה')).toHaveFocus();
  /* She has finished 3 stages, so the "almost there" message is chosen */
  expect(screen.getByRole('button', { name: 'כמעט שם' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('נוסח ההודעה')).toHaveValue('{שם}, עוד קצת ואת/ה בתעודה. אני גאה בך');
  expect(byId('cheerHint')).toHaveTextContent('{שם} ו־{שלב} מתחלפים אוטומטית');
  await user.click(screen.getByRole('button', { name: 'מחכים לך' }));
  expect(screen.getByRole('button', { name: 'כמעט שם' })).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByLabelText('נוסח ההודעה')).toHaveValue('היי {שם}, "{שלב}" מחכה לך. רק כמה דקות ביום');
  await user.click(within(dialog).getByRole('button', { name: 'שליחה' }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(toastText()).toBe('ההודעה נשלחה לנועה');
  expect(byId('drawer')).not.toHaveClass('on');
  expect(row('נועה').getByRole('button', { name: 'נשלח היום' })).toHaveClass('cheer', 'sent');
  expect(byId('strip')).toHaveTextContent('1 הודעות עידוד נשלחו');
  /* The plane flies and goes */
  expect(document.querySelectorAll('.plane')).toHaveLength(1);
  await waitFor(() => {
    expect(document.querySelectorAll('.plane')).toHaveLength(0);
  });
  /* Her drawer has what was sent, with her name and the stage she is on */
  await user.click(screen.getByRole('button', { name: 'נועה' }));
  expect(byId('drawer').querySelector('.hist')).toHaveTextContent(
    'היי נועה, "נחיל העזרה" מחכה לך. רק כמה דקות ביום',
  );
});

test('an empty cheer is not sent, and the field gets the focus', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(row('נועה').getByRole('button', { name: 'עידוד' }));
  const field = screen.getByLabelText('נוסח ההודעה');
  await user.clear(field);
  await user.click(screen.getByRole('button', { name: 'שליחה' }));
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(field).toHaveFocus();
  expect(toastText()).toBe('');
});

test('cheering the selected sends each one her own message, and "cheer them all" goes to those who need a push', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(screen.getByRole('checkbox', { name: 'בחירת נועה' }));
  await user.click(screen.getByRole('checkbox', { name: 'בחירת יעל' }));
  await user.click(byId('bulkSend'));
  expect(byId('mto')).toHaveTextContent('אל: 2 תלמידים · כל אחד יקבל את ההודעה עם השם שלו');
  /* More than one: the "waiting for you" message */
  expect(screen.getByRole('button', { name: 'מחכים לך' })).toHaveAttribute('aria-pressed', 'true');
  await user.click(screen.getByRole('button', { name: 'שליחה' }));
  expect(toastText()).toBe('נשלחו שתי הודעות אישיות');
  expect(byId('bulk')).not.toHaveClass('on');
  expect(row('יעל').getByRole('button', { name: 'נשלח היום' })).toBeInTheDocument();

  await user.click(within(byId('today')).getByRole('button', { name: 'עידוד אישי לכולם' }));
  expect(byId('mto')).toHaveTextContent('אל: 5 תלמידים');
  await user.click(screen.getByRole('button', { name: 'שליחה' }));
  expect(toastText()).toBe('נשלחו 5 הודעות אישיות');
  /* Everyone who needed a push got one: the card says so, and shows the stuck */
  const today = within(byId('today'));
  expect(today.queryByRole('button', { name: 'עידוד אישי לכולם' })).not.toBeInTheDocument();
  await user.click(today.getByRole('button', { name: 'כולם קיבלו עידוד היום' }));
  expect(rowNames()).toHaveLength(2);
});

test('Escape closes the cheer dialog and leaves the drawer under it open', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(screen.getByRole('button', { name: 'נועה' }));
  const opener = screen.getByRole('button', { name: 'שליחת עידוד לנועה' });
  await user.click(opener);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(byId('drawer')).toHaveClass('on');
  expect(opener).toHaveFocus();
});

test('a lesson on one sign is prepared, then shown with a second sign beside it, a goal, three parts and its source', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(at(within(byId('signs')).getAllByRole('button', { name: 'שיעור על זה' }), 2));
  const dialog = screen.getByRole('dialog', { name: 'מכין את השיעור...' });
  expect(byId('lsrc')).toHaveTextContent('Claude עובר על נתוני הכיתה');
  expect(byId('lbody').querySelectorAll('.skel')).toHaveLength(4);
  expect(within(dialog).getByRole('button', { name: 'העתקה' })).toBeDisabled();
  expect(byId('lclose')).toHaveFocus();

  expect(await screen.findByRole('dialog', { name: /לחץ חברתי/ }, { timeout: 4000 })).toBe(dialog);
  expect(byId('lt')).toHaveTextContent('לחץ חברתי ו');
  expect(byId('lsrc')).toHaveTextContent('מערך לדוגמה אין כאן חיבור ל-AI, לכן מוצג מערך מוכן מראש');
  const body = byId('lbody');
  expect(body.querySelector('p')).toHaveTextContent('המטרה:');
  expect([...body.querySelectorAll('h4')].map((heading) => heading.textContent)).toEqual([
    "פתיחה2 דק'",
    "דיון5 דק'",
    "סיכום3 דק'",
  ]);
  expect(body.querySelector('.board')).toHaveTextContent('כולן בכיתה כבר בקבוצה הסודית, רק את לא');
  expect(body.querySelectorAll('li')).toHaveLength(3);
  expect(body.querySelector('.take')).toBeInTheDocument();
  expect(byId('lclose')).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the lesson from "what needs you today" is on two signs; another wording starts again; copy writes the text', async () => {
  const user = userEvent.setup();
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  await openDashboard();
  await user.click(screen.getByRole('button', { name: 'להכין את השיעור' }));
  await screen.findByRole(
    'dialog',
    { name: 'התחזות ושעות הלילה: איך יודעים מי באמת כותב לנו?' },
    { timeout: 4000 },
  );
  await user.click(byId('lagain'));
  expect(byId('lt')).toHaveTextContent('מכין את השיעור...');
  expect(byId('lbody').querySelectorAll('.skel')).toHaveLength(4);
  await waitFor(
    () => {
      expect(byId('lt')).toHaveTextContent('התחזות ושעות הלילה');
    },
    { timeout: 4000 },
  );
  await user.click(byId('lcopy'));
  expect(writeText).toHaveBeenCalledTimes(1);
  const copied = String(writeText.mock.calls[0]?.[0]);
  expect(copied).toContain('התחזות ושעות הלילה: איך יודעים מי באמת כותב לנו?');
  expect(copied).toContain('המטרה: התלמידים יזהו שני סימני אזהרה');
  expect(copied).toContain('על הלוח: "היי זאת אני');
  expect(toastText()).toBe('המערך הועתק');

  writeText.mockRejectedValue(new Error('no'));
  await user.click(byId('lcopy'));
  await waitFor(() => {
    expect(toastText()).toBe('לא הצלחתי להעתיק. אפשר לסמן ולהעתיק ידנית');
  });
});

test('closing the lesson while it is being prepared shows nothing later', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(screen.getByRole('button', { name: 'להכין את השיעור' }));
  await user.click(byId('lclose'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1600));
  });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('print opens the browser’s print dialog', async () => {
  const user = userEvent.setup();
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  await openDashboard();
  await user.click(screen.getByRole('button', { name: 'להכין את השיעור' }));
  fireEvent.click(byId('lprint'));
  expect(print).toHaveBeenCalledTimes(1);
});

test('in the test language every text is pseudo, the sample class and the unit too', async () => {
  await openDashboard('en-XA');
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(pseudoText('הזר ברשת'));
  expect(byId('signs').querySelector('b')).toHaveTextContent(pseudoText('התחזות'));
  expect(screen.getByRole('button', { name: pseudoText('נועה') })).toBeInTheDocument();
  expect(within(byId('filters')).getAllByRole('button')).toHaveLength(5);
});

test('a plane keeps flying when the page changes under it, and goes after its own time', async () => {
  const user = userEvent.setup();
  await openDashboard();
  await user.click(row('נועה').getByRole('button', { name: 'עידוד' }));
  await user.click(screen.getByRole('button', { name: 'שליחה' }));
  expect(document.querySelectorAll('.plane')).toHaveLength(1);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
  });
  /* A change of the page's state 600 ms in. If it started the plane's timer again, it would stay about 950 ms more */
  await user.click(within(byId('filters')).getByRole('button', { name: /^תקועים/ }));
  await waitFor(
    () => {
      expect(document.querySelectorAll('.plane')).toHaveLength(0);
    },
    { timeout: 700 },
  );
});
