/**
 * The rules of stage 1 for the unit "feed", as legacy/js/pages/stage-1-feed.js had them: how many clues are
 * needed, the stars, the meter of the feed being fixed, its preview, the XP at the end, and where a clue is.
 */
import type { FeedActionId, FeedAppId, PreviewPost, Stage1FeedText } from '../../../content/types.ts';
import type { Level } from '../kit/LevelButtons.tsx';

/** The clues needed before the feed can be fixed */
export const NEEDED: Record<Level, number> = { easy: 6, hard: 8 };

/** 3 stars from 9 clues, 2 from 7, else 1 */
export const starsFor = (found: number): number => (found >= 9 ? 3 : found >= 7 ? 2 : 1);

/* ---- Fixing the feed ---- */

/** Where the meter starts, and where the feed is good enough to finish */
export const METER_START = 25;
export const METER_GOOD = 80;

export type MeterLevel = 'tiring' | 'better' | 'almost' | 'good';

/** The meter with the chosen actions, between 0 and 100 */
export function meterOf(chosen: ReadonlySet<FeedActionId>, actions: Stage1FeedText['actions']): number {
  const moved = actions.reduce((sum, action) => sum + (chosen.has(action.id) ? action.effect : 0), 0);
  return Math.max(0, Math.min(100, METER_START + moved));
}

/** What the meter says: `stage1Feed.meter.<level>` */
export const meterLevel = (meter: number): MeterLevel =>
  meter < 45 ? 'tiring' : meter < 65 ? 'better' : meter < METER_GOOD ? 'almost' : 'good';

/** The meter's colour (the classes of stage-1-feed-extra.css) */
export const meterColour = (meter: number): 'low' | 'mid' | 'high' =>
  meter < 45 ? 'low' : meter < METER_GOOD ? 'mid' : 'high';

export type PreviewEntry =
  { kind: 'post'; post: PreviewPost } | { kind: 'banner'; text: string; night: boolean };

/** The fixed feed's preview, from the top, by the chosen actions */
export function previewOf(
  chosen: ReadonlySet<FeedActionId>,
  preview: Stage1FeedText['preview'],
): PreviewEntry[] {
  const post = (each: PreviewPost): PreviewEntry => ({ kind: 'post', post: each });
  return [
    ...(chosen.has('talk') ? [post(preview.friendReply)] : []),
    ...(chosen.has('break') ? [{ kind: 'banner', text: preview.breakReminder, night: false } as const] : []),
    ...(chosen.has('night') ? [{ kind: 'banner', text: preview.sleepMode, night: true } as const] : []),
    ...(chosen.has('hobby') ? preview.hobbies.map(post) : []),
    ...(chosen.has('mute') ? [] : preview.perfectAccounts.map(post)),
    ...(chosen.has('more') ? [post(preview.morePerfect)] : []),
    post(preview.friendPost),
  ];
}

/** The XP at the end: 30, and 5 for each helpful action chosen */
export function endXp(chosen: ReadonlySet<FeedActionId>, actions: Stage1FeedText['actions']): number {
  return 30 + 5 * actions.filter((action) => chosen.has(action.id) && !action.harmful).length;
}

/* ---- Where a clue is ---- */

/**
 * Inside its app, the list item that leads to the clue: a thread of messages, a note, or the gallery's burst. In
 * Pixo, the tab. None when the clue is on the app's first screen
 */
export type ClueEntrance =
  { kind: 'tab'; tab: 'me' | 'act' } | { kind: 'thread' | 'note'; id: string } | { kind: 'burst' };

export function clueEntrance(key: string, story: Stage1FeedText): ClueEntrance | null {
  const clue = story.clues[key];
  if (!clue) return null;
  const app: FeedAppId = clue.app;
  if (app === 'pixo') return clue.tab ? { kind: 'tab', tab: clue.tab } : null;
  if (app === 'msgs') {
    const thread = story.threads.find((each) =>
      each.days.some((day) => day.messages.some((message) => message.clue === key)),
    );
    return thread ? { kind: 'thread', id: thread.id } : null;
  }
  if (app === 'notes') {
    const note = story.notes.find((each) => each.entries.some((entry) => entry.clue === key));
    return note ? { kind: 'note', id: note.id } : null;
  }
  if (app === 'gallery' && story.photoBurst.clue === key) return { kind: 'burst' };
  return null;
}
