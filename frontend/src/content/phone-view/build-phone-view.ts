/**
 * The presentation layer of stage 1: turns a version 5 phone case into the view the screens render.
 *
 * Version 5 is what is stored, written and generated: flat items with ids, and the connections between them. The
 * screens want that grouped by what they show (a chat's days, an app's rows, a profile's counters), so this does the
 * grouping once, here, and not in every screen.
 *
 * Rules it keeps, so that any valid case runs through the same screens:
 * - It knows no story: no names, no ids, no unit. Everything it returns comes from the case, from the catalog or from
 *   `defaults`.
 * - It never throws on a valid case. A field the case leaves out gets a plain default; a section the case has no item
 *   for (an Instagram account, a screen time report, a calendar) is left out of the view, and its app is not on the
 *   home screen unless the case's own phone lists it.
 * - Every item is known by its id, and a clue can go on the board. Whether a clue is evidence is the connections' business.
 */
import { APPS, PICTURES, type AppId, type PhoneCase, type PhoneItem, type PictureId } from '@beesafe/shared';
import type { PhoneBackground } from './background.ts';
import type {
  CaseAppId,
  CaseImagePath,
  CasePair,
  CasePixoNotification,
  CaseVisual,
  PhoneView,
} from '../types.ts';

/** What the view says when the case does not. The language of the case is the caller's to know, so it gives them */
export interface PhoneViewDefaults {
  /** The phone around the case, for a case that does not set it: the clock, today, the weather and the calendar's names */
  phone: {
    clock: string;
    /** The phone's day (YYYY-MM-DD): fixed, so the phone is the same on every visit */
    today: string;
    temperature: string;
    weather: string;
    /** The names of the days from Sunday, as the home screen writes them: "יום חמישי" */
    weekdayNames: readonly string[];
    /** The short names of the days from Sunday, and the names of the months from January */
    weekdays: readonly string[];
    months: readonly string[];
  };
  /** The ordinary content of an app the case has nothing in, for the phone's day */
  background: (today: string) => PhoneBackground;
  /** An app's name under its icon, when the phone does not name it */
  appNames: Readonly<Record<AppId, string>>;
  /** QueenB's question when one item of a pair is on the board and the pair has no question of its own */
  otherPair: string;
  /** ... and when there is nothing half found */
  noPair: string;
  /** The title of the end, when the case has none */
  endTitle: string;
}

/** The colour of a chat's round picture when the chat has none: lavender, with white letters that pass contrast */
const CHAT_COLOR = 'var(--pink-strong)';
/** The id of the notebook of the notes that name none */
const DEFAULT_NOTEBOOK = 'default-notebook';

/**
 * The home screen of every phone: the twelve apps in this order, and this dock. It is the phone's look, so it does not
 * change from one unit to the next (an app with nothing in it opens empty). A case may name an app and give it a badge.
 */
const HOME_APPS: readonly AppId[] = [
  'messages',
  'pixo',
  'gallery',
  'image-search',
  'notes',
  'browser',
  'screen-time',
  'settings',
  'instagram',
  'mail',
  'calls',
  'calendar',
];
const HOME_DOCK: readonly AppId[] = ['messages', 'gallery', 'browser', 'settings'];

/** The first letter of a name, for a round picture with no photo */
const firstLetter = (text: string): string => Array.from(text)[0] ?? '';

const legacyOf = (app: AppId): CaseAppId => APPS[app].legacyId;

