/**
 * Cases that are not Noa's, for the tests of everything that must run any case: a case of the least a v5 case is, and a
 * case of another story with parts hers has none of. Both are valid; a test checks that.
 */
import type { PhoneCase } from '@beesafe/shared';
import type { PhoneViewDefaults } from './build-phone-view.ts';
import { PHONE_VIEW_DEFAULTS } from './defaults.ts';

export const DEFAULTS: PhoneViewDefaults = {
  /* The phone and the ordinary content are Hebrew; what the tests read is the case's own English and these names */
  ...PHONE_VIEW_DEFAULTS.he,
  appNames: {
    messages: 'Messages',
    instagram: 'Instagram',
    pixo: 'Pixo',
    gallery: 'Gallery',
    notes: 'Notes',
    mail: 'Mail',
    calls: 'Calls',
    browser: 'Browser',
    'image-search': 'Image search',
    'screen-time': 'Screen time',
    calendar: 'Calendar',
    settings: 'Settings',
  },
  otherPair: 'Keep looking on the phone.',
  noPair: 'Link two items.',
  endTitle: 'Case closed',
};

export const WRONG: [string, string, string] = ['Wrong one', 'Wrong two', 'Wrong three'];

/** The least a case can be: two clues, one link, a lesson. No phone, no chats, no profile, nothing else */
export const SMALLEST: PhoneCase = {
  brief: { title: 'A small case', from: 'QueenB', text: 'Find the link.' },
  items: [
    { id: 'search-1', app: 'browser', type: 'search', text: 'cheap sneakers', clue: true },
    { id: 'note-1', app: 'notes', type: 'note', text: 'Paid 50 to a stranger', clue: true },
    { id: 'search-2', app: 'browser', type: 'search', text: 'is this shop real', clue: true },
    { id: 'note-2', app: 'notes', type: 'note', text: 'No reply for a week', clue: true },
    { id: 'search-3', app: 'browser', type: 'search', text: 'get my money back', clue: true },
  ],
  connections: [
    { id: 'link-1', a: 'search-1', b: 'note-1', answer: 'She paid a shop she found by search', wrong: WRONG },
    { id: 'link-2', a: 'note-1', b: 'search-2', answer: 'She doubted it only after paying', wrong: WRONG },
    { id: 'link-3', a: 'search-2', b: 'note-2', answer: 'The shop went quiet', wrong: WRONG },
    { id: 'link-4', a: 'note-2', b: 'search-3', answer: 'She asked how to undo it', wrong: WRONG },
  ],
  lesson: 'Check a shop before you pay.',
};

/** A different story with the parts Noa's has none of: pages the browser showed, a screenshot, no Instagram or Pixo */
export const SHOP: PhoneCase = {
  brief: {
    tag: 'Case 2',
    title: 'The shop',
    from: 'QueenB',
    text: 'Ron bought sneakers.\nFind how.',
    steps: ['Look'],
  },
  phone: { clock: '16:20', today: '2026-05-04' },
  threads: [{ id: 'seller', name: 'Dana', kind: 'private' }],
  notebooks: [{ id: 'list', name: 'Lists' }],
  items: [
    {
      id: 'ask',
      app: 'messages',
      type: 'message',
      threadId: 'seller',
      text: 'Is it still there?',
      mine: true,
    },
    {
      id: 'price',
      app: 'messages',
      type: 'message',
      threadId: 'seller',
      text: 'Pay me first',
      from: 'Dana',
      clue: true,
    },
    {
      id: 'page',
      app: 'browser',
      type: 'result',
      text: 'Sneakers, 90% off',
      from: 'shoes-4u.example',
      picture: 'sunset',
      clue: true,
    },
    { id: 'shot', app: 'gallery', type: 'screenshot', picture: 'stars', text: 'Receipt', clue: true },
    {
      id: 'mail-1',
      app: 'mail',
      type: 'email',
      from: 'shop@example',
      subject: 'Order',
      text: 'Paid',
      clue: true,
    },
    { id: 'meet', app: 'calendar', type: 'event', text: 'Pick up', isoDate: '2026-05-06' },
    { id: 'list-1', app: 'notes', type: 'note', text: 'Sneakers 150', notebookId: 'list' },
  ],
  connections: [
    {
      id: 'l1',
      a: 'price',
      b: 'page',
      answer: 'The page is fake',
      wrong: WRONG,
      question: 'Where is the page from?',
    },
    {
      id: 'l2',
      a: 'shot',
      b: 'price',
      answer: 'She paid first',
      wrong: WRONG,
      question: 'What did she send?',
    },
    { id: 'l3', a: 'page', b: 'mail-1', answer: 'The mail came from the fake page', wrong: WRONG },
    { id: 'l4', a: 'mail-1', b: 'shot', answer: 'The receipt matches the mail', wrong: WRONG },
  ],
  lesson: 'First line.\nSecond line.',
};
