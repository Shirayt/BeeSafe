import type { BeeSlot, FriendGender, StageNumber } from '@beesafe/shared';
import type { Expression } from '../queenb/drawing.ts';

/** What people see about a stage. Its number is its place in the list; the rest is in @beesafe/shared STAGES */
export interface StageText {
  name: string;
  /** The kind of game, as the map shows it */
  game: string;
  /** What the stage teaches */
  goal: string;
}

/** One step of QueenB's first-visit onboarding on the map */
export interface OnboardingStep {
  say: string;
  /** The slot chosen in this step; none = she only talks */
  kind?: 'color' | 'head' | 'neck';
  expression?: Expression;
  /** The text of the button that goes on; without it, "continue" */
  next?: string;
}

/** What QueenB says */
export interface QueenBLines {
  /** Next to the next stage on the map, one per stage */
  mapLines: readonly string[];
  /** On the map, when every stage is done */
  unitFinished: string;
  onboarding: readonly OnboardingStep[];
  /** When she is dressed in an item: one of these, at random, by slot */
  closet: Record<BeeSlot, readonly string[]>;
  /** At the top of each stage's brief, when the stage has no `opening` of its own */
  stageOpenings: Record<StageNumber, string>;
  /** At the end of a stage, by its stars: one of these, at random. A stage without stars uses twoStars */
  stageEndings: { threeStars: readonly string[]; twoStars: readonly string[]; oneStar: readonly string[] };
  /** When she enters a page. {greeting} is the greeting of the hour, {days} the days in a row */
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
    inStage: readonly string[];
    onStreak: readonly string[];
    other: readonly string[];
  };
  /** When a stage is finished, and after a right answer now and then */
  stageFinished: string;
  praise: readonly string[];
  /** The hints, by stage, for a stage whose data has none of its own */
  hints: Record<StageNumber, readonly string[]>;
  /** The first thing she says in the chat */
  welcome: { inStage: string; other: string };
  suggestedQuestions: {
    inStage: readonly string[];
    closet: readonly string[];
    other: readonly string[];
    afterSafetyReply: readonly string[];
  };
  /** Ready-made answers, in the order they are tried */
  answers: readonly { pattern: RegExp; answer?: string; useStageHint?: true }[];
  noStageHint: string;
  noAnswer: string;
  safety: {
    selfHarm: { words: readonly string[]; reply: string };
    danger: { words: readonly string[]; reply: string };
    personalInfo: { patterns: readonly RegExp[]; reply: string };
  };
}

/** Stage 1 for a unit in the template (pages/stage/phone-generic). The clues and the story come from the unit's s1 */
export interface PhoneGenericText {
  brief: { tag: string };
  otherUnits: {
    /** The brief's second line */
    instructions: string;
    /** Next to the number of clues */
    mission: string;
    endingTitle: string;
    endingText: string;
  };
}

/* ===== Stage 1 for the unit "feed" (pages/stage/phone-feed) ===== */

export type FeedAppId = 'pixo' | 'msgs' | 'gallery' | 'notes' | 'web' | 'time' | 'notif' | 'settings';
/** Pixo's tabs: the feed, Noa's profile and her activity */
export type FeedTab = 'feed' | 'me' | 'act';
/** The drawings of the posts (FeedArt) */
export type FeedArtName =
  'desk' | 'deskRaw' | 'beach' | 'beachRaw' | 'bottle' | 'cat' | 'drawing' | 'cake' | 'cakeRaw' | 'coffee';
export type FeedActionId =
  'mute' | 'hobby' | 'more' | 'likes' | 'del' | 'break' | 'night' | 'filter' | 'talk';
/** The kinds of ordinary item, each with its general explanation */
export type FeedOrdinaryKind =
  | 'post'
  | 'reason'
  | 'profilePhoto'
  | 'activity'
  | 'photo'
  | 'note'
  | 'search'
  | 'notification'
  | 'dailyAverage'
  | 'setting';

/** An item of the phone a tap can find: a clue (a key of `clues`), or an ordinary item and why it is one */
export interface FeedItem {
  clue?: string;
  ordinary?: string;
}

