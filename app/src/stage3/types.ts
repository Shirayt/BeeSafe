/* The shape of js/content/he/stage-3.js. The field names are short there; their meaning is in the comments
   of that file */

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
  /* A message that sounds suspicious but is fine, and why */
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
  /* How long each message stays live, in ms */
  dwell: number;
  msgs: Message[];
}

export interface Stage3Content {
  brief: { title: string; text: string };
  end: { key: string };
  openingAlerts: string[];
  plea: string;
  thanks: string;
  whySendBack: { title: string; text: string };
  afterReplay: string;
  tour: { title: string; text: string }[];
  speechLang: string;
  stopWords: string[];
  levels: Level[];
}
