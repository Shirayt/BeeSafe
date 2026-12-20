/**
 * Unit template version 5: the shape of a unit, and the numbers its games need.
 *
 * Version 5 is written here and checked by validate-v5.ts. It is not yet the version the site runs: the live
 * template is still VERSION in schema.ts, and the two switch together (docs/phone-catalog.md, section 11).
 * The phone case (s1) reads its apps and item types from phone-catalog.ts.
 *
 * What changed from version 4:
 * - s1 is a phone case: brief, threads, items, connections, lesson. It replaces the list of clues.
 * - `rich` is gone: every unit is fully data.
 * - Every stage can have `opening` (QueenB's line when the stage starts) and `hints`.
 * - s2 can have `worlds`, s3 can have `script`, s4 can have `friendGender` and its own `lesson`.
 */
import type { AppId, CallDirection, ItemTypeId, PictureId, ThreadKind } from './phone-catalog.ts';

export const VERSION_V5 = 5;

/** The numbers the games and the validator use. A list's `min` is enforced, and the game uses the first `use` items */
export const LIMITS_V5 = {
  skills: 4,
  /** A box on the certificate holds about 21 characters */
  skillLength: 20,
  /** A text field. Generous: the limit is there to stop runaway text, not to shape a story */
  text: 1000,
  /** An ID: a short English name */
  id: 40,
  messages: { min: 6, use: 20 },
  redFlags: 3,
  safeMessages: 3,
  warnings: { min: 2, use: 6 },
  tricky: { min: 0, use: 4 },
  helpful: { min: 6, use: 10 },
  harmful: { min: 4, use: 8 },
  /** The game cuts an action's bubble after 40 characters, as measured on a 360px phone */
  actionLength: 40,
  captions: 5,
  /** A day of the week in a scripted screen: 1 is Sunday */
  days: { min: 1, max: 7 },
  /**
   * The most of each list a unit may hold, far above what a game uses. Not a design limit: it stops a unit that is
   * huge by mistake, or on purpose, from being stored, checked and shown
   */
  max: {
    items: 300,
    threads: 20,
    notebooks: 20,
    messages: 100,
    warnings: 30,
    scriptMessages: 30,
    actions: 40,
    marks: 8,
    hints: 20,
    steps: 6,
  },
  /** A number a count field holds (followers, friends, days): far above any story */
  count: 1_000_000,
  /** A chat's initial in its round picture */
  initial: 3,
  /** An app's name under its icon on the home screen */
  appName: 30,
  /** Minutes of use in one hour of the day, in the screen time report */
  minutesInHour: 60,
} as const;

/** The three screens of stage 3, in the order of the phone */
export const SCREENS_V5 = ['chat', 'group', 'alerts'] as const;
export type ScreenV5 = (typeof SCREENS_V5)[number];

/** The four worlds of stage 2, in the order the student plays them. The last one gathers the messages of all */
export const WORLD_IDS = ['garden', 'city', 'night', 'boss'] as const;
export type WorldId = (typeof WORLD_IDS)[number];

export const FRIEND_GENDERS = ['female', 'male'] as const;
export type FriendGender = (typeof FRIEND_GENDERS)[number];

/** What a message of a scripted screen is: ordinary, one of the warnings, or one of the tricky messages */
export const SCRIPT_KINDS = ['plain', 'warning', 'tricky'] as const;
export type ScriptKind = (typeof SCRIPT_KINDS)[number];

/* ===== The parts of a unit ===== */

/** What QueenB adds to a stage: a line when it opens, and hints. Both are optional, and the game has general ones */
export interface QueenBLines {
  opening?: string;
  hints?: string[];
}

export interface PhoneItem {
  id: string;
  app: AppId;
  type: ItemTypeId;
  clue?: boolean;
  from?: string;
  text?: string;
  picture?: PictureId;
  date?: string;
  time?: string;
  threadId?: string;
  location?: string;
  sharedWith?: string;
  direction?: CallDirection;
  subject?: string;
  likes?: string;
  postId?: string;
  of?: string;
  site?: string;
  dailyAverage?: string;
  hours?: number[];
  detail?: string;
  mine?: boolean;
  dayLabel?: string;
  unread?: boolean;
  title?: string;
  bio?: string;
  about?: string;
  latest?: string;
  status?: string;
  daysOnApp?: number;
  friends?: number;
  followers?: number;
  following?: number;
  postCount?: number;
  highlight?: string;
  searchable?: boolean;
  notebookId?: string;
  source?: string;
  headline?: string;
  change?: string;
  nightHours?: number;
  mostUsed?: string;
  isoDate?: string;
  color?: string;
  section?: string;
  isOn?: boolean;
  initial?: string;
}

