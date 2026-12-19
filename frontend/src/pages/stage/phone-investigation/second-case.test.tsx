// The acceptance check of the template: a second investigation, "The missing package", made only of JSON
// (backend/content/<language>/phone-cases/missing-package.json), played from the brief to the end through the real stage 1 page. The page, the
// screens and the board are the ones Noa's case uses; the only thing that differs is the unit, and so the case the server
// sends with it (the unit "missing-package").
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';
import { renderApp } from '../../../test/render.tsx';
import { mockStudentApi } from '../../../test/student-api.ts';

type User = ReturnType<typeof userEvent.setup>;

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const xp = () => document.querySelector('#xp')?.textContent;
const cards = () => [...document.querySelectorAll<HTMLElement>('#cards .evidence')];
const card = (text: string) => {
  const found = cards().find((each) => each.querySelector('p')?.textContent.includes(text));
  if (!found) throw new Error(`No card ${text}`);
  return found;
};

/** An app on the home screen, and a screen inside an app, as the phone's own buttons say them */
const app = (name: string) => {
  const [first] = screen.getAllByRole('button', { name: new RegExp(`^${name}`) });
  if (!first) throw new Error(`No app ${name}`);
  return first;
};
const goTo = (where: string, arg: string) => {
  const found = document.querySelector(`#view [data-go="${where}"][data-arg="${arg}"]`);
  if (!(found instanceof HTMLElement)) throw new Error(`No way to ${where} ${arg}`);
  return found;
};

/** Puts an item on the board: its ＋ in the screen where the phone shows it */
async function collect(user: User, id: string) {
  const add = document.querySelector(`#view [data-collect="${id}"]`);
  if (!(add instanceof HTMLElement)) throw new Error(`${id} cannot be collected here`);
  await user.click(add);
}
const home = (user: User) => user.click(button('מסך הבית'));

/** Each clue of the five links: where it is, and how the phone gets there */
const WHERE = {
  'delivery-mail': async (user: User) => {
    await user.click(app('דואר'));
    await user.click(goTo('mail', 'delivery-mail'));
  },
  'order-shot': async (user: User) => {
    await user.click(app('גלריה'));
    await user.click(goTo('gallery', 'order-shot'));
  },
  'pay-request': async (user: User) => {
    await user.click(app('הודעות'));
    await user.click(goTo('msgs', 'delivery'));
  },
  'official-page': async (user: User) => {
    await user.click(app('דפדפן'));
  },
  'urgent-msg': async (user: User) => {
    await user.click(app('הודעות'));
    await user.click(goTo('msgs', 'delivery'));
  },
  'arrived-mail': async (user: User) => {
    await user.click(app('דואר'));
    await user.click(goTo('mail', 'arrived-mail'));
  },
  'fee-mail': async (user: User) => {
    await user.click(app('דואר'));
    await user.click(goTo('mail', 'fee-mail'));
  },
  'support-page': async (user: User) => {
    await user.click(app('דפדפן'));
  },
  'pressure-note': async (user: User) => {
    await user.click(app('פתקים'));
    await user.click(goTo('notes', 'default-notebook'));
  },
  'ask-parent': async (user: User) => {
    await user.click(app('הודעות'));
    await user.click(goTo('msgs', 'mom'));
  },
} as const;

async function collectItem(user: User, id: keyof typeof WHERE) {
  await WHERE[id](user);
  await collect(user, id);
  await home(user);
}

/** Two cards linked, with the explanation that is the answer: the text of one of the connection's four */
async function link(user: User, first: string, second: string, answer: string) {
  await user.click(within(card(first)).getByRole('button', { name: 'קישור' }));
  await user.click(within(card(second)).getByRole('button', { name: 'קישור' }));
  await user.click(screen.getByRole('radio', { name: answer }));
  await user.click(button('בדיקת הקשר'));
}

let api: ReturnType<typeof mockStudentApi>;
beforeEach(async () => {
  api = mockStudentApi({ player: { beeChosen: true } });
  renderApp('/units/missing-package/stages/1');
  await screen.findByRole('button', { name: 'בואו נתחיל בחקירה!' });
});

test('the brief is the new case’s, and the phone is the same phone: twelve apps, the dock, empty apps open empty', async () => {
  const user = userEvent.setup();
  /* The unit's own title is in the stage's header, and the case's in its brief */
  expect(screen.getAllByText('החבילה שנעלמה').length).toBeGreaterThanOrEqual(2);
  expect(screen.getByText(/^רותם הזמינה נעליים באינטרנט/)).toBeInTheDocument();
  await user.click(button('בואו נתחיל בחקירה!'));

  expect(document.querySelectorAll('#view .home .apps .app')).toHaveLength(12);
  expect(
    [...document.querySelectorAll('#view .home .dock .app')].map((each) => each.getAttribute('data-go')),
  ).toEqual(['msgs', 'gallery', 'web', 'settings']);
  /* A case with no Instagram opens the app without it, in the app's name from the defaults */
  await user.click(app('אינסטגרם'));
  expect(document.querySelector('#view .app-bar')).toHaveTextContent('אינסטגרם');
  expect(document.querySelectorAll('#view [data-item]')).toHaveLength(0);
});