export interface FeedClue {
  app: FeedAppId;
  /** Its tab in Pixo; the feed when not given */
  tab?: Exclude<FeedTab, 'feed'>;
  title: string;
  why: string;
}

export interface FeedPost {
  account: string;
  initial: string;
  color: string;
  detail: string;
  sponsored?: boolean;
  image: FeedArtName;
  rawImage: FeedArtName;
  caption: string;
  likes: string;
  behindTheScenes: FeedItem & { text: string };
  reason: FeedItem & { text: string };
}

export interface FeedMessage extends FeedItem {
  text: string;
  time: string;
  /** Noa wrote it */
  mine?: boolean;
}

export interface FeedThread {
  id: string;
  name: string;
  initial: string;
  color: string;
  preview: string;
  time: string;
  unread?: number;
  days: readonly { date: string; messages: readonly FeedMessage[] }[];
}

export interface FeedAction {
  id: FeedActionId;
  title: string;
  detail?: string;
  /** How much it moves the meter */
  effect: number;
  /** It makes the feed worse; `why` says why */
  harmful?: boolean;
  why?: string;
}

/** A post in the preview of the fixed feed */
export interface PreviewPost {
  name: string;
  text: string;
  likes?: string;
  color: string;
}

export interface PhoneFeedText {
  clues: Readonly<Record<string, FeedClue>>;
  clock: string;
  lockScreen: {
    code: string;
    date: string;
    notices: readonly { from: string; text: string }[];
    hint: string;
    wrongCode: string;
    opened: string;
  };
  homeScreen: { date: string; screenTime: string };
  apps: readonly { id: FeedAppId; name: string; color: string; badge?: number }[];
  dock: readonly FeedAppId[];
  posts: readonly FeedPost[];
  profile: {
    name: string;
    initial: string;
    stats: { posts: number; followers: number; following: number };
    /** Places in `photos` */
    photos: readonly number[];
    archive: { title: string; detail: string; clue: string };
  };
  activity: {
    items: readonly { text: string; time: string }[];
    checks: { title: string; detail: string; clue: string };
  };
  threads: readonly FeedThread[];
  photos: readonly { title: string; date: string; place: string }[];
  photoBurst: {
    title: string;
    date: string;
    count: number;
    taken: string;
    posted: string;
    deleted: number;
    clue: string;
  };
  notes: readonly {
    id: string;
    name: string;
    preview: string;
    entries: readonly (FeedItem & { date?: string; text: string })[];
  }[];
  searches: readonly (FeedItem & { query: string; time: string })[];
  notifications: readonly (FeedItem & { from: string; text: string; time: string })[];
  screenTime: {
    dailyAverage: string;
    detail: string;
    hourlyUse: readonly number[];
    nightHours: number;
    clue: string;
  };
  settings: readonly {
    title: string;
    rows: readonly (FeedItem & { title: string; detail: string; isOn: boolean })[];
  }[];
  ordinary: Record<FeedOrdinaryKind, string>;
  actions: readonly FeedAction[];
  preview: {
    friendReply: PreviewPost;
    breakReminder: string;
    sleepMode: string;
    hobbies: readonly PreviewPost[];
    perfectAccounts: readonly PreviewPost[];
    morePerfect: PreviewPost;
    friendPost: PreviewPost;
  };
  /** When the meter is high enough */
  feedIsGood: string;
  fix: { title: string; intro: string; meter: string; done: string };
  conclusion: string;
  brief: {
    tag: string;
    title: string;
    story: readonly string[];
    file: readonly { label: string; text: string }[];
    mission: string;
  };
  end: { title: string; key: string };
}

/* ===== Stage 1 for the unit "stranger" (pages/stage/phone-investigation) ===== */

export type CaseAppId =
  | 'msgs'
  | 'pixo'
  | 'gallery'
  | 'search'
  | 'notes'
  | 'web'
  | 'time'
  | 'settings'
  | 'instagram'
  | 'mail'
  | 'calls'
  | 'calendar';
/** The drawings of the gallery and the posts (CaseArt) */
export type CaseArtName =
  'sunset' | 'pizza' | 'drawing' | 'mountains' | 'stars' | 'flowers' | 'bike' | 'cake' | 'notebook' | 'ball';
