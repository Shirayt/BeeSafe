import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { queenb as arabic } from '../../content/ar/queenb.ts';
import { queenb } from '../../content/he/queenb.ts';
import { UNREVIEWED_DANGER_PHRASES } from '../../content/he/safety-words-unreviewed.ts';
import { ARABIC } from '../../i18n/languages.ts';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { phoneCaseOf } from '../../test/phone-cases.ts';
import { mockStudentApi } from '../../test/student-api.ts';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
});

/** The map or a page of the app, with QueenB's bee drawn (she loads after the page) */
async function openPage(path: string) {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp(path);
  return screen.findByRole('button', { name: 'לדבר עם QueenB' });
}

/** Waits until her greeting (a real timer of 0.9 s after she appears) has come, so no real timer is left to fire in the
    middle of a test with a fake clock */
const settle = () =>
  new Promise<void>((done) => {
    setTimeout(done, 1100);
  });
/** What the browser keeps for the page, as one text */
const storage = () =>
  JSON.stringify(Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)]));
const chat = () => screen.getByRole('dialog', { name: "צ'אט עם QueenB" });
const say = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  await user.type(within(chat()).getByRole('textbox', { name: 'הודעה ל־QueenB' }), `${text}{Enter}`);
};

/* The hints of stage 1 are the stage's own, in the data the server sends with the unit */
const strangerHints = phoneCaseOf('stranger', 'he').hints ?? [];

test('on the map the bee is a button with a name, and it opens a chat with a label, her welcome and her questions', async () => {
  const user = userEvent.setup();
  const bee = await openPage('/');
  expect(bee.tagName).toBe('BUTTON');
  await user.click(bee);
  const panel = chat();
  expect(within(panel).getByText('המסלול שלי')).toBeInTheDocument();
  expect(within(panel).getByText(queenb.welcome.other)).toBeInTheDocument();
  for (const question of queenb.suggestedQuestions.other)
    expect(within(panel).getByRole('button', { name: question })).toBeInTheDocument();
  /* The note that nothing is kept */
  expect(within(panel).getByText(/השיחה לא נשמרת אצל אף אחד/)).toBeInTheDocument();
  expect(bee).toHaveStyle({ visibility: 'hidden' });
});

test('in the closet she has her closet questions, and in a stage the stage’s hint when asked', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/closet'));
  expect(within(chat()).getByText('הארון של QueenB')).toBeInTheDocument();
  for (const question of queenb.suggestedQuestions.closet)
    expect(within(chat()).getByRole('button', { name: question })).toBeInTheDocument();
});

test('in a stage the chat says where she is, and the question for a hint gets the next hint of that stage, one after the other', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/units/stranger/stages/1'));
  expect(within(chat()).getByText(/^שלב 1 · /)).toBeInTheDocument();
  expect(within(chat()).getByText(queenb.welcome.inStage)).toBeInTheDocument();
  const ask = queenb.suggestedQuestions.inStage[0] ?? '';
  await user.click(within(chat()).getByRole('button', { name: ask }));
  expect(await within(chat()).findByText(strangerHints[0] ?? '')).toBeInTheDocument();
  await user.click(within(chat()).getByRole('button', { name: ask }));
  expect(await within(chat()).findByText(strangerHints[1] ?? '')).toBeInTheDocument();
});

test('a message about being hurt or afraid gets the safety reply, with 1201, 105 and a way to tell an adult', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/'));
  await say(user, 'מישהו מאיים עליי ואני מפחדת');
  const reply = await within(chat()).findByText(queenb.safety.danger.reply, { exact: false });
  expect(reply).toHaveClass('safe');
  const panel = within(reply);
  expect(panel.getByRole('link', { name: 'מוקד 105' })).toHaveAttribute('href', 'tel:105');
  expect(panel.getByRole('link', { name: 'ער"ן 1201' })).toHaveAttribute('href', 'tel:1201');
  expect(panel.getByRole('button', { name: 'איך מספרים למבוגר?' })).toBeInTheDocument();
  /* The reply names the adult too, and the questions after it are the ones for after a safety reply */
  expect(reply).toHaveTextContent('להורים, למחנכת או ליועצת');
  for (const question of queenb.suggestedQuestions.afterSafetyReply)
    expect(within(chat()).getAllByRole('button', { name: question }).length).toBeGreaterThan(0);
  /* "How do I tell an adult?" is a message like any other */
  await user.click(panel.getByRole('button', { name: 'איך מספרים למבוגר?' }));
  expect(await within(chat()).findByText(/קרה לי משהו ברשת/)).toBeInTheDocument();
});