export interface PhoneThread {
  id: string;
  name: string;
  kind: ThreadKind;
  /** The letters in the round picture, when there is no picture. Without it, the first letter of the name */
  initial?: string;
  /** The round picture's colour: `#3FC0B2` or `var(--avatar)` */
  color?: string;
  picture?: PictureId;
  status?: string;
  unread?: number;
  /** The text and time the list of chats shows. Without them, those of the last message */
  lastText?: string;
  lastTime?: string;
}

export interface PhoneNotebook {
  id: string;
  name: string;
  preview?: string;
}

/** The phone around the case. Without any part of it the phone shows the catalog's defaults */
export interface PhoneShell {
  clock?: string;
  /** The day on the phone, which the calendar opens on */
  today?: string;
  home?: { dateText?: string; temperature?: string; weather?: string };
  apps?: { app: AppId; name?: string; badge?: number }[];
  /** The names of the days from Sunday, and of the months from January, in the unit's language */
  weekdays?: string[];
  months?: string[];
}

export interface PhoneConnection {
  id: string;
  a: string;
  b: string;
  /** The right explanation */
  answer: string;
  /** Three wrong explanations, as believable as the right one */
  wrong: [string, string, string];
  /** A guiding question for QueenB */
  question?: string;
}

export interface PhoneCase extends QueenBLines {
  brief: { tag?: string; title: string; from: string; text: string; steps?: string[] };
  phone?: PhoneShell;
  /** The chats the messages are in. Only needed by a case that has messages */
  threads?: PhoneThread[];
  /** The notebooks of the notes. A note without one is in the app's own notebook */
  notebooks?: PhoneNotebook[];
  items: PhoneItem[];
  connections: PhoneConnection[];
  lesson: string;
  /** The headline when the case is solved */
  endTitle?: string;
  /** For a clue whose pair is in another app, and for two clues that do not go together */
  fallbackHints?: { otherPair: string; noPair: string };
}

/** A warning sign the truth lens names, and the words of the message it marks for it (they are in the message's text) */
export interface KingdomMark {
  sign: string;
  words: string;
}

export interface SortMessage {
  from: string;
  text: string;
  flag: boolean;
  why: string;
  /** A red flag's main warning sign. `words` are the words of the text that show it, if it has them */
  sign?: string;
  words?: string;
  /** The other signs and phrases the lens marks, when a message shows several. Any message may have them, a grey case too */
  marks?: KingdomMark[];
  /** Who is really behind the account, which the lens shows */
  realFrom?: string;
  /** Only in the challenging level */
  hardOnly?: boolean;
}

/**
 * One world's own part in stage 2. Without `messages` the world plays the unit's common pool; without `opening` it has
 * the game's own line. The `opening` is the text of the line shown on entering the world, its title is the world's
 */
export interface KingdomWorldConfig {
  world: WorldId;
  opening?: string;
  messages?: SortMessage[];
}

export interface BeeKingdom extends QueenBLines {
  /** The common pool of the worlds that have none of their own. Left out only when garden, city and night all have one */
  messages?: SortMessage[];
  worlds?: KingdomWorldConfig[];
  lesson?: string;
}

export interface TimeMachineWarning {
  id: string;
  from?: string;
  app?: string;
  screen?: ScreenV5;
  text: string;
  sign: string;
  why: string;
  reply: string;
}

export interface TimeMachineTricky {
  id: string;
  from?: string;
  app?: string;
  screen?: ScreenV5;
  text: string;
  why: string;
}

/** A message in a scripted screen: its own text (`plain`), or one of the unit's warnings or tricky messages (`ref`) */
export interface ScriptMessage {
  kind: ScriptKind;
  ref?: string;
  text?: string;
  from?: string;
  app?: string;
  picture?: PictureId;
}

export interface ScriptScreen {
  picture?: PictureId;
  screen: ScreenV5;
  name?: string;
  sub?: string;
  day: number;
  messages: ScriptMessage[];
}

/** Stage 3 opens with `story.plea`, so it has no `opening` (the validator refuses one); it has `hints` */
export interface TimeMachine extends Omit<QueenBLines, 'opening'> {
  chatName?: string;
  groupName?: string;
  warnings: TimeMachineWarning[];
  tricky?: TimeMachineTricky[];
  story?: { alerts?: string[]; plea?: string; thanks?: string; afterReplay?: string; captions?: string[] };
  script?: ScriptScreen[];
  lesson?: string;
}

export interface SwarmAction {
  text: string;
  why: string;
}

export interface Swarm extends QueenBLines {
  friend: string;
  friendGender?: FriendGender;
  scenario: string;
  helpful: SwarmAction[];
  harmful: SwarmAction[];
  lesson?: string;
}

export interface UnitV5 {
  templateVersion: 5;
  id?: string;
  n?: number;
  lang: string;
  demo?: boolean;
  mine?: unknown;
  title: string;
  summary: string;
  skills?: string[];
  s1: PhoneCase;
  s2: BeeKingdom;
  s3: TimeMachine;
  s4: Swarm;
}
