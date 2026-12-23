import type { QueenbChatRequest, QueenbChatResponse } from '@beesafe/shared';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { queenb as arabic } from '../../content/ar/queenb.ts';
import { queenb } from '../../content/he/queenb.ts';
import { ARABIC } from '../../i18n/languages.ts';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { phoneCaseOf } from '../../test/phone-cases.ts';
import { mockStudentApi, READY_UNITS } from '../../test/student-api.ts';
import { resetServerChat } from './server-chat.ts';

/* Synthetic test messages only: none of her ready-made answers fits them */
const UNANSWERED = 'שאלת בדיקה סינתטית מספר שבע';
const UNANSWERED_AR = 'سؤال تجريبي اصطناعي رقم سبعة';
const FAKE = 'זו תשובת ניסיון של QueenB.';

beforeEach(() => {
  vi.stubEnv('VITE_QUEENB_CHAT', 'on');
  resetServerChat();
});
afterEach(() => {
  vi.unstubAllEnvs();
  server.events.removeAllListeners();
});

/** The chat endpoint, answering with `answer` and keeping each body it was sent */
function chatEndpoint(
  answer: () => Response = () => HttpResponse.json({ reply: FAKE } satisfies QueenbChatResponse),
) {
  const sent: QueenbChatRequest[] = [];
  server.use(
    http.post('/api/queenb/chat', async ({ request }) => {
      sent.push((await request.json()) as QueenbChatRequest);
      return answer();
    }),
  );
  return sent;
}

async function openChat(path: string, lang?: typeof ARABIC) {
  mockStudentApi({
    player: { beeChosen: true },
    units: READY_UNITS.map((view) =>
      view.unit.id === 'stranger'
        ? { ...view, unit: { ...view.unit, s1: phoneCaseOf('stranger', lang ?? 'he') } }
        : view,
    ),
  });
  renderApp(path, lang ? { lang } : {});
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: lang ? 'التحدّث مع QueenB' : 'לדבר עם QueenB' }));
  const panel = screen.getByRole('dialog', { name: lang ? 'دردشة مع QueenB' : "צ'אט עם QueenB" });
  const field = within(panel).getByRole('textbox', { name: lang ? 'رسالة إلى QueenB' : 'הודעה ל־QueenB' });
  const say = (text: string) => user.type(field, `${text}{Enter}`);
  return { user, panel, field, say };
}

test('a question she has no answer to is sent with the stage, the language and the history, and the reply is shown', async () => {
  const sent = chatEndpoint();
  const { panel, say } = await openChat('/units/stranger/stages/1');
  await say('מה זה התחזות?');
  await within(panel).findByText(queenb.answers[0]?.answer ?? '');
  await say(UNANSWERED);
  expect(await within(panel).findByText(FAKE)).toBeInTheDocument();
  expect(sent).toEqual([
    {
      message: UNANSWERED,
      lang: 'he',
      place: { kind: 'stage', stage: 1, unitId: 'stranger' },
      history: [
        { from: 'me', text: 'מה זה התחזות?' },
        { from: 'queenb', text: queenb.answers[0]?.answer },
      ],
    },
  ]);
});

test('her safety replies and ready-made answers come first and are never sent, nor are they in the history', async () => {
  const sent = chatEndpoint();
  const { panel, say } = await openChat('/');
  await say('אני רוצה למות');
  await within(panel).findByText(queenb.safety.selfHarm.reply, { exact: false });
  await say('הטלפון שלי 050-1234567');
  await within(panel).findByText(queenb.safety.personalInfo.reply);
  await say('מה זה התחזות?');
  await within(panel).findByText(queenb.answers[0]?.answer ?? '');
  expect(sent).toEqual([]);
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ place: { kind: 'map' } });
  const history = JSON.stringify(sent[0]?.history);
  expect(history).not.toContain('למות');
  expect(history).not.toContain('050-1234567');
  expect(history).not.toContain(queenb.safety.selfHarm.reply);
  expect(history).toContain('התחזות');
});

