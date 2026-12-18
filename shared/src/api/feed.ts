/** /api/feed: the educator feed */
import type { FeedPost } from '../model/feed.ts';

/**
 * A post as the API sends it, for the player asking:
 * - `thanks`: everyone's thanks, with the sample post's made-up ones
 * - `thankedByMe`, `savedByMe`: what this player did
 * - `mine`: this player published it
 */
export type FeedPostView = Omit<FeedPost, 'createdBy' | 'demoThanks'> & {
  thanks: number;
  thankedByMe: boolean;
  savedByMe: boolean;
  mine: boolean;
};

/** GET /api/feed?lang=ar: the language of the interface. The sample posts come in it when they have it */
export interface FeedQuery {
  lang?: string;
}

/** GET /api/feed: the posts players published, newest first, then the sample posts */
export interface FeedResponse {
  posts: FeedPostView[];
}

/**
 * POST /api/feed/posts: publishes one of the player's own units (403 `not_your_unit` otherwise). The title and
 * summary come from the unit. Until there is login the author is the demo teacher, which the client sends
 */
export interface PublishPostRequest {
  unitId: string;
  say?: string;
  classes?: number;
  authorName: string;
  authorRole: string;
  grade: string;
}

export interface PostResponse {
  post: FeedPostView;
}

/* PUT and DELETE /api/feed/posts/:postId/thanks and /save: the player thanks or saves a post, or takes it back.
   204, no body; doing it twice is the same as once */
