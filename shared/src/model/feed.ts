/** The educator feed: posts about units and lessons, and the thanks and saves on them */

export const POST_KINDS = ['unit', 'lesson'] as const;
export type PostKind = (typeof POST_KINDS)[number];

export interface FeedPost {
  id: string;
  kind: PostKind;
  /** The unit the post is about, for trying it as a student; null when there is none */
  unitId: string | null;
  title: string;
  summary: string;
  authorName: string;
  authorRole: string;
  /** The colour of the author's circle, as CSS */
  color: string;
  /** Which grades it suits, as written by the author */
  grade: string;
  tags: string[];
  /** How many classes used it */
  classes: number;
  /** Made-up thanks of a sample post, added to the real ones; 0 for a post a player published */
  demoThanks: number;
  /** A quote from the author */
  say?: string;
  /** A message from the unit, to show what it is like */
  peek?: string;
  /** The percent of students who spotted the sign, before and after the unit */
  gain?: [number, number];
  /** The parts of a lesson, in order */
  parts?: string[];
  /** The player who published it; null for a sample post */
  createdBy: string | null;
  /** ISO 8601 */
  createdAt: string;
}

/** What a player publishes; the rest is filled in when it is saved */
export type NewFeedPost = Omit<FeedPost, 'id' | 'demoThanks' | 'createdAt'> & { createdBy: string };

export const REACTION_KINDS = ['thanks', 'save'] as const;
export type ReactionKind = (typeof REACTION_KINDS)[number];

/** A player thanked or saved a post. There is at most one of each kind per player and post */
export interface FeedReaction {
  playerId: string;
  postId: string;
  kind: ReactionKind;
  /** ISO 8601 */
  createdAt: string;
}
