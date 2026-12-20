/* TEMPORARY. The shape of Noa's story before step 4 of docs/phone-catalog.md: items named by `key`, their ids made from their place. Only the legacy snapshots and the converter use it; it goes with them */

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
export type CaseProfileId = 'talia' | 'dani';
/** The drawings of the gallery and the posts (CaseArt) */
export type CaseArtName =
  'sunset' | 'pizza' | 'drawing' | 'mountains' | 'stars' | 'flowers' | 'bike' | 'cake' | 'notebook' | 'ball';
/** A photo the story shows: its path in the phone images' bucket (phone-images.ts) */
export type CaseImagePath = `${'family' | 'home' | 'places' | 'stage-3'}/${string}.jpg`;
/** A photo that comes with stage 1 itself, not from the bucket (phone-images.ts) */
export type CaseBundledPhoto = `bundled/${string}.webp`;
/** A picture: a drawing, a photo, or Dani's photo */
export type CaseVisual = CaseArtName | CaseImagePath | CaseBundledPhoto | 'dani';

/**
 * What can go on the board. `key`: the item is evidence, part of one of the links in `pairs`. `collectible`: the
 * item can go on the board without a key, a distractor that links to nothing. An item with neither is an ordinary
 * part of Noa's life, shown and not collected. A case makes a distractor evidence by giving it a key
 */
interface Keyed {
  key?: string;
  collectible?: boolean;
}

export interface CaseMessage extends Keyed {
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
  /** The profile picture: a photo, or Dani's; without one, `initial` on `color` */
  photo?: CaseImagePath | 'dani';
  status?: string;
  preview: string;
  time: string;
  unread?: number;
  days: readonly { date: string; messages: readonly CaseMessage[] }[];
  /** A message Noa wrote and did not send: shown in the box for writing, under the chat */
  draft?: Keyed & { text: string; date: string; time: string };
}

/** A call in the call history. `thread` = the chat of the person called, for their name and picture */
export interface CaseCall extends Keyed {
  thread: string;
  kind: 'incoming' | 'outgoing' | 'missed';
  date: string;
  time: string;
}

/** A notification inside Pixo. `visual` = the sender's picture; without one, `initial` */
export interface CasePixoNotification extends Keyed {
  initial: string;
  visual?: CaseVisual;
  text: string;
  detail?: string;
  time: string;
}

/** An email in the inbox; the inbox shows the start of `body` as its preview */
export interface CaseMail extends Keyed {
  from: string;
  subject: string;
  date: string;
  time: string;
  /** The email's paragraphs */
  body: readonly string[];
  unread?: true;
}

export interface CaseProfile {
  name: string;
  title: string;
  bio: string;
  visual?: CaseVisual;
  /** The key of the profile photo, when it is part of a link */
  photoKey?: string;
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

export interface CasePhoto {
  title: string;
  date: string;
  place: string;
  art: CaseArtName | CaseImagePath | CaseBundledPhoto;
  /** Nobody, when not given */
  sharedWith?: string;
}

/** A true link: `a` and `b` are the keys of its two items */
export interface CasePair {
  a: string;
  b: string;
  answer: string;
  wrong: readonly string[];
}

export interface PhoneInvestigationText {
  /** The time on the phone's status bar */
  clock: string;
  homeScreen: { date: string; temperature: string; weather: string };
  apps: readonly { id: CaseAppId; name: string; color?: string; badge?: number }[];
  dock: readonly CaseAppId[];
  threads: readonly CaseThread[];
  /** Noa's own profile, shown as the other profiles are */
  myProfile: {
    name: string;
    detail: string;
    visual?: CaseVisual;
    key?: string;
    title: string;
    bio: string;
    stats: { days: number; friends: number; posts: number };
  };
  profiles: Readonly<Record<CaseProfileId, CaseProfile>>;
  /** Pixo's notifications, behind the bell in its bar, newest first */
  pixoNotifications: readonly CasePixoNotification[];
  instagram: {
    status: string;
    account: { name: string; detail: string; visual?: CaseVisual };
    /** The profile's head: the name shown, the bio and the counters */
    displayName: string;
    bio: readonly string[];
    counts: { posts: number; followers: number; following: number };
    /** The round highlights under the bio, with their cover; each opens its stories in the story viewer */
    highlights: readonly CaseHighlight[];
    posts: readonly (Keyed & {
      title: string;
      detail?: string;
      visual?: CaseVisual;
      likes: number;
      comments: readonly { from: string; text: string }[];
    })[];
  };
  photos: readonly CasePhoto[];
  /** Places in `photos` */
  searchablePhotos: readonly number[];
  /** Dani's profile photo */
  danisPhoto: CaseImagePath;
  danisPhotoMatches: {
    title: string;
    /** site = where it was found; visual = the picture the result shows */
    match: { source: string; text: string; key?: string; site: string; visual: CaseVisual };
  };
  notes: readonly {
    id: string;
    name: string;
    preview: string;
    entries: readonly (Keyed & { date?: string; text: string })[];
  }[];
  webHistory: readonly { query: string; time: string }[];
  records: {
    /** The inbox, oldest first; the app shows the newest first */
    mail: readonly CaseMail[];
    /** The call history, newest first */
    calls: readonly CaseCall[];
  };
  screenTime: {
    dailyAverage: string;
    change: string;
    hourlyUse: readonly number[];
    nightHours: number;
    key?: string;
    mostUsed: string;
  };
  /** The calendar: today on the phone (YYYY-MM-DD), the names of the days from Sunday and of the months from
      January, and Noa's events. Only ordinary life: nothing in it goes on the board */
  calendar: {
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
    /** When one item of a pair is collected and not the other, by the pair's `a` */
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