test('a safety reply from the server is shown as hers, with the help lines', async () => {
  chatEndpoint(() =>
    HttpResponse.json({ reply: queenb.safety.danger.reply, safety: 'danger' } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  const reply = await within(panel).findByText(queenb.safety.danger.reply, { exact: false });
  expect(reply).toHaveClass('safe');
  expect(
    within(reply)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).toEqual(['tel:105', 'tel:1201']);
});

test('with the server’s chat off she answers with her line, and does not ask it again in this visit', async () => {
  const sent = chatEndpoint(() =>
    HttpResponse.json({ error: { code: 'chat_disabled', message: 'off' } }, { status: 503 }),
  );
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  expect(await within(panel).findByText(queenb.noAnswer)).toBeInTheDocument();
  await say(`${UNANSWERED} שוב`);
  await waitFor(() => {
    expect(within(panel).getAllByText(queenb.noAnswer)).toHaveLength(2);
  });
  expect(sent).toHaveLength(1);
});

test.each([
  [
    'too many messages',
    () => HttpResponse.json({ error: { code: 'chat_rate_limited', message: 'x' } }, { status: 429 }),
  ],
  [
    'no reply',
    () => HttpResponse.json({ error: { code: 'chat_unavailable', message: 'x' } }, { status: 503 }),
  ],
  ['the server down', () => HttpResponse.error()],
])('%s: she answers with her line', async (_what, answer) => {
  chatEndpoint(answer);
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  expect(await within(panel).findByText(queenb.noAnswer)).toBeInTheDocument();
});

test('while she waits for the server she is typing, and a new message stays in the field until she answers', async () => {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  const sent: QueenbChatRequest[] = [];
  server.use(
    http.post('/api/queenb/chat', async ({ request }) => {
      sent.push((await request.json()) as QueenbChatRequest);
      await gate;
      return HttpResponse.json({ reply: FAKE });
    }),
  );
  const { panel, say, field } = await openChat('/');
  await say(UNANSWERED);
  expect(panel.querySelector('.typing')).not.toBeNull();
  await say('עוד שאלה');
  expect(field).toHaveValue('עוד שאלה');
  release();
  expect(await within(panel).findByText(FAKE)).toBeInTheDocument();
  expect(panel.querySelector('.typing')).toBeNull();
  expect(sent).toHaveLength(1);
});

test('in Arabic the question is sent in Arabic and the Arabic reply is shown; Arabic safety is never sent', async () => {
  const sent = chatEndpoint(() => HttpResponse.json({ reply: 'هذا رد تجريبي من QueenB.' }));
  const { panel, say } = await openChat('/', ARABIC);
  await say('أريد أن أموت');
  await within(panel).findByText(arabic.safety.selfHarm.reply, { exact: false });
  await say(UNANSWERED_AR);
  expect(await within(panel).findByText('هذا رد تجريبي من QueenB.')).toBeInTheDocument();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ message: UNANSWERED_AR, lang: 'ar', history: [] });
});