/** A photo the story shows: its path in the phone images' bucket (phone-images.ts) */
export type CaseImagePath = `${'family' | 'home' | 'places' | 'stage-3'}/${string}.jpg`;
/** A photo that comes with stage 1 itself, not from the bucket (phone-images.ts) */
export type CaseBundledPhoto = `bundled/${string}.webp`;
/** A picture: a drawing, or a photo */
export type CaseVisual = CaseArtName | CaseImagePath | CaseBundledPhoto;

/**
 * An item of Noa's phone: its `id` in the case (the id of the item in the version 5 case, the same in every language),
 * and `clue` when it can go on the board. A clue in a link of `pairs` is evidence; any other clue is a distractor,
 * collected and placed the same way, that links to nothing. An item that is not a clue is an ordinary part of Noa's
 * life, shown and not collected
 */
interface Identified {
  id: string;
  clue?: true;
}

export interface CaseMessage extends Identified {
  text: string;
  time: string;
  /** Noa wrote it */
  mine?: boolean;
}

export interface CaseThread {
  id: string;
  name: string;
  initial: string;
  color: string;
  /** The profile picture: a photo; without one, `initial` on `color` */
  photo?: CaseImagePath;
  status?: string;
  preview: string;
  time: string;
  unread?: number;
  days: readonly { date: string; messages: readonly CaseMessage[] }[];
  /** A message Noa wrote and did not send: shown in the box for writing, under the chat */
  draft?: Identified & { text: string; date: string; time: string };
}

/** A call in the call history. `thread` = the chat of the person called, for their name and picture */
export interface CaseCall extends Identified {
  /** The chat of the person called, for their picture; none when the phone has no chat with them */
  thread: string;
  /** Who was called or called: shown when there is no chat */
  name: string;
  kind: 'incoming' | 'outgoing' | 'missed';
  date: string;
  time: string;
}

/** A notification inside Pixo. `visual` = the sender's picture; without one, `initial` */
export interface CasePixoNotification extends Identified {
  initial: string;
  visual?: CaseVisual;
  text: string;
  detail?: string;
  time: string;
}

/** An email in the inbox; the inbox shows the start of `body` as its preview */
export interface CaseMail extends Identified {
  from: string;
  subject: string;
  date: string;
  time: string;
  /** The email's paragraphs */
  body: readonly string[];
  unread?: true;
}

/** A profile in Pixo, other than Noa's own. Its `id` is the one of its item in the case, and what a screen opens it by */
export interface CaseProfile extends Identified {
  name: string;
  title: string;
  bio: string;
  visual?: CaseVisual;
  stats: { days: number; friends: number; posts: number };
  about: string;
  posts: string;
}

/** An event in the calendar: its day (YYYY-MM-DD), what it is, its hour when it has one, and the colour of its dot */
export interface CaseCalendarEvent {
  date: string;
  title: string;
  time?: string;
  color: string;
}

/** A story in a highlight: its picture, its day and the caption over it */
export interface CaseStory {
  visual: CaseVisual;
  date: string;
  caption: string;
}

/** A highlight of Instagram: a round cover and its label, and its stories, played in order */
export interface CaseHighlight {
  label: string;
  cover: CaseVisual;
  stories: readonly CaseStory[];
}

export interface CasePhoto extends Identified {
  title: string;
  date: string;
  place: string;
  art: CaseArtName | CaseImagePath | CaseBundledPhoto;
  /** Nobody, when not given */
  sharedWith?: string;
  /** The image search offers it to be checked */
  searchable?: true;
}

/** A result of the image search: `site` = where the photo was found; `visual` = the picture the result shows */
export interface CaseMatch extends Identified {
  source: string;
  text: string;
  site: string;
  visual: CaseVisual;
}

/** What the image search finds for the photo `of` (the id of a profile or of a photo): a title and the matches */
export interface CaseImageCheck {
  of: string;
  title: string;
  matches: readonly CaseMatch[];
}

/** A true link: `a` and `b` are the ids of its two items */
export interface CasePair {
  /** The connection's own id: a clue can be in several connections, so a link is known by this and not by an end */
  id: string;
  a: string;
  b: string;
  answer: string;
  wrong: readonly string[];
}