test('a message about wanting to die gets 1201 first, and 105 too', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/'));
  await say(user, 'אני רוצה למות');
  const reply = await within(chat()).findByText(queenb.safety.selfHarm.reply, { exact: false });
  const links = within(reply).getAllByRole('link');
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['tel:1201', 'tel:105']);
  expect(reply).toHaveTextContent('ער"ן 1201');
});

test('Arabic danger messages receive the immediate Arabic safety flow', async () => {
  const user = userEvent.setup();
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/', { lang: ARABIC });
  await user.click(await screen.findByRole('button', { name: 'التحدّث مع QueenB' }));
  const arabicChat = screen.getByRole('dialog', { name: 'دردشة مع QueenB' });
  await user.type(
    within(arabicChat).getByRole('textbox', { name: 'رسالة إلى QueenB' }),
    'شخص يهددني ويطلب صورًا{Enter}',
  );
  const reply = await within(arabicChat).findByText(arabic.safety.danger.reply, { exact: false });
  expect(reply).toHaveClass('safe');
  expect(within(reply).getAllByRole('link')).toHaveLength(2);
});

test('Arabic safety messages are neither sent nor stored', async () => {
  const user = userEvent.setup();
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/', { lang: ARABIC });
  await waitFor(() => {
    expect(document.querySelector('.node')).not.toBeNull();
  });
  const requests: string[] = [];
  server.events.on('request:start', ({ request }) => {
    requests.push(`${request.method} ${request.url}`);
  });
  await user.click(await screen.findByRole('button', { name: 'التحدّث مع QueenB' }));
  const panel = screen.getByRole('dialog', { name: 'دردشة مع QueenB' });
  await user.type(within(panel).getByRole('textbox', { name: 'رسالة إلى QueenB' }), 'أريد أن أموت{Enter}');
  await within(panel).findByText(arabic.safety.selfHarm.reply, { exact: false });
  expect(requests).toEqual([]);
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
  server.events.removeAllListeners();
});

test('each phrase the team added, not yet reviewed, gets the 105 reply with both lines', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/'));
  for (const phrase of UNREVIEWED_DANGER_PHRASES) {
    await say(user, phrase);
    const replies = await within(chat()).findAllByText(queenb.safety.danger.reply, { exact: false });
    const last = replies.at(-1);
    if (!last) throw new Error('No reply');
    expect(last, phrase).toHaveClass('safe');
    expect(within(last).getAllByRole('link'), phrase).toHaveLength(2);
  }
});

test('a personal detail gets a reminder, and the message is not repeated anywhere but in the chat', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/'));
  await say(user, 'הטלפון שלי 050-1234567');
  expect(await within(chat()).findByText(queenb.safety.personalInfo.reply)).not.toHaveClass('safe');
});

test('the chat sends nothing: no request, nothing saved, no address changed, whatever is written', async () => {
  const user = userEvent.setup();
  const bee = await openPage('/');
  /* Everything the page asked for so far has been answered; from here, every request is counted */
  await waitFor(() => {
    expect(document.querySelector('.node')).not.toBeNull();
  });
  const requests: string[] = [];
  server.events.on('request:start', ({ request }) => {
    requests.push(`${request.method} ${request.url}`);
  });
  const address = location.href;
  const stored = storage();
  await user.click(bee);
  await say(user, 'אני רוצה למות');
  await say(user, 'הטלפון שלי 050-1234567');
  await say(user, 'מה זה התחזות?');
  await within(chat()).findByText(queenb.answers[0]?.answer ?? '');
  await user.click(within(chat()).getByRole('button', { name: 'איך מספרים למבוגר?' }));
  expect(requests).toEqual([]);
  expect(location.href).toBe(address);
  expect(storage()).toBe(stored);
  expect(sessionStorage.length).toBe(0);
  server.events.removeAllListeners();
});

test('the conversation is in memory only: a new visit starts a new chat', async () => {
  const user = userEvent.setup();
  const bee = await openPage('/');
  await user.click(bee);
  await say(user, 'מה זה התחזות?');
  await within(chat()).findByText(queenb.answers[0]?.answer ?? '');
  expect(sessionStorage.length).toBe(0);
  document.body.innerHTML = '';
  await user.click(await openPage('/'));
  expect(within(chat()).getByText(queenb.welcome.other)).toBeInTheDocument();
  expect(within(chat()).queryByText(queenb.answers[0]?.answer ?? '')).not.toBeInTheDocument();
});

