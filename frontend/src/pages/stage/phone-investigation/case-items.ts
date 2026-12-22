import type { AppId } from '@beesafe/shared';
import type { TFunction } from 'i18next';
import type { CaseThread, CaseVisual, PhoneView } from '../../../content/types.ts';

/** Something in Noa's phone that can be put on the board */
export interface CaseItem {
  /** The item's id in the case: the same in every language, and what a saved board holds */
  id: string;
  /** What its card shows: the item's texts, one per line, as the screen shows them */
  text: string;
  /** The day it is from: its own, or the first date in its text */
  date: string;
  /** Where it was found: the app, and the thread, note, profile or photo */
  source: string;
  /** Where in the phone it is: its app, and the part of the app when it is in one */
  place: ItemPlace;
  visual?: CaseVisual | undefined;
}

/** Where an item is from, for the icon of its card: one of the phone's apps */
export type EvidenceKind = AppId;

/** A part of an app that is a place of its own, with its own name: Pixo's notifications, behind its bell */
export type AppSection = 'notifications';

/** Where an item is in the phone: its app, and the part of the app when it is in one */
export interface ItemPlace {
  app: EvidenceKind;
  section?: AppSection;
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
  story: Pick<PhoneView, 'images'>,
  { photo }: CaseThread,
): CaseVisual | undefined => (photo !== undefined && Object.hasOwn(story.images, photo) ? photo : undefined);

/**
 * Every item that can be put on the board, by id: each clue of the story. A clue in a link of the story's pairs is
 * evidence; any other is a distractor, collected and placed the same way, that links to nothing. The rest of the
 * phone is ordinary life, shown but not collected. A card's text is the item's texts, one per line
 */
export function caseItems(story: PhoneView, t: TFunction): ReadonlyMap<string, CaseItem> {
  const items = new Map<string, CaseItem>();
  const appName = (id: AppId) => story.apps.find((app) => app.id === id)?.name ?? '';
  const add = (
    { id, clue }: { id: string; clue?: true | undefined },
    place: ItemPlace,
    detail: string | undefined,
    text: string,
    { date, visual }: { date?: string; visual?: CaseVisual | undefined } = {},
  ) => {
    if (clue !== true) return;
    const name = appName(place.app);
    items.set(id, {
      id,
      text,
      date: date ?? DATE.exec(text)?.[0] ?? '',
      source: detail ? `${name} · ${detail}` : name,
      place,
      visual,
    });
  };

  for (const thread of story.threads) {
    for (const { date, messages } of thread.days)
      for (const message of messages)
        add(message, { app: 'messages' }, thread.name, lines(message.text, message.time), { date });
    if (thread.draft) {
      const { text, date, time } = thread.draft;
      add(
        thread.draft,
        { app: 'messages' },
        thread.name,
        lines(t('phoneInvestigation.phone.draft'), text, time),
        { date },
      );
    }
  }

  const { myProfile, instagram, screenTime } = story;
  if (myProfile)
    add(myProfile, { app: 'pixo' }, undefined, lines(myProfile.name, myProfile.detail), {
      visual: myProfile.visual,
    });
  for (const profile of story.profiles) {
    const { name } = profile;
    add(profile, { app: 'pixo' }, name, t('phoneInvestigation.phone.profilePhotoOf', { name }), {
      visual: profile.visual,
    });
  }
  for (const notification of story.pixoNotifications) {
    const { text, detail, time, visual } = notification;
    add(
      notification,
      { app: 'pixo', section: 'notifications' },
      t('phoneInvestigation.phone.pixoNotifications'),
      lines(text, detail, time),
      { visual },
    );
  }

  if (instagram) {
    const { account } = instagram;
    add(account, { app: 'instagram' }, undefined, lines(account.name, account.detail), {
      visual: account.visual,
    });
    for (const post of instagram.posts)
      add(post, { app: 'instagram' }, undefined, lines(post.title, post.detail), { visual: post.visual });
  }

  for (const mail of story.records.mail)
    add(mail, { app: 'mail' }, mail.from, lines(mail.subject, `${mail.date} ${mail.time}`, ...mail.body), {
      date: mail.date,
    });

  for (const call of story.records.calls) {
    const thread = story.threads.find(({ id }) => id === call.thread);
    add(
      call,
      { app: 'calls' },
      thread?.name,
      lines(t(`phoneInvestigation.phone.call.${call.kind}`), `${call.date} ${call.time}`),
      { date: call.date, visual: thread && threadPhoto(story, thread) },
    );
  }

  for (const photo of story.photos)
    add(photo, { app: 'gallery' }, undefined, lines(photo.title, photo.date, photo.place), {
      date: photo.date,
      visual: photo.art,
    });

  for (const { matches } of story.imageSearch)
    for (const match of matches)
      add(match, { app: 'image-search' }, undefined, lines(match.source, match.text), {
        visual: match.visual,
      });

  for (const note of story.notes)
    for (const entry of note.entries) add(entry, { app: 'notes' }, note.name, lines(entry.date, entry.text));

  for (const entry of story.webHistory)
    add(entry, { app: 'browser' }, undefined, lines(entry.query, entry.site, entry.time), {
      visual: entry.visual,
    });

  if (screenTime)
    add(
      screenTime,
      { app: 'screen-time' },
      undefined,
      lines(t('phoneInvestigation.phone.useByHour'), ...CHART_HOURS),
    );

  return items;
}
