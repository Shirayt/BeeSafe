/**
 * Moves the phone investigation of the unit "stranger" (Noa's phone, in Hebrew and Arabic) from the frontend's
 * old content files (stranger-v5/legacy) into a version 5 phone case (s1). Step 3 of the plan in docs/phone-catalog.md.
 *
 *   node backend/scripts/convert-stranger-v5.ts          writes the files in frontend/src/content/stranger-v5/
 *
 * Both languages are built by this same code from the same shape, so every ID is the same in both and a
 * translation can only differ in its texts. Nothing is dropped without a word: what cannot be converted throws,
 * and what the case does not keep (see `NOT_KEPT`) is listed here and in docs/phone-catalog.md.
 *
 * It runs until the cutover to version 5 (step 6), when the case lives in the unit's own file and this script goes.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { keepQueenBLinesOf } from './keep-queenb-lines.ts';
import {
  APPS,
  PICTURES,
  type AppId,
  type PhoneCase,
  type PhoneItem,
  type PhoneNotebook,
  type PhoneThread,
  type PictureId,
} from '@beesafe/shared';
import { phoneInvestigation as arabic } from '../../frontend/src/content/stranger-v5/legacy/ar.ts';
import { phoneInvestigation as hebrew } from '../../frontend/src/content/stranger-v5/legacy/he.ts';
import type {
  CaseAppId,
  CaseVisual,
  PhoneInvestigationText,
} from '../../frontend/src/content/stranger-v5/legacy/types.ts';
import { itemId } from '../../frontend/src/content/stranger-v5/legacy/item-ids.ts';

/**
 * What the old content has that the v5 case does not keep, because the game never reads it:
 * - `apps[].color`: the icons take their colour from the game (app-icons.tsx); the story's colour is not used.
 */
export const NOT_KEPT = ['apps[].color'] as const;

const APP_OF: ReadonlyMap<string, AppId> = new Map(
  (Object.keys(APPS) as AppId[]).map((id) => [APPS[id].legacyId, id]),
);
const appOf = (legacy: CaseAppId): AppId => {
  const app = APP_OF.get(legacy);
  if (!app) throw new Error(`The old app "${legacy}" is not in the catalog`);
  return app;
};

/** The library picture whose file is `source`: a drawing's name, `bundled/…` or a path in the images bucket */
const PICTURE_OF: ReadonlyMap<string, PictureId> = new Map(
  (Object.keys(PICTURES) as PictureId[]).map((id) => [PICTURES[id].source, id]),
);

/** `schoolMsg` → `school-msg`: the ID of an item that has a key in the old story */
const kebab = (key: string): string => key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

const DATE = /^\d{1,2}\.\d{1,2}$/;
const FIRST_DATE = /\d{1,2}\.\d{1,2}/;

/** A story as the old file wrote it, converted. The IDs come from the story's keys and positions */
export interface Converted {
  phoneCase: PhoneCase;
  /** The ID a clue had on a saved board → its ID now. Boards of the old units use positions in the story */
  savedBoardIds: Record<string, string>;
  /** What a screen reader says for each picture, from the old `images` */
  pictureAlts: Record<string, string>;
}