test('the image search of a case with nothing to check still opens, with its title and a line saying so, never blank', async () => {
  const user = userEvent.setup();
  await user.click(button('בואו נתחיל בחקירה!'));
  await user.click(app('חיפוש תמונה'));
  expect(document.querySelector('#view .app-bar')).toHaveTextContent('חיפוש תמונה');
  expect(document.querySelector('#view .search')).toHaveTextContent('אין עדיין תמונות לבדיקה בטלפון הזה');
  expect(document.querySelectorAll('#view [data-item]')).toHaveLength(0);
});

test('every clue of the five links is collectible where the phone shows it, once, and the board saves them by id', async () => {
  const user = userEvent.setup();
  await user.click(button('בואו נתחיל בחקירה!'));
  for (const id of Object.keys(WHERE) as (keyof typeof WHERE)[]) await collectItem(user, id);
  expect(cards()).toHaveLength(10);
  await waitFor(() => {
    const saved = api.changes
      .filter((change) => change.startsWith('PUT /api/me/units/missing-package/state/case '))
      .at(-1);
    const value = JSON.parse(saved?.slice(saved.indexOf(' {')) ?? '{}') as { value: { cards: string[] } };
    expect(value.value.cards).toEqual(Object.keys(WHERE));
  });
});

test('items that are not clues cannot be collected: the order mail, the photos, the calendar, the other chat', async () => {
  const user = userEvent.setup();
  await user.click(button('בואו נתחיל בחקירה!'));
  await user.click(app('דואר'));
  await user.click(goTo('mail', 'order-mail'));
  expect(document.querySelector('#view [data-collect]')).toBeNull();
  await home(user);
  await user.click(app('גלריה'));
  await user.click(goTo('gallery', 'cat-photo'));
  expect(document.querySelector('#view [data-collect]')).toBeNull();
  await home(user);
  await user.click(app('הודעות'));
  await user.click(goTo('msgs', 'yuval'));
  expect(document.querySelector('#view [data-collect]')).toBeNull();
});

test('QueenB asks the connection’s own question', async () => {
  const user = userEvent.setup();
  await user.click(button('בואו נתחיל בחקירה!'));
  await collectItem(user, 'delivery-mail');
  await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  await user.click(button('רמז'));
  expect(
    await screen.findByText('האם מספר ההזמנה במייל זהה לזה שבצילום המסך?', { selector: '.bd-say' }),
  ).toBeInTheDocument();
});

test('a connection with no question of its own gets the general hint of the game, in the case’s language', async () => {
  const user = userEvent.setup();
  await user.click(button('בואו נתחיל בחקירה!'));
  await collectItem(user, 'pay-request');
  await screen.findByRole('button', { name: 'לדבר עם QueenB' });
  await user.click(button('רמז'));
  expect(
    await screen.findByText('יש עוד פריט בטלפון שיכול להתחבר למה שאספת. נסו למצוא אותו.', {
      selector: '.bd-say',
    }),
  ).toBeInTheDocument();
});

test('three right links solve it: a wrong explanation is refused, XP is 30 a link and 50 for the case, and the ending is the case’s', async () => {
  const user = userEvent.setup();
  await user.click(button('בואו נתחיל בחקירה!'));
  for (const id of [
    'delivery-mail',
    'order-shot',
    'urgent-msg',
    'arrived-mail',
    'pressure-note',
    'ask-parent',
  ] as const)
    await collectItem(user, id);

  /* A wrong explanation first */
  await user.click(within(card('החבילה שלך ממתינה')).getByRole('button', { name: 'קישור' }));
  await user.click(within(card('אישור הזמנה')).getByRole('button', { name: 'קישור' }));
  await user.click(screen.getByRole('radio', { name: /^המספרים שונים כי המייל נשלח לפני/ }));
  await user.click(button('בדיקת הקשר'));
  expect(screen.getByText('שגיאה: ההסבר אינו נכון. נסי שוב.')).toBeInTheDocument();
  expect(xp()).toBe('0 XP');

  await user.click(screen.getByRole('radio', { name: /^מספר ההזמנה במייל \(5530-8841\)/ }));
  await user.click(button('בדיקת הקשר'));
  expect(xp()).toBe('30 XP');

  await link(
    user,
    'דחוף! היום האחרון',
    'החבילה נמסרה',
    'החבילה כבר נמסרה אתמול, אז אין מה לשלם עליה בדחיפות. הלחץ בהודעה נועד לגרום לנו למהר.',
  );
  expect(xp()).toBe('60 XP');
  await link(
    user,
    'ההודעות האלה גורמות לי',
    'אמא, קיבלתי הודעה',
    'רותם מזהה שההודעות לוחצות עליה ופונה לאמא שלה לעזרה, וזו בדיוק הדרך הנכונה לפעול.',
  );

  expect(screen.getByRole('heading', { level: 2, name: 'התיק פוענח: זו הייתה הונאה!' })).toBeInTheDocument();
  expect(screen.getByText(/^הודעה שלוחצת עלינו לשלם מהר/)).toBeInTheDocument();
  expect(document.querySelector('#xpEnd')).toHaveTextContent('140 XP');
  await waitFor(() => {
    expect(api.changes).toContain('PUT /api/me/scores/missing-package/1 {"xp":140}');
  });
});
