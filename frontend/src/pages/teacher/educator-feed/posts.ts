/**
 * The rules of the educator feed page, with no React in them: which posts a filter shows, which are the most
 * useful, which suit the teacher's class, and how long ago a post was written.
 */
import { FEED_TAGS, type FeedPostView, type FeedTag, type PostKind } from '@beesafe/shared';
import { intlLocale } from '../../../i18n/format.ts';
import { DEFAULT_LANG, PSEUDO_LANG } from '../../../i18n/languages.ts';
import { pseudoLocalize, pseudoText } from '../../../i18n/pseudo.ts';

export type KindFilter = 'all' | PostKind;

export interface Filters {
  /** The tag the feed is filtered by (a topic ID, or OWN_TAG); null = no filter */
  tag: string | null;
  kind: KindFilter;
  /** What the teacher typed, without the spaces around it */
  query: string;
}

export const NO_FILTERS: Filters = { tag: null, kind: 'all', query: '' };

/** How many tag buttons there are: "all" and the signs after it */
export const MAX_TAG_BUTTONS = 8;
/** How many posts the recommendations and the "most useful" list show */
export const SHORT_LIST = 3;

/** The class the CSS colours a post's kind badge by */
export const BADGE_CLASS: Record<PostKind, 'u' | 'l'> = { unit: 'u', lesson: 'l' };

/**
 * The posts as the page shows them in `lang`. In the test language the posts that are not the player's own are
 * pseudo; a post the player wrote is shown as written. Tags are IDs, not texts, so they stay as they are
 */
export const postsInLanguage = (posts: readonly FeedPostView[], lang: string | undefined): FeedPostView[] =>
  lang === PSEUDO_LANG
    ? posts.map((post) => (post.mine ? post : { ...pseudoLocalize(post), tags: post.tags }))
    : [...posts];

/** The tag of the player's own posts, which the server does not send */
export const OWN_TAG = 'mine';

/** The player's own posts have a tag of their own, OWN_TAG */
export const withOwnTag = (post: FeedPostView): FeedPostView =>
  post.mine ? { ...post, tags: [OWN_TAG, ...post.tags] } : post;

const isFeedTag = (tag: string): tag is FeedTag => (FEED_TAGS as readonly string[]).includes(tag);

/** The interface text key that names a tag: one of FEED_TAGS, or OWN_TAG; null for a tag the site does not know */
export const tagLabelKey = (tag: string): 'units.feedPost.mineTag' | `educatorFeed.tags.${FeedTag}` | null =>
  tag === OWN_TAG ? 'units.feedPost.mineTag' : isFeedTag(tag) ? `educatorFeed.tags.${tag}` : null;

/** The first letter of the author's name, for the circle */
export const initialOf = (name: string): string => Array.from(name)[0] ?? '';

/** The posts of other teachers: the player's own are not recommended or counted among the most useful */
const othersOf = (posts: readonly FeedPostView[]) => posts.filter((post) => !post.mine);

/** The tags the tag buttons offer, in the order the posts have them (the "all" button comes before them) */
export const tagButtons = (posts: readonly FeedPostView[]): string[] =>
  [...new Set(posts.flatMap((post) => post.tags))].slice(0, MAX_TAG_BUTTONS - 1);

/** How much the share who spot the sign grew, in percentage points; 0 for a post with no numbers */
export const gainOf = ({ gain }: FeedPostView): number => (gain ? gain[1] - gain[0] : 0);

/** The posts that suit a class that has trouble with the topic `tag`: the ones that grew the share the most */
export const recommendations = (posts: readonly FeedPostView[], tag: string): FeedPostView[] =>
  othersOf(posts)
    .filter((post) => post.tags.includes(tag))
    .sort((a, b) => gainOf(b) - gainOf(a))
    .slice(0, SHORT_LIST);

/** The posts that were thanked the most */
export const mostThanked = (posts: readonly FeedPostView[]): FeedPostView[] =>
  othersOf(posts)
    .sort((a, b) => b.thanks - a.thanks)
    .slice(0, SHORT_LIST);

/** The text with no case, no accents and no niqqud, and in one form of the letters (NFD) */
const fold = (text: string, locale: string): string =>
  text.normalize('NFD').replaceAll(/\p{M}/gu, '').toLocaleLowerCase(locale);

/** Whether `query` is in `text`, whatever the case, the accents and the form of the letters */
export const matchesText = (text: string, query: string, lang: string | undefined): boolean => {
  const locale = intlLocale(lang ?? DEFAULT_LANG);
  return fold(text, locale).includes(fold(query, locale));
};

/** The posts that pass the filters: the sign, the kind, and the words in the title or the summary */
export const filterPosts = (
  posts: readonly FeedPostView[],
  { tag, kind, query }: Filters,
  lang: string | undefined,
): FeedPostView[] =>
  posts.filter(
    (post) =>
      (tag === null || post.tags.includes(tag)) &&
      (kind === 'all' || post.kind === kind) &&
      matchesText(`${post.title} ${post.summary}`, query, lang),
  );

/* ===== How long ago ===== */

export interface Age {
  value: number;
  unit: 'day' | 'week';
}

const DAY_MS = 86_400_000;
const DAYS_IN_WEEK = 7;

/** How long ago a post was written: whole days up to a week, then whole weeks; null when it is less than a day */
export function ageOf(createdAt: string, now: number): Age | null {
  const days = Math.floor((now - Date.parse(createdAt)) / DAY_MS);
  if (!(days >= 1)) return null;
  return days < DAYS_IN_WEEK
    ? { value: days, unit: 'day' }
    : { value: Math.floor(days / DAYS_IN_WEEK), unit: 'week' };
}

/**
 * "2 days ago", "a week ago". In the test language it is the Hebrew text made pseudo, as the rest
 * of a sample post is
 */
export function formatAge({ value, unit }: Age, lang: string): string {
  const pseudo = lang === PSEUDO_LANG;
  const text = new Intl.RelativeTimeFormat(pseudo ? DEFAULT_LANG : intlLocale(lang), { numeric: 'always' })
    .format(-value, unit)
    /* Hebrew writes the number after a dual form, "לפני יומיים (2)", which is no use to a reader */
    .replace(/\s*\(\d+\)/, '');
  return pseudo ? pseudoText(text) : text;
}