export function convertStrangerCase(story: PhoneInvestigationText): Converted {
  const items: PhoneItem[] = [];
  const savedBoardIds: Record<string, string> = {};
  const idOfKey = new Map<string, string>();

  const picture = (visual: CaseVisual | undefined): PictureId | undefined => {
    if (visual === undefined) return undefined;
    const source = visual === 'dani' ? story.danisPhoto : visual;
    const id = PICTURE_OF.get(source);
    if (!id) throw new Error(`The picture "${source}" is not in the library`);
    return id;
  };

  const mustPicture = (visual: CaseVisual): PictureId => {
    const id = picture(visual);
    if (!id) throw new Error('A picture is missing');
    return id;
  };

  /** Adds an item; a story key makes it a clue under that key's ID, and `collectible` a clue under its own */
  const add = (
    item: Omit<PhoneItem, 'id' | 'clue'> & { id: string },
    { key, collectible, was }: { key?: string | undefined; collectible?: boolean | undefined; was?: string },
  ): string => {
    const id = key ? kebab(key) : item.id;
    if (key) idOfKey.set(key, id);
    const clue = key !== undefined || collectible === true;
    items.push({ ...item, id, ...(clue && { clue: true }) });
    if (clue && was) savedBoardIds[was] = id;
    return id;
  };

  /* Messages: the chats, and what is written in them */
  const threads: PhoneThread[] = story.threads.map((thread) => ({
    id: thread.id,
    name: thread.name,
    kind: thread.id === 'class' ? 'group' : 'private',
    initial: thread.initial,
    color: thread.color,
    ...(thread.photo !== undefined && { picture: mustPicture(thread.photo) }),
    ...(thread.status !== undefined && { status: thread.status }),
    ...(thread.unread !== undefined && { unread: thread.unread }),
    lastText: thread.preview,
    lastTime: thread.time,
  }));
  for (const thread of story.threads) {
    const group = thread.id === 'class';
    let n = 0;
    thread.days.forEach(({ date, messages }, day) => {
      messages.forEach((message, index) => {
        n += 1;
        /* In the group the sender is written before the message: "Mia: who knows…" */
        const sender = group ? /^([^:]+): (.+)$/s.exec(message.text) : null;
        if (group && !sender) throw new Error(`No sender in the group message "${message.text}"`);
        add(
          {
            id: `msg-${thread.id}-${String(n)}`,
            app: 'messages',
            type: 'message',
            threadId: thread.id,
            ...(sender?.[1] !== undefined && { from: sender[1] }),
            text: sender?.[2] ?? message.text,
            ...(message.mine && { mine: true }),
            ...(DATE.test(date) ? { date } : { dayLabel: date }),
            time: message.time,
          },
          { ...message, was: itemId.message(thread.id, day, index) },
        );
      });
    });
    if (thread.draft) {
      const { text, date, time, key, collectible } = thread.draft;
      add(
        { id: `draft-${thread.id}`, app: 'messages', type: 'draft', threadId: thread.id, text, date, time },
        { key, collectible, was: itemId.draft(thread.id) },
      );
    }
  }

  /* Pixo: Noa's profile, the two others, and the notifications behind the bell */
  const mine = story.myProfile;
  add(
    {
      id: 'pixo-me',
      app: 'pixo',
      type: 'profile',
      from: mine.name,
      mine: true,
      title: mine.title,
      bio: mine.bio,
      detail: mine.detail,
      ...(mine.visual !== undefined && { picture: mustPicture(mine.visual) }),
      daysOnApp: mine.stats.days,
      friends: mine.stats.friends,
      postCount: mine.stats.posts,
    },
    { key: mine.key, was: itemId.myProfile() },
  );
  for (const id of ['talia', 'dani'] as const) {
    const profile = story.profiles[id];
    add(
      {
        id: `pixo-${id}`,
        app: 'pixo',
        type: 'profile',
        from: profile.name,
        title: profile.title,
        bio: profile.bio,
        about: profile.about,
        latest: profile.posts,
        ...(profile.visual !== undefined && { picture: mustPicture(profile.visual) }),
        daysOnApp: profile.stats.days,
        friends: profile.stats.friends,
        postCount: profile.stats.posts,
      },
      { key: profile.photoKey, was: itemId.profile(id, 'photo') },
    );
  }
  story.pixoNotifications.forEach((notification, index) => {
    add(
      {
        id: `pixo-note-${String(index + 1)}`,
        app: 'pixo',
        type: 'notification',
        initial: notification.initial,
        text: notification.text,
        ...(notification.detail !== undefined && { detail: notification.detail }),
        ...(notification.visual !== undefined && { picture: mustPicture(notification.visual) }),
        date: notification.time,
      },
      { ...notification, was: itemId.pixoNotification(index) },
    );
  });

  /* Instagram: the account, the stories of the highlights, the posts and their comments */
  const instagram = story.instagram;
  add(
    {
      id: 'ig-profile',
      app: 'instagram',
      type: 'profile',
      from: instagram.account.name,
      mine: true,
      title: instagram.displayName,
      status: instagram.status,
      detail: instagram.account.detail,
      bio: instagram.bio.join('\n'),
      followers: instagram.counts.followers,
      following: instagram.counts.following,
      postCount: instagram.counts.posts,
      ...(instagram.account.visual !== undefined && { picture: mustPicture(instagram.account.visual) }),
    },
    {},
  );
  instagram.highlights.forEach((highlight, h) => {
    const [first] = highlight.stories;
    /* The cover is the first story's picture: that is all the new case can say, so it must be true */
    if (first?.visual !== highlight.cover)
      throw new Error(`The cover of the highlight "${highlight.label}" is not its first story`);
    highlight.stories.forEach((entry, s) => {
      add(
        {
          id: `story-${String(h + 1)}-${String(s + 1)}`,
          app: 'instagram',
          type: 'story',
          highlight: highlight.label,
          picture: mustPicture(entry.visual),
          date: entry.date,
          text: entry.caption,
        },
        {},
      );
    });
  });
  instagram.posts.forEach((post, index) => {
    /* The day a post is from is the first date in its line: "14.03 · public post" */
    const postDate = post.detail === undefined ? undefined : FIRST_DATE.exec(post.detail)?.[0];
    const postId = add(
      {
        id: `post-${String(index + 1)}`,
        app: 'instagram',
        type: 'post',
        text: post.title,
        ...(post.detail !== undefined && { detail: post.detail }),
        ...(post.visual !== undefined && { picture: mustPicture(post.visual) }),
        likes: String(post.likes),
        ...(postDate !== undefined && { date: postDate }),
      },
      { ...post, was: itemId.instagramPost(index) },
    );
    post.comments.forEach((comment, c) => {
      add(
        {
          id: `comment-${postId}-${String(c + 1)}`,
          app: 'instagram',
          type: 'comment',
          postId,
          from: comment.from,
          text: comment.text,
        },
        {},
      );
    });
  });

  /* The gallery */
  const searchable = new Set(story.searchablePhotos);
  story.photos.forEach((photo, index) => {
    add(
      {
        id: `photo-${String(index + 1)}`,
        app: 'gallery',
        type: 'photo',
        text: photo.title,
        picture: mustPicture(photo.art),
        date: photo.date,
        location: photo.place,
        ...(photo.sharedWith !== undefined && { sharedWith: photo.sharedWith }),
        ...(searchable.has(index) && { searchable: true }),
      },
      {},
    );
  });

  /* Notes */
  const notebooks: PhoneNotebook[] = story.notes.map(({ id, name, preview }) => ({ id, name, preview }));
  for (const notebook of story.notes)
    notebook.entries.forEach((entry, index) => {
      add(
        {
          id: `note-${notebook.id}-${String(index + 1)}`,
          app: 'notes',
          type: 'note',
          notebookId: notebook.id,
          text: entry.text,
          ...(entry.date !== undefined && { date: entry.date }),
        },
        { ...entry, was: itemId.noteEntry(notebook.id, index) },
      );
    });

  /* Mail and calls, in the order the story lists them */
  story.records.mail.forEach((mail, index) => {
    add(
      {
        id: `mail-${String(index + 1)}`,
        app: 'mail',
        type: 'email',
        from: mail.from,
        subject: mail.subject,
        text: mail.body.join('\n'),
        date: mail.date,
        time: mail.time,
        ...(mail.unread && { unread: true }),
      },
      { ...mail, was: itemId.mail(index) },
    );
  });
  story.records.calls.forEach((call, index) => {
    const other = story.threads.find(({ id }) => id === call.thread);
    if (!other) throw new Error(`A call to the chat "${call.thread}", which is not there`);
    add(
      {
        id: `call-${String(index + 1)}`,
        app: 'calls',
        type: 'call',
        from: other.name,
        threadId: call.thread,
        direction: call.kind,
        date: call.date,
        time: call.time,
      },
      { ...call, was: itemId.call(index) },
    );
  });

  /* The browser, the image search and the screen time */
  story.webHistory.forEach(({ query, time }, index) => {
    add({ id: `search-${String(index + 1)}`, app: 'browser', type: 'search', text: query, time }, {});
  });
  const { match, title } = story.danisPhotoMatches;
  const danisId = idOfKey.get(story.profiles.dani.photoKey ?? '');
  if (!danisId) throw new Error("Dani's profile photo is not a clue, so nothing can be checked against it");
  add(
    {
      id: 'match',
      app: 'image-search',
      type: 'match',
      of: danisId,
      site: match.site,
      source: match.source,
      headline: title,
      text: match.text,
      picture: mustPicture(match.visual),
    },
    { key: match.key, was: itemId.searchResult('match') },
  );
  const usage = story.screenTime;
  add(
    {
      id: 'screen-time',
      app: 'screen-time',
      type: 'usage',
      dailyAverage: usage.dailyAverage,
      change: usage.change,
      hours: [...usage.hourlyUse],
      nightHours: usage.nightHours,
      mostUsed: usage.mostUsed,
    },
    { key: usage.key },
  );

  /* Ordinary life: the calendar and the settings. Never clues */
  story.calendar.events.forEach((event, index) => {
    add(
      {
        id: `event-${String(index + 1)}`,
        app: 'calendar',
        type: 'event',
        text: event.title,
        isoDate: event.date,
        ...(event.time !== undefined && { time: event.time }),
        color: event.color,
      },
      {},
    );
  });
  let setting = 0;
  for (const section of story.settings)
    for (const row of section.rows) {
      setting += 1;
      add(
        {
          id: `setting-${String(setting)}`,
          app: 'settings',
          type: 'setting',
          section: section.title,
          text: row.title,
          detail: row.detail,
          ...(row.isOn !== undefined && { isOn: row.isOn }),
        },
        {},
      );
    }

  /* The six links, and the question QueenB asks for each (by the link's first clue) */
  const idOf = (key: string): string => {
    const id = idOfKey.get(key);
    if (!id) throw new Error(`The link points at the key "${key}", which no item has`);
    return id;
  };
  const connections = story.pairs.map((pair) => {
    const question = story.hints.byPair[pair.a];
    if (question === undefined) throw new Error(`The link "${pair.a}" has no question for QueenB`);
    const [w1, w2, w3] = pair.wrong;
    if (w1 === undefined || w2 === undefined || w3 === undefined || pair.wrong.length !== 3)
      throw new Error(`The link "${pair.a}" has ${String(pair.wrong.length)} wrong answers, not 3`);
    return {
      id: `${kebab(pair.a)}-${kebab(pair.b)}`,
      a: idOf(pair.a),
      b: idOf(pair.b),
      answer: pair.answer,
      wrong: [w1, w2, w3] as [string, string, string],
      question,
    };
  });
  /* Every hint of the old story is used: a hint for a link that is not there would be dropped */
  const hinted = Object.keys(story.hints.byPair);
  if (hinted.length !== story.pairs.length)
    throw new Error('The story has hints for links that are not in its pairs');

  const phoneCase: PhoneCase = {
    brief: {
      tag: story.brief.tag,
      title: story.brief.title,
      from: story.brief.messageFrom,
      text: story.brief.message.join('\n'),
      steps: [...story.brief.steps],
    },
    phone: {
      clock: story.clock,
      today: story.calendar.today,
      home: {
        dateText: story.homeScreen.date,
        temperature: story.homeScreen.temperature,
        weather: story.homeScreen.weather,
      },
      apps: story.apps.map(({ id, name, badge }) => ({
        app: appOf(id),
        name,
        ...(badge !== undefined && { badge }),
      })),
      weekdays: [...story.calendar.weekdays],
      months: [...story.calendar.months],
    },
    threads,
    notebooks,
    items,
    connections,
    lesson: story.conclusion.join('\n'),
    endTitle: story.end.title,
    fallbackHints: { otherPair: story.hints.otherPair, noPair: story.hints.noPair },
  };

  /* What a screen reader says for each picture: by the library's ID, so the game finds it for any unit */
  const pictureAlts: Record<string, string> = {};
  for (const [source, alt] of Object.entries(story.images)) {
    const id = PICTURE_OF.get(source);
    if (!id) throw new Error(`The description of "${source}" is for a picture that is not in the library`);
    pictureAlts[id] = alt;
  }
  return { phoneCase, savedBoardIds, pictureAlts };
}

