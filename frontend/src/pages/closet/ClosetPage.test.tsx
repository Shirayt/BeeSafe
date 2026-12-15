import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../test/render.tsx';
import { mockStudentApi, score } from '../../test/student-api.ts';

test('the closet shows the player’s numbers and the next item XP opens', async () => {
  const api = mockStudentApi({ player: { beeChosen: true, streak: 3 }, scores: [score('stranger', 1, 30)] });
  renderApp('/closet');
  expect(await screen.findByRole('heading', { level: 1, name: 'הארון של QueenB' })).toBeInTheDocument();
  expect(document.querySelector('#xpl')).toHaveTextContent('30 XP');
  expect(document.querySelector('#xpl')).toHaveTextContent('3 ימים ברצף');
  expect(document.querySelector('#nextu')).toHaveTextContent('עוד 5 XP עד "סגול"');
  /* Two items open with XP and one with the streak; the page saves that it saw them before the test ends */
  await waitFor(() => {
    expect(api.player.closetSeen).toBe(3);
  });
});

test('wearing an open item saves that slot and shows it at once; the items open now count as seen', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  renderApp('/closet');
  const pink = await screen.findByRole('button', { name: 'ורוד' });
  await user.click(pink);
  expect(pink).toHaveAttribute('aria-pressed', 'true');
  await waitFor(() => {
    expect(api.changes).toContain('PATCH /api/me {"beeLook":{"color":"pink"}}');
  });
  /* Nothing is open yet and the player had seen nothing, so closetSeen does not change */
  expect(api.changes).toEqual(['PATCH /api/me {"beeLook":{"color":"pink"}}']);
});

test('a locked item is not worn: QueenB says what opens it', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  renderApp('/closet');
  await user.click(await screen.findByRole('button', { name: /^אלמוג/ }));
  expect(document.querySelector('#say')).toHaveTextContent('נפתח ב־40 XP. כל שלב שמסיימים מקרב אותך!');
  expect(api.changes).toEqual([]);
});

test('seeing the closet saves how many items are open, for the map’s “new!”', async () => {
  const api = mockStudentApi({
    player: { beeChosen: true, closetSeen: 0 },
    scores: [score('stranger', 1, 30)],
  });
  renderApp('/closet');
  await waitFor(() => {
    expect(api.player.closetSeen).toBe(2);
  });
});

test('the tabs follow the arrow keys in the direction of the text, and show their items', async () => {
  mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  renderApp('/closet');
  const color = await screen.findByRole('tab', { name: /צבע/ });
  expect(color).toHaveAttribute('aria-selected', 'true');
  color.focus();
  /* Right to left: the next tab is on the left */
  await user.keyboard('{ArrowLeft}');
  const eyes = screen.getByRole('tab', { name: /עיניים/ });
  expect(eyes).toHaveAttribute('aria-selected', 'true');
  expect(eyes).toHaveFocus();
  expect(screen.getByRole('tabpanel')).toHaveAccessibleName(/עיניים/);
  await user.keyboard('{End}');
  expect(screen.getByRole('tab', { name: /נעליים/ })).toHaveAttribute('aria-selected', 'true');
});

test('the demo switch opens every item', async () => {
  const api = mockStudentApi({ player: { beeChosen: true } });
  const user = userEvent.setup();
  renderApp('/closet');
  await user.click(await screen.findByRole('button', { name: /לפתוח את כל הפריטים/ }));
  /* Open now: marked special, and no longer saying what opens it */
  expect(await screen.findByRole('button', { name: /^מיוחד\s*אלמוג$/ })).toBeInTheDocument();
  expect(document.querySelector('#toast')).toHaveTextContent('מצב הצגה: כל הפריטים פתוחים');
  await waitFor(() => {
    expect(api.player.closetSeen).toBe(68);
  });
  expect(api.changes[0]).toBe('PATCH /api/me {"allBeeItemsOpen":true}');
});
