import type { TFunction } from 'i18next';
import type {
  CaseAppId,
  CaseProfileId,
  CaseRecordsId,
  CaseThread,
  CaseVisual,
  PhoneInvestigationText,
} from '../../../content/types.ts';

/** Something in Noa's phone, or a witness's answer, that can be put on the board */
export interface CaseItem {
  /** Stable: built from where the item is in the story, so a saved board finds it again */
  id: string;
  /** Its key in the story's pairs; '' for an ordinary item */
  key: string;
  /** What its card shows: the item's texts, one per line, as the screen shows them */
  text: string;
  /** The day it is from: its own, or the first date in its text */
  date: string;
  /** Where it was found: the app, and the thread, note, profile or photo */
  source: string;
  visual?: CaseVisual | undefined;
}

/**
 * The ID of each item, from where it is: a thread and the place of the message in it, a note and its entry…
 * The screens show each item by its ID, and the list of items (caseItems) builds the same ones
 */
export const itemId = {
  threadRow: (thread: string) => `msgs/list/${thread}`,
  message: (thread: string, day: number, message: number) =>
    `msgs/${thread}/${String(day)}/${String(message)}`,
  game: (part: 'player' | 'newFriend' | 'gift' | 'serverChat' | 'achievement') => `game/${part}`,
  gameFriend: (index: number) => `game/friend/${String(index)}`,
  myProfile: () => 'pixo/me',
  profileLink: (profile: CaseProfileId) => `pixo/link/${profile}`,
  profile: (profile: CaseProfileId, part: 'photo' | 'account' | 'about' | 'posts') =>
    `pixo/${profile}/${part}`,
  instagram: (part: 'account' | 'archive') => `instagram/${part}`,
  instagramPost: (index: number) => `instagram/post/${String(index)}`,
  story: (index: number) => `stories/${String(index)}`,
  record: (app: CaseRecordsId, index: number) => `${app}/${String(index)}`,
  /** A photo in the gallery's grid */
  shot: (photo: number) => `gallery/${String(photo)}`,
  /** A photo opened, and its details */
  photo: (photo: number, part: 'picture' | 'details') => `gallery/${String(photo)}/${part}`,
  searchResult: (result: 'match' | 'otherMatch' | 'noMatch') => `search/${result}`,
  noteRow: (note: string) => `notes/list/${note}`,
  noteEntry: (note: string, entry: number) => `notes/${note}/${String(entry)}`,
  search: (index: number) => `web/${String(index)}`,
  notification: (index: number) => `notif/${String(index)}`,
  screenTime: (part: 'average' | 'chart' | 'mostUsed') => `time/${part}`,
  setting: (section: number, row: number) => `settings/${String(section)}/${String(row)}`,
  witnessAnswer: (witness: number, answer: number) => `witness/${String(witness)}/${String(answer)}`,
};

/** Where an item is from, for the icon of its card: one of the phone's apps, or a witness */
export type EvidenceKind = CaseAppId | 'witness';

/* The first part of an item's ID (itemId), and the kind it is when it is not the app's own ID */
const KIND_BY_HEAD: Readonly<Record<string, EvidenceKind>> = { stories: 'instagram', witness: 'witness' };

/** The kind of the item `id`, from the first part of its ID; undefined for an ID that is not an item's */
export function kindOf(id: string, apps: readonly { id: CaseAppId }[]): EvidenceKind | undefined {
  const head = id.slice(0, id.indexOf('/'));
  return KIND_BY_HEAD[head] ?? apps.find((app) => app.id === head)?.id;
}

/** The hours under the screen time chart */
export const CHART_HOURS = ['00', '06', '12', '18', '23'] as const;
/** The year of Noa's photos, after their day and month */
export const PHOTO_YEAR = '2026';

const DATE = /\b\d{1,2}\.\d{1,2}\b/;
const lines = (...parts: readonly (string | number | false | undefined)[]) =>
  parts.filter((part) => part !== undefined && part !== false && part !== '').join('\n');

