/* The input of the time machine (game 3): the messages that reach QueenB's phone over a week, and the
   warning signs hidden among them. Field names are short, as in the current js/content/he/stage-3.js. */
import type { Problems } from '../game.ts';

export type Screen = 'dm' | 'group' | 'notify';

export interface Message {
  /* What it says */
  t: string;
  /* Who sent it (group and notifications) and from which app (notifications) */
  from?: string;
  app?: string;
  /* A warning sign: a fixed English id, its name, why it is a sign, and what QueenB answers in the new past */
  f?: string;
  label?: string;
  why?: string;
  me?: string;
  /* A message that sounds suspicious but is fine (d: 1), and why */
  d?: 1;
  dwhy?: string;
}

export interface WarningSign extends Message {
  f: string;
  label: string;
  why: string;
  me: string;
}

export interface Level {
  type: Screen;
  title: string;
  name: string;
  sub: string;
  /* 1 is Sunday */
  day: number;
  /* Minutes from the start of the day */
  min: number;
  /* How long each message stays on the screen, in ms */
  dwell: number;
  msgs: Message[];
}

export interface TimeMachineInput {
  brief: { title: string; text: string };
  /* The sentence to remember, on the summary */
  end: { key: string };
  openingAlerts: string[];
  plea: string;
  thanks: string;
  whySendBack: { title: string; text: string };
  afterReplay: string;
  tour: { title: string; text: string }[];
  /* The language the microphone listens in (BCP 47), and the words that stop the time */
  speechLang: string;
  stopWords: string[];
  /* Three screens, in order: a private chat, a group, notifications */
  levels: Level[];
}

export const isSign = (m: Message): m is WarningSign => Boolean(m.f && m.label && m.why && m.me);

const SCREENS: Screen[] = ['dm', 'group', 'notify'];
const text = (v: unknown) => typeof v === 'string' && v.trim() !== '';

export function timeMachineProblems(value: unknown): Problems {
  const input = value as Partial<TimeMachineInput> | null;
  if (!input || typeof input !== 'object') return ['input is not an object'];
  const problems: Problems = [];
  const need = (ok: boolean, what: string) => ok || problems.push(what);

  need(text(input.brief?.title) && text(input.brief?.text), 'brief needs title and text');
  need(text(input.end?.key), 'end.key is missing');
  for (const key of ['plea', 'thanks', 'afterReplay', 'speechLang'] as const)
    need(text(input[key]), `${key} is missing`);
  need(text(input.whySendBack?.title) && text(input.whySendBack?.text), 'whySendBack needs title and text');
  need(Array.isArray(input.openingAlerts) && input.openingAlerts.every(text), 'openingAlerts must be texts');
  need(Array.isArray(input.stopWords) && input.stopWords.length > 0, 'stopWords must not be empty');
  need(
    Array.isArray(input.tour) &&
      input.tour.length > 0 &&
      input.tour.every((s) => text(s.title) && text(s.text)),
    'tour needs steps with title and text',
  );

  if (!Array.isArray(input.levels) || input.levels.length !== SCREENS.length) {
    problems.push(`levels must be ${SCREENS.length} screens`);
    return problems;
  }
  const signIds = new Set<string>();
  input.levels.forEach((level, i) => {
    const at = `levels[${i}]`;
    need(level.type === SCREENS[i], `${at}.type must be ${SCREENS[i]}`);
    need(text(level.name) && text(level.title), `${at} needs name and title`);
    need(Number.isInteger(level.day) && level.day >= 1, `${at}.day must be 1 or more`);
    need(Number.isInteger(level.min), `${at}.min must be whole minutes`);
    need(Number.isInteger(level.dwell) && level.dwell >= 1000, `${at}.dwell must be 1000 ms or more`);
    if (!Array.isArray(level.msgs) || !level.msgs.length) return void problems.push(`${at}.msgs is empty`);
    level.msgs.forEach((m, j) => {
      need(text(m.t), `${at}.msgs[${j}].t is missing`);
      if (m.f !== undefined) {
        need(isSign(m), `${at}.msgs[${j}] is a sign without label, why or me`);
        need(!signIds.has(m.f), `${at}.msgs[${j}].f "${m.f}" is used twice`);
        signIds.add(m.f);
      }
    });
  });
  need(signIds.size > 0, 'there are no warning signs');
  return problems;
}