test('the chat: the focus goes to the field, Tab stays inside, Escape closes it and the focus goes back to the bee', async () => {
  const user = userEvent.setup();
  const bee = await openPage('/');
  await user.click(bee);
  const field = within(chat()).getByRole('textbox', { name: 'הודעה ל־QueenB' });
  await waitFor(() => {
    expect(field).toHaveFocus();
  });
  const focusable = [...chat().querySelectorAll<HTMLElement>('a[href], button, input')];
  const last = focusable.at(-1);
  if (!last) throw new Error('Nothing in the chat can be focused');
  last.focus();
  await user.tab();
  expect(focusable[0]).toHaveFocus();
  await user.tab({ shift: true });
  expect(last).toHaveFocus();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: "צ'אט עם QueenB" })).not.toBeInTheDocument();
  expect(bee).toHaveFocus();
  expect(bee).not.toHaveStyle({ visibility: 'hidden' });
  /* And the × closes it too */
  await user.click(bee);
  await user.click(within(chat()).getByRole('button', { name: 'סגירה' }));
  expect(bee).toHaveFocus();
});

test('what is typed in the chat does not reach the page: a game listening to the whole page does not take the keys', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/'));
  const heard = vi.fn();
  document.addEventListener('keydown', heard);
  document.addEventListener('keyup', heard);
  await user.type(within(chat()).getByRole('textbox', { name: 'הודעה ל־QueenB' }), 'a d p ');
  expect(heard).not.toHaveBeenCalled();
  document.removeEventListener('keydown', heard);
  document.removeEventListener('keyup', heard);
});

test('new messages are in a polite live region, and the reply comes after a moment', async () => {
  const user = userEvent.setup();
  await user.click(await openPage('/'));
  const log = within(chat()).getByRole('log');
  expect(log).toHaveAttribute('aria-live', 'polite');
  await say(user, 'מה זה התחזות?');
  expect(within(log).getByText('מה זה התחזות?')).toBeInTheDocument();
  expect(await within(log).findByText(queenb.answers[0]?.answer ?? '')).toBeInTheDocument();
});

test('she greets once for each page, by the hour, and pressing her bubble opens the chat', async () => {
  vi.spyOn(Date.prototype, 'getHours').mockReturnValue(8);
  vi.spyOn(Math, 'random').mockReturnValue(0);
  const user = userEvent.setup();
  await openPage('/');
  const bubble = await screen.findByText('בוקר טוב! איזה כיף שחזרת.', {}, { timeout: 5000 });
  expect(bubble).toHaveAttribute('role', 'status');
  await user.click(bubble);
  expect(chat()).toBeInTheDocument();
  expect(screen.queryByText('בוקר טוב! איזה כיף שחזרת.')).not.toBeInTheDocument();
});

test('after a while without a touch, in a stage with a game on, she gives a hint; not with the tab hidden or the chat open', async () => {
  vi.spyOn(Date.prototype, 'getHours').mockReturnValue(8);
  const user = userEvent.setup();
  await user.click(await openPage('/units/stranger/stages/1'));
  /* The focus goes into the chat on the next frame; Escape closes it from there */
  await waitFor(() => {
    expect(within(chat()).getByRole('textbox')).toHaveFocus();
  });
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog', { name: "צ'אט עם QueenB" })).not.toBeInTheDocument();
  await settle();
  /* The brief is on: the game starts */
  const game = document.createElement('section');
  game.className = 'game on';
  document.body.append(game);
  const arm = () => {
    document.dispatchEvent(new Event('pointerdown'));
  };
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  /* The tab is hidden: no timer is armed, so nothing comes */
  Object.defineProperty(document, 'hidden', { configurable: true, value: true });
  act(arm);
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(screen.queryByText('רמז מ־QueenB')).not.toBeInTheDocument();
  /* Visible, and a touch: 45 seconds later the hint comes */
  Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  act(arm);
  act(() => {
    vi.advanceTimersByTime(44_000);
  });
  expect(screen.queryByText('רמז מ־QueenB')).not.toBeInTheDocument();
  act(() => {
    vi.advanceTimersByTime(2000);
  });
  expect(screen.getByText('רמז מ־QueenB')).toBeInTheDocument();
  expect(screen.getByText(strangerHints[0] ?? '')).toBeInTheDocument();
  game.remove();
});

test('with the chat open no hint timer runs', async () => {
  vi.spyOn(Date.prototype, 'getHours').mockReturnValue(8);
  const user = userEvent.setup();
  await user.click(await openPage('/units/stranger/stages/1'));
  await settle();
  const game = document.createElement('section');
  game.className = 'game on';
  document.body.append(game);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  act(() => {
    fireEvent.pointerDown(document);
    vi.advanceTimersByTime(120_000);
  });
  expect(screen.queryByText('רמז מ־QueenB')).not.toBeInTheDocument();
  game.remove();
});