export interface PhoneView {
  /** The time on the phone's status bar */
  clock: string;
  homeScreen: { date: string; temperature: string; weather: string };
  apps: readonly { id: CaseAppId; name: string; color?: string; badge?: number }[];
  dock: readonly CaseAppId[];
  threads: readonly CaseThread[];
  /** The phone owner's own profile, shown as the other profiles are. A case without one has none */
  myProfile?: {
    name: string;
    detail: string;
    visual?: CaseVisual;
    id: string;
    clue?: true;
    title: string;
    bio: string;
    stats: { days: number; friends: number; posts: number };
  };
  profiles: readonly CaseProfile[];
  /** Pixo's notifications, behind the bell in its bar, newest first */
  pixoNotifications: readonly CasePixoNotification[];
  /** A case without an Instagram profile has no Instagram */
  instagram?: {
    status: string;
    account: Identified & { name: string; detail: string; visual?: CaseVisual };
    /** The profile's head: the name shown, the bio and the counters */
    displayName: string;
    bio: readonly string[];
    counts: { posts: number; followers: number; following: number };
    /** The round highlights under the bio, with their cover; each opens its stories in the story viewer */
    highlights: readonly CaseHighlight[];
    posts: readonly (Identified & {
      title: string;
      detail?: string;
      visual?: CaseVisual;
      likes: number;
      comments: readonly { from: string; text: string }[];
    })[];
  };
  photos: readonly CasePhoto[];
  /** What the image search finds for a photo: a profile's picture or a photo of the gallery, by its id. A photo of
      the gallery that is `searchable` and has no entry here is found to be nobody else's */
  imageSearch: readonly CaseImageCheck[];
  notes: readonly {
    id: string;
    name: string;
    preview: string;
    entries: readonly (Identified & { date?: string; text: string })[];
  }[];
  /** Searches and the results the browser showed. A result is the page itself, and
      `site` is where it is */
  webHistory: readonly (Identified & { query: string; time: string; site?: string; visual?: CaseVisual })[];
  records: {
    /** The inbox, oldest first; the app shows the newest first */
    mail: readonly CaseMail[];
    /** The call history, newest first */
    calls: readonly CaseCall[];
  };
  /** A case without a screen time report has none */
  screenTime?: {
    dailyAverage: string;
    change: string;
    hourlyUse: readonly number[];
    nightHours: number;
    id: string;
    clue?: true;
    mostUsed: string;
  };
  /** The calendar: today on the phone (YYYY-MM-DD), the names of the days from Sunday and of the months from
      January, and Noa's events. Only ordinary life: nothing in it goes on the board */
  calendar?: {
    today: string;
    weekdays: readonly string[];
    months: readonly string[];
    events: readonly CaseCalendarEvent[];
  };
  settings: readonly {
    title: string;
    rows: readonly { title: string; detail: string; isOn?: boolean }[];
  }[];
  /** What a screen reader reads for each photo */
  images: Readonly<Record<CaseImagePath | CaseBundledPhoto, string>>;
  pairs: readonly CasePair[];
  hints: {
    /** When one item of a pair is collected and not the other, by the id of the connection */
    byPair: Readonly<Record<string, string>>;
    otherPair: string;
    noPair: string;
  };
  /** The end's closing paragraphs */
  conclusion: readonly string[];
  /** The opening screen: the case's label, its title, the message that opens it, and the steps of the mission.
      The mission's numbers (the links needed, of all the pairs) come from the game */
  brief: {
    tag: string;
    title: string;
    messageFrom: string;
    message: readonly string[];
    steps: readonly string[];
  };
  end: { title: string };
}

/* ===== The certificate (pages/certificate) ===== */

export interface CertificateText {
  /** The four skills on the certificate of a unit that has none of its own */
  skills: readonly string[];
}

/* ===== Stage 3, the time machine (pages/stage/time-machine) ===== */

/** Where a message of the week appears: a private chat, a group, or the notifications of several apps */
export type TimeMachineScreen = 'dm' | 'group' | 'notify';

interface MessageBase {
  /** What is written */
  t: string;
  /** Who sent it (in a group and in the notifications) */
  from?: string;
  /** The app (in the notifications) */
  app?: string;
  /** A picture inside the message, a path in the images bucket */
  img?: CaseVisual;
}