/** A chat's profile photo, when it has one the story shows (Dani's, or one it describes); its initial otherwise */
export const threadPhoto = (
  story: Pick<PhoneInvestigationText, 'images'>,
  { photo }: CaseThread,
): CaseVisual | undefined =>
  photo === 'dani' || (photo !== undefined && Object.hasOwn(story.images, photo)) ? photo : undefined;

/**
 * Every item that can be put on the board, by ID. A card's text is the item's texts, one per line
 */
export function caseItems(story: PhoneInvestigationText, t: TFunction): ReadonlyMap<string, CaseItem> {
  const items = new Map<string, CaseItem>();
  const appName = (id: CaseAppId) => story.apps.find((app) => app.id === id)?.name ?? '';
  const add = (
    id: string,
    source: string,
    text: string,
    {
      key = '',
      date,
      visual,
    }: { key?: string | undefined; date?: string; visual?: CaseVisual | undefined } = {},
  ) => {
    items.set(id, { id, key, text, date: date ?? DATE.exec(text)?.[0] ?? '', source, visual });
  };
  const inApp = (app: CaseAppId, detail?: string) => (detail ? `${appName(app)} · ${detail}` : appName(app));

  for (const thread of story.threads) {
    const photo = threadPhoto(story, thread);
    add(
      itemId.threadRow(thread.id),
      inApp('msgs'),
      lines(photo ? undefined : thread.initial, thread.name, thread.preview, thread.time, thread.unread),
      { visual: photo },
    );
    thread.days.forEach(({ date, messages }, day) => {
      messages.forEach(({ text, time, key }, message) => {
        add(itemId.message(thread.id, day, message), inApp('msgs', thread.name), lines(text, time), {
          key,
          date,
        });
      });
    });
  }

  const { game } = story;
  add(
    itemId.game('player'),
    inApp('game'),
    lines(t('phoneInvestigation.phone.yourPlayer'), game.player.name, game.player.detail),
    {
      visual: game.player.visual,
    },
  );
  add(itemId.game('newFriend'), inApp('game'), game.newFriend);
  add(itemId.game('gift'), inApp('game'), lines(game.gift.label, game.gift.title, game.gift.detail), {
    key: game.gift.key,
  });
  game.friends.forEach(({ name, detail, visual }, index) => {
    add(itemId.gameFriend(index), inApp('game'), lines(name, detail), { visual });
  });
  add(
    itemId.game('serverChat'),
    inApp('game'),
    lines(t('phoneInvestigation.phone.serverChat'), game.serverChat),
  );
  add(
    itemId.game('achievement'),
    inApp('game'),
    lines(t('phoneInvestigation.phone.newAchievement'), game.achievement),
  );

  const { myProfile } = story;
  add(itemId.myProfile(), inApp('pixo'), lines(myProfile.name, myProfile.detail), {
    key: myProfile.key,
    visual: myProfile.visual,
  });
  for (const [id, profile] of Object.entries(story.profiles) as [
    CaseProfileId,
    PhoneInvestigationText['profiles'][CaseProfileId],
  ][]) {
    const { name, stats } = profile;
    add(itemId.profileLink(id), inApp('pixo'), `${t('phoneInvestigation.phone.profileOf', { name })} ›`);
    const source = inApp('pixo', name);
    add(itemId.profile(id, 'photo'), source, t('phoneInvestigation.phone.profilePhotoOf', { name }), {
      key: profile.photoKey,
      visual: profile.visual,
    });
    add(
      itemId.profile(id, 'account'),
      source,
      lines(
        t('phoneInvestigation.phone.account'),
        stats.days,
        t('phoneInvestigation.phone.daysOnApp', { app: appName('pixo') }),
        stats.friends,
        t('phoneInvestigation.phone.friends'),
        stats.posts,
        t('phoneInvestigation.phone.posts'),
      ),
    );
    add(itemId.profile(id, 'about'), source, lines(t('phoneInvestigation.phone.about'), profile.about));
    add(itemId.profile(id, 'posts'), source, lines(t('phoneInvestigation.phone.posts'), profile.posts));
  }

  const { instagram } = story;
  add(
    itemId.instagram('account'),
    inApp('instagram'),
    lines(instagram.account.name, instagram.account.detail),
    {
      visual: instagram.account.visual,
    },
  );
  add(itemId.instagram('archive'), inApp('instagram'), `${t('phoneInvestigation.phone.storyArchive')} ›`);
  instagram.posts.forEach(({ title, detail, visual, key }, index) => {
    add(itemId.instagramPost(index), inApp('instagram'), lines(title, detail), { key, visual });
  });
  instagram.stories.forEach((text, index) => {
    add(itemId.story(index), inApp('instagram', t('phoneInvestigation.phone.storyArchive')), text);
  });

  for (const app of ['mail', 'calls'] as const)
    story.records[app].forEach(({ date, text, key }, index) => {
      add(itemId.record(app, index), inApp(app), lines(date, text), { key });
    });

  story.photos.forEach(({ title, date, place, art, sharedWith }, index) => {
    add(itemId.shot(index), inApp('gallery'), title, { visual: art });
    add(itemId.photo(index, 'picture'), inApp('gallery', title), title, { visual: art });
    add(
      itemId.photo(index, 'details'),
      inApp('gallery', title),
      lines(
        t('phoneInvestigation.phone.taken'),
        `${date}.${PHOTO_YEAR}`,
        t('phoneInvestigation.phone.place'),
        place,
        t('phoneInvestigation.phone.sharedWith'),
        sharedWith ?? t('phoneInvestigation.phone.sharedWithNobody'),
      ),
    );
  });

  const { match, otherMatch } = story.danisPhotoMatches;
  add(itemId.searchResult('match'), inApp('search'), lines(match.source, match.text), {
    key: match.key,
    visual: 'dani',
  });
  add(itemId.searchResult('otherMatch'), inApp('search'), lines(otherMatch.source, otherMatch.text));
  add(
    itemId.searchResult('noMatch'),
    inApp('search'),
    lines(t('phoneInvestigation.search.noMatches'), t('phoneInvestigation.search.original')),
  );

  for (const note of story.notes) {
    add(itemId.noteRow(note.id), inApp('notes'), lines(note.name, note.preview));
    note.entries.forEach(({ date, text, key }, entry) => {
      add(itemId.noteEntry(note.id, entry), inApp('notes', note.name), lines(date, text), { key });
    });
  }

  story.webHistory.forEach(({ query, time }, index) => {
    add(itemId.search(index), inApp('web'), lines(query, t('phoneInvestigation.phone.searchSource'), time));
  });
  story.notifications.forEach(({ from, text, time, key }, index) => {
    add(itemId.notification(index), inApp('notif'), lines(from, text, time), { key });
  });

  const { screenTime } = story;
  add(
    itemId.screenTime('average'),
    inApp('time'),
    lines(t('phoneInvestigation.phone.dailyAverage'), screenTime.dailyAverage, screenTime.change),
  );
  add(
    itemId.screenTime('chart'),
    inApp('time'),
    lines(t('phoneInvestigation.phone.useByHour'), ...CHART_HOURS),
    {
      key: screenTime.key,
    },
  );
  add(
    itemId.screenTime('mostUsed'),
    inApp('time'),
    lines(t('phoneInvestigation.phone.mostUsed'), screenTime.mostUsed),
  );

  story.settings.forEach(({ rows }, section) => {
    rows.forEach(({ title, detail, isOn }, row) => {
      add(itemId.setting(section, row), inApp('settings'), lines(title, detail, !isOn && '›'));
    });
  });

  story.witnesses.forEach(({ name, answers }, witness) => {
    answers.forEach(({ question, answer }, index) => {
      add(
        itemId.witnessAnswer(witness, index),
        t('phoneInvestigation.witness.source', { name }),
        `${question}\n${answer}`,
        {
          date: '',
        },
      );
    });
  });

  return items;
}
