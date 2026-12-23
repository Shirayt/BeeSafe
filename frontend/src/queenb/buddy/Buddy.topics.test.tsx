// The class's topics from the chat (docs/class-topic-alerts.md): a message about a topic sends the topic's name, and
// never a word of the message; any other message sends nothing
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, test } from 'vitest';
import { renderApp } from '../../test/render.tsx';
import { server } from '../../test/server.ts';
import { mockStudentApi } from '../../test/student-api.ts';

const chat = () => screen.getByRole('dialog', { name: "צ'אט עם QueenB" });

/** The map with the chat open, every request from here on kept with its body */
async function openChat() {
  mockStudentApi({ player: { beeChosen: true } });
  renderApp('/');
  const bee = await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  await waitFor(() => {
    expect(document.querySelector('.node')).not.toBeNull();
  });
  const sent: { method: string; path: string; body: string }[] = [];
  server.events.on('request:start', ({ request }) => {
    void request
      .clone()
      .text()
      .then((body) => sent.push({ method: request.method, path: new URL(request.url).pathname, body }));
  });
  const user = userEvent.setup();
  await user.click(bee);
  const say = (text: string) =>
    user.type(within(chat()).getByRole('textbox', { name: 'הודעה ל־QueenB' }), `${text}{Enter}`);
  return { sent, say };
}

test('a message about bullying sends the topic’s name only, and QueenB still answers it', async () => {
  let received: unknown;
  server.use(
    http.post('/api/me/topics', async ({ request }) => {
      received = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { sent, say } = await openChat();
  const message = 'בכיתה מציקים לי ועשו לי חרם';
  await say(message);
  await waitFor(() => {
    expect(received).toEqual({ topics: ['bullying'] });
  });
  expect(sent.map(({ method, path }) => `${method} ${path}`)).toEqual(['POST /api/me/topics']);
  for (const word of message.split(' ')) expect(sent[0]?.body).not.toContain(word);
  /* Her reply does not wait for it: the message is in the chat, and so is an answer */
  expect(await within(chat()).findAllByText(message)).not.toHaveLength(0);
  server.events.removeAllListeners();
});

test('a message with no topic, or a question about one, sends nothing', async () => {
  const { sent, say } = await openChat();
  await say('תני לי רמז');
  await say('מה זה חרם?');
  await say('בריונות זה דבר רע');
  /* Long enough for a request to have started */
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(sent).toEqual([]);
  server.events.removeAllListeners();
});

test('when the mark cannot be sent, the child sees nothing of it', async () => {
  server.use(http.post('/api/me/topics', () => HttpResponse.error()));
  const { say } = await openChat();
  await say('מציקים לי בקבוצה');
  expect(await within(chat()).findAllByText('מציקים לי בקבוצה')).not.toHaveLength(0);
  expect(screen.queryByRole('alert')).toBeNull();
  server.events.removeAllListeners();
});