/** A message that sounds suspicious but is fine: stopping on it costs a little, and says why it is fine */
export interface PlainMessage extends MessageBase {
  f?: undefined;
  d?: 1;
  dwhy?: string;
}

/** A message with a warning sign: stopping on it catches the sign */
export interface WarningMessage extends MessageBase {
  /** A fixed name of the sign, in English */
  f: string;
  /** The sign's name, as the player sees it */
  label: string;
  /** Why it is a sign, said when it is caught */
  why: string;
  /** What QueenB answers in the new past */
  me: string;
}

export type TimeMachineMessage = PlainMessage | WarningMessage;

/** One screen of the week: its messages in order, each on the screen for `dwell` ms */
export interface TimeMachineLevel {
  type: TimeMachineScreen;
  /** The kind of screen, for the day card and for tests */
  title: string;
  /** The header of the phone, and under it */
  name: string;
  sub: string;
  avatar?: CaseVisual;
  /** The day of the week, 1 is Sunday, and the time in minutes from the start of the day */
  day: number;
  min: number;
  dwell: number;
  msgs: readonly TimeMachineMessage[];
}

/** The words QueenB says around the game, in a unit's own story or the content's */
export interface TimeMachineStory {
  /** The notifications on the screen while she asks for help */
  alerts: readonly string[];
  plea: string;
  thanks: string;
  afterReplay: string;
}

export interface TimeMachineText {
  brief: { title: string; text: string };
  end: { key: string };
  openingAlerts: readonly string[];
  plea: string;
  thanks: string;
  whySendBack: { title: string; text: string };
  afterReplay: string;
  photoCaptions: readonly string[];
  /** The three steps of the tour; `target` is a part of an earlier machine, and is not used */
  tour: readonly { target: string; title: string; text: string }[];
  /** The language the browser's speech recognition listens in, and the words that stop the time */
  speechLang: string;
  stopWords: readonly string[];
  levels: readonly TimeMachineLevel[];
  /** The alt text of each picture the messages use */
  images: Readonly<Record<string, string>>;
  /** For a unit in the template: what its own warning signs are played among */
  otherUnits: {
    defaults: { from: string; app: string };
    chatName: string;
    groupName: string;
    story: Pick<TimeMachineStory, 'alerts' | 'afterReplay'> & { captions: readonly string[] };
    lesson: string;
    chat: { before: readonly string[]; after: readonly string[] };
    group: {
      before: readonly { from: string; t: string }[];
      after: readonly { from: string; t: string }[];
    };
    alerts: {
      before: readonly { app: string; from: string; t: string }[];
      after: readonly { app: string; from: string; t: string }[];
    };
  };
}

/* ===== Stage 2, The Bee Kingdom ===== */

/** A message a creature brings in stage 2, as the game plays it: the unit's `s2` message (kingdom-messages.ts) */
export interface KingdomMessage {
  /** Who it says wrote it */
  from: string;
  text: string;
  /** true = a red flag, false = a safe message */
  flag: boolean;
  /** Why, shown after the decision */
  why: string;
  /** Who is really behind the account; the lens shows it */
  realSender?: string;
  /** Only in the challenging level */
  hardOnly?: boolean;
  /** The red flag's sign, and the words of the text that show it */
  sign?: string;
  words?: string;
  /** The other signs and phrases the lens marks in it */
  marks?: readonly { sign: string; words: string }[];
}

/** A line with a title, as the game shows it over the arena */
export interface TitledText {
  title: string;
  text: string;
}

/** What the game itself says of a world, in every unit: the unit's s2 may replace the text of the line on entering it */
export interface KingdomWorld {
  name: string;
  /** The line on entering the world: its title, and its text when the unit's s2 has none for it */
  intro: TitledText;
  /** The title when it is finished */
  completed: string;
}

export interface BeeKingdomText {
  /** The garden, the city, the night and the boss */
  worlds: readonly [KingdomWorld, KingdomWorld, KingdomWorld, KingdomWorld];
  /** The sign of a red flag whose account pretends to be someone else */
  impersonationSign: string;
  boss: { stronger: TitledText; secondPhase: TitledText; lastPhase: TitledText };
  brief: { tag: string; title: string; text: string };
  /** The sentence to remember, at the end, when the unit's s2 has no lesson of its own */
  end: { key: string };
  /** The city's opening when none of the messages it plays pretends, and its s2 has no opening for it */
  cityIntro: TitledText;
}

