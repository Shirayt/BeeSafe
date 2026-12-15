/**
 * Stage 1 for a unit in the template, as legacy/js/pages/stage-1-generic.js built it from the unit: the clues
 * from its s1, hidden among ordinary messages from its s2, in three apps of the phone.
 */
import { LIMITS, type SCREENS, type Unit } from '@beesafe/shared';

export type App = (typeof SCREENS)[number];

/** The apps on the home screen, in order */
export const APPS: readonly App[] = ['chat', 'group', 'alerts'];

export interface Clue {
  /** `c0`, `c1`…, in the unit's order */
  key: string;
  app: App;
  /** Its name, on the board */
  title: string;
  /** Why it is a clue, on the board */
  why: string;
  /** What the phone shows */
  text: string;
}

/** A message that is not a clue; tapping it says why it is fine */
export interface OrdinaryMessage {
  key: string;
  text: string;
  why: string;
}

export type PhoneMessage = ({ kind: 'clue' } & Clue) | ({ kind: 'ordinary' } & OrdinaryMessage);

/** One link of the pattern at the end: its step and, under it, the clue */
export type ChainLink = readonly [title: string, under: string];

export interface PhoneCase {
  clues: readonly Clue[];
  /** The messages of each app, with their times */
  messages: Record<App, readonly (PhoneMessage & { time: string })[]>;
  chain: readonly ChainLink[];
}

/* A clue without a screen: the first two in the chat, two in the group and two in the alerts */
const BY_ORDER: readonly App[] = ['chat', 'chat', 'group', 'group', 'alerts', 'alerts'];
const TIMES = ['18:02', '18:40', '19:15', '20:31', '21:05', '21:47'];
/* At most this many ordinary messages in an app, one before each of its first clues */
const ORDINARY_PER_APP = 2;
/* The pattern at the end shows the first clues */
const CHAIN_LENGTH = 4;

export function phoneCase(unit: Pick<Unit, 's1' | 's2'>): PhoneCase {
  const used = unit.s1.clues.slice(0, LIMITS.clues[1]);
  const clues = used.map((clue, i): Clue => ({
    key: `c${String(i)}`,
    app: clue.screen ?? BY_ORDER[i] ?? 'alerts',
    title: clue.title,
    why: clue.why,
    text: clue.text,
  }));
  /* The safe messages of stage 2, dealt to the apps in turn */
  const safe = unit.s2.messages.filter((message) => !message.flag);
  const messagesOf = (app: App) => {
    const appIndex = APPS.indexOf(app);
    const ordinary = safe.filter((_, i) => i % APPS.length === appIndex).slice(0, ORDINARY_PER_APP);
    const list = clues
      .filter((clue) => clue.app === app)
      .flatMap((clue, i): PhoneMessage[] => {
        const before = ordinary[i];
        const key = `g${String(appIndex)}_${String(i)}`;
        return [
          ...(before ? [{ kind: 'ordinary', key, text: before.text, why: before.why } as const] : []),
          { kind: 'clue', ...clue },
        ];
      });
    return list.map((message, j) => ({ ...message, time: TIMES[j % TIMES.length] ?? '' }));
  };
  const messages = { chat: messagesOf('chat'), group: messagesOf('group'), alerts: messagesOf('alerts') };
  const chain = used
    .slice(0, CHAIN_LENGTH)
    .map((clue): ChainLink => (clue.step ? [clue.step, clue.title] : [clue.title, '']));
  return { clues, messages, chain };
}