/** Where the converted files are, from the repository's root: the cases the server sends with the unit, the
    descriptions the game reads for any unit's pictures, and the ids of saved boards for the cutover */
export const STRANGER_PATHS = {
  he: 'backend/content/he/phone-cases/stranger.json',
  ar: 'backend/content/ar/phone-cases/stranger.json',
  altsHe: 'frontend/src/content/phone-view/picture-alts.he.json',
  altsAr: 'frontend/src/content/phone-view/picture-alts.ar.json',
  savedBoardIds: 'frontend/src/content/stranger-v5/saved-board-ids.json',
} as const;

/** The converted stories, each as the file it is written to (STRANGER_PATHS) */
export function strangerFiles(): Record<string, unknown> {
  const he = convertStrangerCase(hebrew);
  const ar = convertStrangerCase(arabic);
  /* QueenB's lines are written in the files by hand, and a new run keeps them */
  const kept = (path: string, made: object) => keepQueenBLinesOf(made, new URL(path, REPO_ROOT));
  return {
    [STRANGER_PATHS.he]: kept(STRANGER_PATHS.he, he.phoneCase),
    [STRANGER_PATHS.ar]: kept(STRANGER_PATHS.ar, ar.phoneCase),
    [STRANGER_PATHS.savedBoardIds]: he.savedBoardIds,
    [STRANGER_PATHS.altsHe]: he.pictureAlts,
    [STRANGER_PATHS.altsAr]: ar.pictureAlts,
  };
}

export const REPO_ROOT = new URL('../../', import.meta.url);

/** The text a file holds: JSON, two spaces, a final newline */
export const fileText = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = Object.entries(strangerFiles());
  for (const [name, value] of files) {
    /* The repository's own formatting, so the check of formatting passes on the files this writes */
    const config = (await resolveConfig(fileURLToPath(new URL(name, REPO_ROOT)))) ?? {};
    writeFileSync(new URL(name, REPO_ROOT), await format(fileText(value), { ...config, parser: 'json' }));
  }
  console.log(`Wrote ${String(files.length)} files`);
}
