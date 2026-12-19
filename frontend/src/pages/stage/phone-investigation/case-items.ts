import type { TFunction } from 'i18next';
import type {
  CaseAppId,
  CaseProfileId,
  CaseThread,
  CaseVisual,
  PhoneInvestigationText,
} from '../../../content/types.ts';
import type { CaseItem } from '../phone-kit/case-item.ts';

/**
 * The ID of each item, from where it is: a thread and the place of the message in it, a note and its entry…
 * The screens show each item by its ID, and the list of items (caseItems) builds the same ones
 */
export const itemId = {
  threadRow: (thread: string) => `msgs/list/${thread}`,
  message: (thread: string, day: number, message: number) =>
    `msgs/${thread}/${String(day)}/${String(message)}`,
  /** The message not sent, in the box for writing under a chat */
  draft: (thread: string) => `msgs/${thread}/draft`,
  myProfile: () => 'pixo/me',
  profileLink: (profile: CaseProfileId) => `pixo/link/${profile}`,
  /** A notification behind the bell in Pixo */
  pixoNotification: (index: number) => `pixo/notifications/${String(index)}`,
  profile: (profile: CaseProfileId, part: 'photo' | 'account' | 'about' | 'posts') =>
    `pixo/${profile}/${part}`,
  instagram: (part: 'account') => `instagram/${part}`,
  instagramPost: (index: number) => `instagram/post/${String(index)}`,
  /** An email's row in the inbox */
  mailRow: (index: number) => `mail/list/${String(index)}`,
  /** An email opened */
  mail: (index: number) => `mail/${String(index)}`,
  /** A call in the call history (its place in the story's calls) */
  call: (index: number) => `calls/${String(index)}`,
  /** A photo in the gallery's grid */
  shot: (photo: number) => `gallery/${String(photo)}`,
  /** A photo opened, and its details */
  photo: (photo: number, part: 'picture' | 'details') => `gallery/${String(photo)}/${part}`,
  searchResult: (result: 'match' | 'noMatch') => `search/${result}`,
  noteRow: (note: string) => `notes/list/${note}`,
  noteEntry: (note: string, entry: number) => `notes/${note}/${String(entry)}`,
  search: (index: number) => `web/${String(index)}`,
  screenTime: (part: 'average' | 'chart' | 'mostUsed') => `time/${part}`,
  setting: (section: number, row: number) => `settings/${String(section)}/${String(row)}`,
};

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
 * Every item that can be put on the board, by ID. What the story gives a key (one of the keys of its pairs) is
 * evidence; what it marks `collectible` without a key is a distractor, collected and placed the same way, that links
 * to nothing. The rest of the phone is ordinary life, shown but not collected. A card's text is the item's texts, one
 * per line
 */
export function caseItems(story: PhoneInvestigationText, t: TFunction): ReadonlyMap<string, CaseItem> {
  const items = new Map<string, CaseItem>();
  const appName = (id: CaseAppId) => story.apps.find((app) => app.id === id)?.name ?? '';
  const add = (
    id: string,
    source: string,
    text: string,
    {
      key,
      collectible,
      date,
      visual,
    }: {
      key: string | undefined;
      collectible?: boolean | undefined;
      date?: string;
      visual?: CaseVisual | undefined;
    },
  ) => {
    if (!key && !collectible) return;
    items.set(id, { id, key: key ?? '', text, date: date ?? DATE.exec(text)?.[0] ?? '', source, visual });
  };
  const inApp = (app: CaseAppId, detail?: string) => (detail ? `${appName(app)} · ${detail}` : appName(app));

  for (const thread of story.threads) {
    thread.days.forEach(({ date, messages }, day) => {
      messages.forEach(({ text, time, key, collectible }, message) => {
        add(itemId.message(thread.id, day, message), inApp('msgs', thread.name), lines(text, time), {
          key,
          collectible,
          date,
        });
      });
    });
    if (thread.draft) {
      const { text, date, time, key, collectible } = thread.draft;
      add(
        itemId.draft(thread.id),
        inApp('msgs', thread.name),
        lines(t('phoneInvestigation.phone.draft'), text, time),
        { key, collectible, date },
      );
    }
  }

  const { myProfile } = story;
  add(itemId.myProfile(), inApp('pixo'), lines(myProfile.name, myProfile.detail), {
    key: myProfile.key,
    visual: myProfile.visual,
  });
  for (const [id, profile] of Object.entries(story.profiles)) {
    const { name } = profile;
    add(
      itemId.profile(id, 'photo'),
      inApp('pixo', name),
      t('phoneInvestigation.phone.profilePhotoOf', { name }),
      { key: profile.photoKey, visual: profile.visual },
    );
  }
  story.pixoNotifications.forEach(({ text, detail, time, key, collectible, visual }, index) => {
    add(
      itemId.pixoNotification(index),
      inApp('pixo', t('phoneInvestigation.phone.pixoNotifications')),
      lines(text, detail, time),
      { key, collectible, visual },
    );
  });

  story.instagram.posts.forEach(({ title, detail, visual, key, collectible }, index) => {
    add(itemId.instagramPost(index), inApp('instagram'), lines(title, detail), { key, collectible, visual });
  });

  story.records.mail.forEach(({ subject, date, time, body, key, collectible, from }, index) => {
    add(itemId.mail(index), inApp('mail', from), lines(subject, `${date} ${time}`, ...body), {
      key,
      collectible,
      date,
    });
  });

  story.records.calls.forEach((call, index) => {
    const thread = story.threads.find(({ id }) => id === call.thread);
    add(
      itemId.call(index),
      inApp('calls', thread?.name),
      lines(t(`phoneInvestigation.phone.call.${call.kind}`), `${call.date} ${call.time}`),
      {
        key: call.key,
        collectible: call.collectible,
        date: call.date,
        visual: thread && threadPhoto(story, thread),
      },
    );
  });

  const match = story.danisPhotoMatches?.match;
  if (match)
    add(itemId.searchResult('match'), inApp('search'), lines(match.source, match.text), {
      key: match.key,
      visual: 'dani',
    });

  for (const note of story.notes)
    note.entries.forEach(({ date, text, key, collectible }, entry) => {
      add(itemId.noteEntry(note.id, entry), inApp('notes', note.name), lines(date, text), {
        key,
        collectible,
      });
    });

  add(
    itemId.screenTime('chart'),
    inApp('time'),
    lines(t('phoneInvestigation.phone.useByHour'), ...CHART_HOURS),
    { key: story.screenTime.key },
  );

  return items;
}