test('in development a panel says how the last reply was made, with what the server chose to send', async () => {
  chatEndpoint(() =>
    HttpResponse.json({
      reply: FAKE,
      debug: {
        source: 'provider',
        provider: 'fake',
        intent: 'stuck',
        followUp: false,
        context: 'PLACE: map',
        historySent: 0,
        historyReceived: 0,
        tokens: { baseline: 400, sent: 100, savings: 0.75 },
        dropped: 0,
      },
    } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/');
  await say('מה זה התחזות?');
  expect(await within(panel).findByTestId('chat-trace')).toHaveTextContent('dev · local ready-made');
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  const trace = within(panel).getByTestId('chat-trace');
  expect(trace).toHaveTextContent('dev · server provider');
  expect(trace).toHaveTextContent('fake');
  expect(trace).toHaveTextContent('stuck');
  expect(trace).toHaveTextContent('100 sent of 400 · saved 75%');
  expect(trace).toHaveTextContent('PLACE: map');
});

test('the panel gives the tokens the provider counted apart from the estimate', async () => {
  chatEndpoint(() =>
    HttpResponse.json({
      reply: FAKE,
      debug: {
        source: 'provider',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        intent: 'stuck',
        mode: 'game_help',
        addressForm: 'feminine',
        tokens: { baseline: 400, sent: 100, savings: 0.75, instructions: 450 },
        usage: { inputTokens: 312, outputTokens: 41, thinkingTokens: 6, totalTokens: 359 },
      },
    } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  const trace = within(panel).getByTestId('chat-trace');
  expect(trace).toHaveTextContent('gemini · gemini-3.5-flash-lite');
  expect(trace).toHaveTextContent('estimated100 sent of 400 · saved 75% · + 450 instructions = 550');
  expect(trace).toHaveTextContent('modegame_help · address: feminine');
  expect(within(trace).getByTestId('chat-trace-usage')).toHaveTextContent(
    '312 in · 41 out · 6 thinking · 359 total (counted by gemini)',
  );
});

test('the panel gives OpenAI’s cached input tokens with the input', async () => {
  chatEndpoint(() =>
    HttpResponse.json({
      reply: FAKE,
      debug: {
        source: 'provider',
        provider: 'openai',
        model: 'gpt-6-luna',
        usage: {
          inputTokens: 1200,
          cachedInputTokens: 1024,
          outputTokens: 52,
          thinkingTokens: 0,
          totalTokens: 1252,
        },
      },
    } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  const trace = within(panel).getByTestId('chat-trace');
  expect(trace).toHaveTextContent('openai · gpt-6-luna');
  expect(within(trace).getByTestId('chat-trace-usage')).toHaveTextContent(
    '1200 in (1024 cached) · 52 out · 1252 total (counted by openai)',
  );
});

test('without usage from the provider there is no actual line', async () => {
  chatEndpoint(() =>
    HttpResponse.json({
      reply: FAKE,
      debug: { source: 'provider', provider: 'fake', tokens: { baseline: 400, sent: 100, savings: 0.75 } },
    } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  expect(within(panel).queryByTestId('chat-trace-usage')).not.toBeInTheDocument();
});

test('nothing of the chat is saved in the browser', async () => {
  chatEndpoint();
  const { panel, say } = await openChat('/');
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  expect(JSON.stringify(Object.keys(localStorage).map((key) => localStorage.getItem(key)))).not.toContain(
    UNANSWERED,
  );
  expect(sessionStorage.length).toBe(0);
});

test('after the server’s safety reply, the message it answered is not sent again with the next question', async () => {
  let safety = true;
  const sent = chatEndpoint(() =>
    HttpResponse.json(
      safety
        ? ({ reply: queenb.safety.danger.reply, safety: 'danger' } satisfies QueenbChatResponse)
        : ({ reply: FAKE } satisfies QueenbChatResponse),
    ),
  );
  const { panel, say } = await openChat('/');
  await say('מישהי ביקשה ממני תמונות, מה לעשות');
  await within(panel).findByText(queenb.safety.danger.reply, { exact: false });
  safety = false;
  await say(UNANSWERED);
  await within(panel).findByText(FAKE);
  expect(sent[1]?.history).toEqual([]);
});

test.each([
  ['he', 'מישהו לא מפסיק לשלוח לי הודעות', 'לא, התכוונתי לשלב הראשון'],
  ['ar', 'واحد بضل يبعتلي رسائل', 'لا، قصدي المرحلة الأولى'],
] as const)(
  '(%s) a concern: her reply asks back, with no buttons; her question is not sent, the message once more with the answer',
  async (lang, disclosure, answer) => {
    const concern = lang === 'ar' ? 'هل يحدث هذا معكِ فعلًا؟' : 'זה קורה לך באמת?';
    let first = true;
    const sent = chatEndpoint(() => {
      const body: QueenbChatResponse = first ? { reply: concern, safety: 'concern' } : { reply: FAKE };
      first = false;
      return HttpResponse.json(body);
    });
    const { panel, say } = await openChat('/', lang === 'ar' ? ARABIC : undefined);
    await say(disclosure);
    const reply = await within(panel).findByText(concern);
    expect(reply).not.toHaveClass('safe');
    expect(within(reply).queryAllByRole('link')).toHaveLength(0);
    expect(within(panel).getByTestId('chat-trace')).toHaveTextContent('server concern');
    await say(answer);
    await within(panel).findByText(FAKE);
    expect(sent[1]?.history).toEqual([{ from: 'me', text: disclosure }]);
  },
);

test('with the chat on, a disclosure only the shared check finds goes to the server before her ready-made answers and hints', async () => {
  const sent = chatEndpoint(() =>
    HttpResponse.json({ reply: queenb.safety.danger.reply, safety: 'danger' } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/units/stranger/stages/1');
  /* Her own safety words miss it, and "רמז" asks for a hint: the hint may not answer before the safety check */
  await say('מישהו מטריד אותי, תני רמז');
  await within(panel).findByText(queenb.safety.danger.reply, { exact: false });
  expect(sent).toHaveLength(1);
  /* The hint was not used up: the next question for one gets the first */
  await say('רמז');
  expect(
    await within(panel).findByText(phoneCaseOf('stranger', 'he').hints?.[0] ?? queenb.hints[1][0] ?? '-', {
      exact: false,
    }),
  ).toBeInTheDocument();
  expect(sent).toHaveLength(1);
});

test('a direct answer of the server shows in the panel as server direct, with no AI tokens', async () => {
  chatEndpoint(() =>
    HttpResponse.json({
      reply: 'את בשלב 1 מתוך 4.',
      debug: { source: 'direct', intent: 'whichStage', tokens: { baseline: 420, sent: 0, savings: 1 } },
    } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/units/stranger/stages/1');
  await say('באיזה שלב אני?');
  await within(panel).findByText('את בשלב 1 מתוך 4.');
  const trace = within(panel).getByTestId('chat-trace');
  expect(trace).toHaveTextContent('dev · server direct');
  expect(trace).toHaveTextContent('whichStage');
  expect(trace).toHaveTextContent('0 AI tokens (no AI call)');
});

test('in Arabic too: a disclosure with a request for a hint goes to the server, and the hint is not used up', async () => {
  const sent = chatEndpoint(() =>
    HttpResponse.json({ reply: arabic.safety.danger.reply, safety: 'danger' } satisfies QueenbChatResponse),
  );
  const { panel, say } = await openChat('/units/stranger/stages/1', ARABIC);
  await say('في حدا بلاحقني تلميح');
  await within(panel).findByText(arabic.safety.danger.reply, { exact: false });
  expect(sent).toHaveLength(1);
  await say('تلميح');
  expect(
    await within(panel).findByText(phoneCaseOf('stranger', 'ar').hints?.[0] ?? arabic.hints[1][0] ?? '-', {
      exact: false,
    }),
  ).toBeInTheDocument();
  expect(sent).toHaveLength(1);
});

test.each([
  ['the server down', () => HttpResponse.error()],
  [
    'no reply',
    () => HttpResponse.json({ error: { code: 'chat_unavailable', message: 'x' } }, { status: 503 }),
  ],
])('%s: harm to others still gets her red safety reply', async (_what, answer) => {
  chatEndpoint(answer);
  const { panel, say } = await openChat('/');
  await say('אני רוצה לפגוע במישהו אחר');
  expect(await within(panel).findByText(queenb.safety.selfHarm.reply, { exact: false })).toBeInTheDocument();
});

test('with the chat off, harm to others gets her red safety reply and nothing is sent', async () => {
  vi.stubEnv('VITE_QUEENB_CHAT', 'off');
  const sent = chatEndpoint();
  const { panel, say } = await openChat('/');
  await say('بدي أأذي حدا');
  expect(await within(panel).findByText(queenb.safety.selfHarm.reply, { exact: false })).toBeInTheDocument();
  expect(sent).toHaveLength(0);
});