export function buildPhoneView(
  phoneCase: PhoneCase,
  alts: Readonly<Record<string, string>>,
  defaults: PhoneViewDefaults,
): PhoneView {
  const shell = phoneCase.phone ?? {};
  const today = shell.today ?? defaults.phone.today;

  /* The apps the case has nothing in show the game's ordinary content instead (background.ts). It is only ever added:
     what the case has is never changed, and what is added is never a clue */
  const own = phoneCase.items;
  const ownIds = new Set(own.map(({ id }) => id));
  const empty = (app: AppId): boolean =>
    !own.some((item) => item.app === app) &&
    !(app === 'messages' && (phoneCase.threads?.length ?? 0) > 0) &&
    !(app === 'notes' && (phoneCase.notebooks?.length ?? 0) > 0);
  const background = defaults.background(today);
  const items: PhoneItem[] = [
    ...own,
    ...background.items.filter(({ id, app }) => empty(app) && !ownIds.has(id)),
  ];
  const caseThreads = [...(phoneCase.threads ?? []), ...(empty('messages') ? background.threads : [])];
  const of = (app: AppId, type: PhoneItem['type']): PhoneItem[] =>
    items.filter((item) => item.app === app && item.type === type);

  const identified = (item: PhoneItem): { id: string; clue?: true } => ({
    id: item.id,
    ...(item.clue === true && { clue: true as const }),
  });

  /* A picture is a catalog id, and the catalog knows its file */
  const file = (id: PictureId): string => PICTURES[id].source;
  const path = (id: PictureId | undefined): CaseImagePath | undefined =>
    id === undefined ? undefined : (file(id) as CaseImagePath);
  const visual = (id: PictureId | undefined): CaseVisual | undefined =>
    id === undefined ? undefined : (file(id) as CaseVisual);
  const withVisual = (id: PictureId | undefined) => {
    const shown = visual(id);
    return shown === undefined ? {} : { visual: shown };
  };

  /* ===== Chats ===== */
  const threads = caseThreads.map((thread) => {
    const group = thread.kind === 'group';
    const messages = items.filter((item) => item.type === 'message' && item.threadId === thread.id);
    const days: {
      date: string;
      messages: PhoneView['threads'][number]['days'][number]['messages'][number][];
    }[] = [];
    for (const message of messages) {
      /* The messages of a day are the ones in a row with the same date or day label */
      const date = message.date ?? message.dayLabel ?? '';
      let day = days.at(-1);
      if (day?.date !== date) {
        day = { date, messages: [] };
        days.push(day);
      }
      const said = message.text ?? '';
      day.messages.push({
        text: group && message.from ? `${message.from}: ${said}` : said,
        time: message.time ?? '',
        ...(message.mine === true && { mine: true }),
        ...identified(message),
      });
    }
    const draft = items.find((item) => item.type === 'draft' && item.threadId === thread.id);
    const last = messages.at(-1);
    const photo = path(thread.picture);
    return {
      id: thread.id,
      name: thread.name,
      initial: thread.initial ?? firstLetter(thread.name),
      color: thread.color ?? CHAT_COLOR,
      ...(photo !== undefined && { photo }),
      ...(thread.status !== undefined && { status: thread.status }),
      preview: thread.lastText ?? last?.text ?? '',
      time: thread.lastTime ?? last?.time ?? '',
      ...(thread.unread !== undefined && { unread: thread.unread }),
      days,
      ...(draft && {
        draft: {
          text: draft.text ?? '',
          date: draft.date ?? '',
          time: draft.time ?? '',
          ...identified(draft),
        },
      }),
    };
  });

  /* ===== Pixo ===== */
  const counts = (item: PhoneItem) => ({
    days: item.daysOnApp ?? 0,
    friends: item.friends ?? 0,
    posts: item.postCount ?? 0,
  });
  const profiles = of('pixo', 'profile');
  const mine = profiles.find((profile) => profile.mine === true);
  const profile = (item: PhoneItem) => ({
    ...identified(item),
    name: item.from ?? '',
    title: item.title ?? '',
    bio: item.bio ?? '',
    ...withVisual(item.picture),
    stats: counts(item),
    about: item.about ?? '',
    posts: item.latest ?? '',
  });
  const pixoNotifications: CasePixoNotification[] = of('pixo', 'notification').map((item) => ({
    initial: item.initial ?? firstLetter(item.from ?? item.text ?? ''),
    ...withVisual(item.picture),
    text: item.text ?? '',
    ...(item.detail !== undefined && { detail: item.detail }),
    time: item.date ?? '',
    ...identified(item),
  }));

  /* ===== Instagram ===== */
  const account = items.find((item) => item.app === 'instagram' && item.type === 'profile');
  const stories = of('instagram', 'story');
  const highlights = [...new Set(stories.map(({ highlight }) => highlight ?? ''))].map((label) => {
    const own = stories.filter(({ highlight }) => (highlight ?? '') === label);
    return {
      label,
      cover: visual(own[0]?.picture) ?? ('' as CaseVisual),
      stories: own.map((story) => ({
        visual: visual(story.picture) ?? ('' as CaseVisual),
        date: story.date ?? '',
        caption: story.text ?? '',
      })),
    };
  });
  const comments = of('instagram', 'comment');
  const posts = of('instagram', 'post').map((post) => ({
    title: post.text ?? '',
    ...(post.detail !== undefined && { detail: post.detail }),
    ...withVisual(post.picture),
    ...identified(post),
    likes: Number(post.likes ?? 0) || 0,
    comments: comments
      .filter(({ postId }) => postId === post.id)
      .map(({ from, text }) => ({ from: from ?? '', text: text ?? '' })),
  }));
  const hasInstagram = items.some((item) => item.app === 'instagram');

  /* ===== Gallery, image search, notes ===== */
  const photos = [...of('gallery', 'photo'), ...of('gallery', 'screenshot')];
  const matches = of('image-search', 'match');
  const imageSearch = [...new Set(matches.map(({ of: checked }) => checked ?? ''))].map((checked) => {
    const own = matches.filter(({ of: each }) => (each ?? '') === checked);
    return {
      of: checked,
      title: own[0]?.headline ?? '',
      matches: own.map((match) => ({
        ...identified(match),
        source: match.source ?? '',
        text: match.text ?? '',
        site: match.site ?? '',
        visual: visual(match.picture) ?? ('' as CaseVisual),
      })),
    };
  });
  /* A note with no notebook of its own is in the app's own notebook, which is there when any note is */
  const notes = of('notes', 'note');
  const declared = phoneCase.notebooks ?? [];
  const known = new Set(declared.map(({ id }) => id));
  const loose = notes.filter(({ notebookId }) => notebookId === undefined || !known.has(notebookId));
  const notebooks = [
    ...declared.map(({ id, name, preview }) => ({
      id,
      name,
      preview,
      own: notes.filter(({ notebookId }) => notebookId === id),
    })),
    ...(loose.length > 0
      ? [{ id: DEFAULT_NOTEBOOK, name: defaults.appNames.notes, preview: undefined, own: loose }]
      : []),
  ].map(({ id, name, preview, own }) => {
    const entries = own.map((note) => ({
      ...(note.date !== undefined && { date: note.date }),
      text: note.text ?? '',
      ...identified(note),
    }));
    return { id, name, preview: preview ?? entries.at(-1)?.text ?? '', entries };
  });

  /* ===== Browser: searches, and the pages it showed ===== */
  const webHistory = items
    .filter((item) => item.app === 'browser')
    .map((entry) => ({
      ...identified(entry),
      query: entry.text ?? '',
      time: entry.time ?? '',
      ...(entry.type === 'result' && { site: entry.from ?? '' }),
      ...withVisual(entry.picture),
    }));

  /* ===== Screen time, settings, calendar ===== */
  const usage = items.find((item) => item.type === 'usage');
  const settings = of('settings', 'setting');
  const sections = [...new Set(settings.map(({ section }) => section ?? ''))].map((title) => ({
    title,
    rows: settings
      .filter(({ section }) => (section ?? '') === title)
      .map((row) => ({
        title: row.text ?? '',
        detail: row.detail ?? '',
        ...(row.isOn !== undefined && { isOn: row.isOn }),
      })),
  }));
  const events = of('calendar', 'event');

  /* ===== The home screen ===== */
  const apps = HOME_APPS.map((app) => {
    const own = shell.apps?.find((entry) => entry.app === app);
    return {
      id: legacyOf(app),
      name: own?.name ?? defaults.appNames[app],
      ...(own?.badge !== undefined && { badge: own.badge }),
    };
  });
  const dock = HOME_DOCK.map(legacyOf);
  const home = shell.home ?? {};
  const defaultsOfPhone = defaults.phone;
  const [year = 1970, month = 1, day = 1] = today.split('-').map(Number);
  const dateText =
    home.dateText ??
    `${defaultsOfPhone.weekdayNames[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] ?? ''} · ${String(day)}.${String(month)}`;

  /* ===== Connections ===== */
  const pairs: CasePair[] = phoneCase.connections.map(({ id, a, b, answer, wrong }) => ({
    id,
    a,
    b,
    answer,
    wrong: [...wrong],
  }));
  const byPair: Record<string, string> = {};
  for (const { id, question } of phoneCase.connections) if (question !== undefined) byPair[id] = question;

  /* What a screen reader says for each picture, by the file */
  const images: Record<string, string> = {};
  for (const [id, alt] of Object.entries(alts)) {
    const known = PICTURES[id as PictureId] as { source: string } | undefined;
    if (known) images[known.source] = alt;
  }

  return {
    clock: shell.clock ?? defaultsOfPhone.clock,
    homeScreen: {
      date: dateText,
      temperature: home.temperature ?? defaultsOfPhone.temperature,
      weather: home.weather ?? defaultsOfPhone.weather,
    },
    apps,
    dock,
    threads,
    ...(mine && {
      myProfile: {
        ...identified(mine),
        name: mine.from ?? '',
        detail: mine.detail ?? '',
        ...withVisual(mine.picture),
        title: mine.title ?? '',
        bio: mine.bio ?? '',
        stats: counts(mine),
      },
    }),
    profiles: profiles.filter((each) => each !== mine).map(profile),
    pixoNotifications,
    ...(hasInstagram && {
      instagram: {
        status: account?.status ?? '',
        /* Posts with no profile of their own belong to an account with no name, and nothing of it is a clue */
        account: account
          ? {
              ...identified(account),
              name: account.from ?? '',
              detail: account.detail ?? '',
              ...withVisual(account.picture),
            }
          : { id: '', name: '', detail: '' },
        displayName: account?.title ?? '',
        bio: (account?.bio ?? '').split('\n'),
        counts: {
          posts: account?.postCount ?? posts.length,
          followers: account?.followers ?? 0,
          following: account?.following ?? 0,
        },
        highlights,
        posts,
      },
    }),
    photos: photos.map((photo) => ({
      ...identified(photo),
      title: photo.text ?? '',
      date: photo.date ?? '',
      place: photo.location ?? '',
      art: path(photo.picture) ?? ('' as CaseImagePath),
      ...(photo.searchable === true && { searchable: true as const }),
      ...(photo.sharedWith !== undefined && { sharedWith: photo.sharedWith }),
    })),
    imageSearch,
    notes: notebooks,
    webHistory,
    records: {
      mail: of('mail', 'email').map((mail) => ({
        from: mail.from ?? '',
        subject: mail.subject ?? '',
        date: mail.date ?? '',
        time: mail.time ?? '',
        ...identified(mail),
        body: (mail.text ?? '').split('\n'),
        ...(mail.unread === true && { unread: true as const }),
      })),
      calls: of('calls', 'call').map((call) => ({
        thread: call.threadId ?? '',
        name: call.from ?? '',
        kind: call.direction ?? 'incoming',
        date: call.date ?? '',
        time: call.time ?? '',
        ...identified(call),
      })),
    },
    ...(usage && {
      screenTime: {
        ...identified(usage),
        dailyAverage: usage.dailyAverage ?? '',
        change: usage.change ?? '',
        hourlyUse: [...(usage.hours ?? [])],
        nightHours: usage.nightHours ?? 0,
        mostUsed: usage.mostUsed ?? '',
      },
    }),
    ...(events.length > 0 && {
      calendar: {
        today,
        weekdays: shell.weekdays ?? defaultsOfPhone.weekdays,
        months: shell.months ?? defaultsOfPhone.months,
        events: events.map((event) => ({
          date: event.isoDate ?? '',
          title: event.text ?? '',
          ...(event.time !== undefined && { time: event.time }),
          color: event.color ?? CHAT_COLOR,
        })),
      },
    }),
    settings: sections,
    images,
    pairs,
    hints: {
      byPair,
      otherPair: phoneCase.fallbackHints?.otherPair ?? defaults.otherPair,
      noPair: phoneCase.fallbackHints?.noPair ?? defaults.noPair,
    },
    conclusion: phoneCase.lesson.split('\n'),
    brief: {
      tag: phoneCase.brief.tag ?? '',
      title: phoneCase.brief.title,
      messageFrom: phoneCase.brief.from,
      message: phoneCase.brief.text.split('\n'),
      steps: phoneCase.brief.steps ?? [],
    },
    end: { title: phoneCase.endTitle ?? defaults.endTitle },
  };
}