/* ===== Stage 4, Bee Squad ===== */

/** An action on a bubble of stage 4, and why it helps or does not */
export interface SquadAction {
  text: string;
  why: string;
}

/** What stage 4 plays: the friend, what happened to her, and the actions that help her and those that don't */
export interface Squad {
  scenario: string;
  friend: string;
  helpful: readonly SquadAction[];
  harmful: readonly SquadAction[];
}

/** One of the brief's two parts. {friend} stands for the friend's name */
export interface HowToPlayPart {
  title: string;
  text: string;
}

/** The line shown when the friend appears. {friend} stands for her name */
export interface ReachFriendText {
  title: string;
  text: string;
}

/** What tells the student how to play for a friend, written for the friend's grammatical gender */
export interface SwarmFriendTexts {
  /** The brief's two parts, and the line when the friend appears; {friend} is still in them */
  howToPlay: readonly [HowToPlayPart, HowToPlayPart];
  reachFriend: ReachFriendText;
}

export interface SwarmText {
  brief: { tag: string; title: string; text: string };
  /** The sentence to remember, at the end, when the unit's s4 has no lesson of its own */
  lesson: string;
  /**
   * The instructions by the friend's grammatical gender (s4.friendGender): Hebrew and Arabic address a girl and a boy
   * differently. `neutral` is for a unit that does not say, and does not address the friend as either
   */
  friendTexts: Readonly<Record<FriendGender | 'neutral', SwarmFriendTexts>>;
}

/** The content of the site, by section. Each language has some of the sections; Hebrew has them all */
/** A topic suggested on the unit creation page */
export interface UnitTopic {
  label: string;
  /** The ready-made unit that answers this topic; without it the topic has no ready unit */
  unitId?: string;
  /** Words in a topic a teacher wrote that lead to that unit */
  words?: RegExp;
}

/** The unit creation page (pages/teacher/create-unit) */
export interface CreateUnitText {
  topics: readonly UnitTopic[];
  /** Who appears as the author when the teacher shares a unit in the educator feed (until there is login) */
  demoTeacher: { name: string; role: string; grade: string };
}

/** One warning sign on the dashboard's signs map. `correctPercent` is null for a sign that too few students met */
export interface DashboardSign {
  name: string;
  /** How many students met it */
  students: number;
  correctPercent: number | null;
  /** The message from the game, who sent it, what those who got it wrong did, and why it is a sign */
  example: string;
  from: string;
  mistake: string;
  why: string;
}

/** The sample lesson: its parts, with the signs' names and messages filled in (`{sign}`, `{secondSign}`, `{secondExample}`) */
export interface SampleLesson {
  title: { oneSign: string; twoSigns: string };
  goal: { oneSign: string; twoSigns: string };
  opening: { title: string; minutes: number; text: string };
  discussion: {
    title: string;
    minutes: number;
    text: string;
    whyReply: string;
    howToCheck: { impersonation: string; general: string };
    lastQuestion: { oneSign: string; twoSigns: string };
  };
  closing: { title: string; minutes: number; text: string };
}

/** The teacher dashboard (pages/teacher/dashboard): a sample class, until there is login */
export interface DashboardText {
  students: readonly string[];
  /** Ready-made cheers; `{שם}` and `{שלב}` are replaced for each student */
  cheers: readonly { label: string; text: string }[];
  signs: readonly DashboardSign[];
  sampleLesson: SampleLesson;
  /** The sign whose lesson asks how to check who is really writing */
  impersonationSign: string;
}

export interface ContentSections {
  stages: readonly StageText[];
  queenb: QueenBLines;
  phoneGeneric: PhoneGenericText;
  phoneFeed: PhoneFeedText;
  beeKingdom: BeeKingdomText;
  timeMachine: TimeMachineText;
  swarm: SwarmText;
  certificate: CertificateText;
  createUnit: CreateUnitText;
  dashboard: DashboardText;
}
