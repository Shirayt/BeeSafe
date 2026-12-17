import type { FeedPost, FeedReaction, NewFeedPost, ReactionKind } from '@beesafe/shared';

/** What tells one reaction from another: there is one per player, post and kind */
export interface ReactionId {
  playerId: string;
  postId: string;
  kind: ReactionKind;
}

export interface FeedRepository {
  /** The posts players published, newest first, then the sample posts in their content order */
  listPosts(): Promise<FeedPost[]>;
  findPost(id: string): Promise<FeedPost | null>;
  hasSharedUnit(unitId: string): Promise<boolean>;
  createPost(input: NewFeedPost): Promise<FeedPost>;
  /** Every reaction of one player, in no particular order */
  listReactions(playerId: string): Promise<FeedReaction[]>;
  /** How many reactions of this kind each post has, from every player. A post with none is not in the map */
  countReactions(kind: ReactionKind): Promise<ReadonlyMap<string, number>>;
  /** Adds the reaction, or returns the one already there: a player reacts to a post once */
  addReaction(key: ReactionId): Promise<FeedReaction>;
  /** Removes the reaction; false when there was none */
  removeReaction(key: ReactionId): Promise<boolean>;
}
